# Keputusan Seni Bina (ADR)

Rekod ringkas setiap keputusan teknikal: apa yang diputuskan, sebab, dan apa yang ditolak.
Jika sesuatu di sini bercanggah dengan `CLAUDE_CODE_MASTER_PROMPT.md`, **dokumen ini yang
terpakai** — ia mencatat apa yang disahkan melalui percubaan sebenar.

Status: ✅ muktamad · ⏳ menunggu kelulusan pemilik · 📌 dicatat, dilaksana fasa kemudian ·
🔁 digantikan (disimpan untuk sejarah)

> **18 Nov 2026 — stack bertukar.** Atas permintaan pemilik ("sistem simple"), Firebase
> digantikan dengan **Cloudflare D1** (data) dan **Cloudflare Access** (log masuk admin).
> Semuanya kini dalam satu akaun Cloudflare. Lihat ADR-017, 018 dan 019. ADR yang bertanda 🔁
> menerangkan reka bentuk Firebase sebelum ini.

| #   | Keputusan                                                     | Status       |
| --- | ------------------------------------------------------------- | ------------ |
| 001 | Firestore melalui REST + Web Crypto, bukan `firebase-admin`   | 🔁 017       |
| 002 | Kunci slot: satu rekod per unit per hari, satu transaksi      | ✅ (D1: 017) |
| 003 | Tiada client akses pangkalan data terus; admin melalui Worker | ✅           |
| 004 | MFA admin                                                     | ✅ 018       |
| 005 | Pelan & anggaran kos                                          | ⏳           |
| 006 | Alat ujian dan versi yang dipin                               | ✅           |
| 007 | Rate limiting dua lapis                                       | ✅           |
| 008 | Satu Cron Trigger, agihan dalam kod                           | ✅           |
| 009 | Header keselamatan aset statik                                | ✅           |
| 010 | Codec Firestore menolak nombor bukan integer                  | 🔁 017       |
| 011 | Cache kunci/token: nilai sahaja, tidak pernah promise         | ✅           |
| 012 | `ABORTED` sentiasa dicuba semula                              | 🔁 017       |
| 013 | Log masuk admin melalui Worker + sesi Worker sendiri          | 🔁 018       |
| 014 | Data lead: hash telefon & IP, persetujuan berversi            | ✅           |
| 015 | Laman dijana pada masa build daripada settings; pengawal draf | ✅           |
| 016 | `grant-admin` berjalan terus dengan Node                      | 🔁 018       |
| 017 | Cloudflare D1 sebagai pangkalan data                          | ✅           |
| 018 | Cloudflare Access untuk log masuk admin                       | ✅           |
| 019 | Google Sheet: paparan sahaja, belum dibina                    | ⏳           |
| 020 | Tetapan: hanya kunci operasi boleh diubah dari panel admin    | ✅           |
| 021 | Status tempahan: peralihan berpengawal `last_transition_id`   | ✅           |
| 022 | CHIP: sahkan tandatangan, baca semula, batal sebelum lepaskan | ✅           |
| 023 | Token status tempahan diterbitkan HMAC, tidak disimpan        | ✅           |
| 024 | Emel melalui outbox + Resend                                  | ✅           |
| 025 | Foto serahan dalam R2 peribadi, dipadam selepas tempoh simpan | ✅           |
| 026 | Sandaran: Time Travel + eksport malam yang disahkan           | ✅           |
| 027 | Kemas kini bisnes v2.1 (harga, add-on, jenama, retention)     | ✅ (1 ⏳)    |
| 028 | Reka bentuk semula editorial + kalendar ketersediaan          | ✅ (foto ⏳) |

---

## ADR-001 — Firestore melalui REST + Web Crypto 🔁

**Keputusan.** Worker bercakap dengan Firestore melalui REST API
(`https://firestore.googleapis.com/v1/...`). Ia menandatangani JWT service account dengan
`crypto.subtle` (RS256), menukarnya di `https://oauth2.googleapis.com/token` untuk access
token berumur sejam, dan cache token itu dalam memori isolate.

**Bukti** (wrangler 4.160.0, workerd lokal, Firestore emulator, 10 Nov 2026):

| Percubaan                                                             | Keputusan                                                                                                          |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `firebase-admin@14.5.0` dengan flag `nodejs_compat`                   | **Gagal ketika startup**: `Uncaught ReferenceError: __dirname is not defined` dalam `google-gax/build/src/grpc.js` |
| Tandatangan JWT RS256 dengan `crypto.subtle` dalam workerd            | Lulus; tandatangan disahkan semula oleh Node `crypto`                                                              |
| `:commit`, `:batchGet`, `:runQuery`, `:beginTransaction`, `:rollback` | Semua berfungsi                                                                                                    |

**Ditolak.** `firebase-admin` (tidak boleh dimuatkan langsung). Firebase client SDK dalam
Worker (direka untuk pengguna akhir, tertakluk kepada Security Rules).

**Akibat.** Kita menyelenggara klien kecil sendiri (`apps/worker/src/lib/firestore.ts`,
`firestoreValues.ts`, `googleAuth.ts`). Ia diuji terhadap emulator dalam workerd.

**Belum disahkan.** Pertukaran token OAuth sebenar dengan Google memerlukan service
account sebenar. Penandatanganan dan bentuk permintaan diuji; pengesahan hujung-ke-hujung
dibuat semasa deploy staging pertama (Fasa 1).

---

## ADR-002 — Kunci slot: dokumen-per-hari dalam SATU commit atomik

**Konteks.** Firestore tiada exclusion constraint. Master prompt §6 mencadangkan dua corak
dan meminta kedua-duanya dinilai:

- **Corak A** — cipta dokumen hari satu demi satu, rollback jika mana-mana gagal
  ("best-effort atomicity").
- **Corak B** — satu dokumen ringkasan per unit, dikemas kini dalam satu transaction.

Master prompt mengandaikan REST tidak membenarkan berbilang `create` ber-precondition
dalam satu panggilan. **Andaian itu tidak tepat.**

**Keputusan — "Corak C".** Kekalkan skema `availabilityLocks/{unitId}_{yyyy-MM-dd}`
(satu dokumen per unit per hari), tetapi cipta **semua** hari bagi satu tempahan dalam
**satu** panggilan `:commit`, setiap write dengan `currentDocument.exists = false`,
bersama-sama dokumen `bookings` dan `bookingEvents` tempahan itu.

**Bukti.**

- Dokumen discovery rasmi Firestore, `CommitRequest.writes`:
  _"The writes to apply. Always executed atomically and in order."_
  `Write.currentDocument`: _"The write will fail if this is set and not met by the target
  document."_
- Ujian emulator: commit 3 hari + booking yang bertindih 1 hari dengan kunci sedia ada →
  `409 ALREADY_EXISTS`, **sifar tulisan separa** (tiada kunci, tiada booking).
- Ujian perlumbaan (`apps/worker/test/integration/availabilityLocks.test.ts`): 20
  permintaan serentak bertindih × 50 pusingan → tepat 1 pemenang setiap pusingan, tiada
  kunci yatim, tiada booking yatim. Dijalankan pada setiap CI.

**Perbandingan.**

|                                                              | A: berjujukan + rollback | B: dokumen ringkasan | **C: satu commit atomik** |
| ------------------------------------------------------------ | ------------------------ | -------------------- | ------------------------- |
| Atomicity                                                    | Tidak (best-effort)      | Ya                   | **Ya**                    |
| Kunci yatim jika Worker mati di tengah                       | Mungkin                  | Tidak                | **Tidak**                 |
| Dua permintaan berselang sama-sama gagal walaupun slot bebas | Mungkin                  | Tidak                | **Tidak**                 |
| Booking + kunci dalam satu operasi                           | Tidak                    | Perlu transaction    | **Ya**                    |
| Concurrency antara unit                                      | Baik                     | Bersiri per unit     | **Baik**                  |
| Kod rollback                                                 | Perlu                    | Tiada                | **Tiada**                 |

**Akibat.**

1. **Melepaskan kunci = memadam dokumen.** Tiada field `active`. Kewujudan dokumen ialah
   kunci itu sendiri, supaya `exists=false` kekal satu-satunya sumber kebenaran.
   (Menyimpang daripada §4 yang menyenaraikan field `active`.)
2. Tugas harian "padam kunci tidak aktif > 30 hari" (§6) menjadi "padam kunci bertarikh
   lebih 30 hari lalu".
3. `acquireDayLocks` selamat diulang: jika pemilik yang sama sudah memegang semua hari
   (contoh: respons commit pertama hilang), ia memulangkan `alreadyHeld`.
4. `releaseDayLocks` hanya memadam kunci milik pemilik yang diberi, dalam transaction,
   jadi pelepasan lewat atau berulang tidak boleh membebaskan hari tempahan lain.
5. Had: ≤ 60 hari setiap kunci (`MAX_LOCK_DAYS`), jauh di bawah had 500 write per commit.
6. **Kekasaran peringkat hari** (ikut §5): satu unit hanya boleh digunakan oleh satu
   tempahan pada satu hari kalendar. Lihat nota penggunaan unit dalam
   `BOOKING_AND_INVENTORY_LOGIC.md`.

**Untuk Fasa 2.** Hold yang sudah tamat tetapi belum dibersihkan cron: apabila kunci
gagal kerana hold tamat, jalankan fungsi pembatalan-hold yang sama dengan cron untuk
tempahan itu, kemudian cuba kunci sekali lagi. Satu laluan kod, tiada logik ambil-alih
berasingan.

---

## ADR-003 — Bacaan admin melalui Worker; Security Rules deny-all

> **Selepas ADR-017:** prinsipnya kekal — tiada client membaca atau menulis pangkalan data
> terus; semua melalui `/api/*`. D1 tidak boleh dicapai dari browser langsung, jadi tiada
> "rules" untuk dikonfigurasi.

**Konteks.** §10 membenarkan dua pendekatan untuk bacaan admin dan meminta satu dipilih
secara konsisten: client SDK + rules, atau `GET /api/admin/*`.

**Keputusan.** Semua bacaan admin melalui Worker. `firestore.rules` dan `storage.rules`
ialah `allow read, write: if false` untuk semua orang, termasuk admin yang log masuk.

**Sebab.**

- Satu lapisan penguatkuasaan dan audit, bukan dua model keselamatan untuk diselaraskan.
- Rules deny-all mustahil tersalah konfigurasi; tiada `allow` untuk disemak.
- Worker boleh membentuk respons (baki deposit, gabungan booking + ledger + events).
- Bundle admin tidak perlu Firestore SDK; CSP `connect-src` kekal sempit.

**Trade-off.** Tiada kemas kini realtime; admin memuat semula atau polling. Boleh
diterima untuk operator tunggal. Lebih banyak endpoint `GET` untuk ditulis.

**Menyimpang daripada.** Bullet Fasa 0 "tolak semua akses client kecuali bacaan admin" dan
item ujian "Security Rules benarkan bacaan admin". Ujian rules kini membuktikan sebaliknya:
admin pun ditolak (`firebase/test/rules.test.ts`, 225 ujian).

---

## ADR-004 — MFA admin ✅ (diselesaikan oleh ADR-018)

**Cadangan: (a) naik taraf ke Identity Platform dan wajibkan TOTP.**

- Firebase Authentication asas tidak menyokong TOTP; naik taraf ke Identity Platform
  diperlukan.
- Untuk 1–2 akaun admin, kos dijangka **RM0** (jauh di bawah had percuma).
  ⚠️ Angka had percuma diperoleh daripada sumber sekunder kerana halaman harga rasmi
  disekat dalam sesi pembangunan ini. **Sahkan di halaman harga rasmi Google sebelum
  enable.**
- Jika (a) ditolak, fallback (b): kata laluan kukuh, had percubaan log masuk di Worker,
  amaran email untuk log masuk dari IP baharu, sesi pendek.

**Kemas kini Fasa 1.** Mitigasi (b) yang tidak bergantung pada email **sudah dilaksana**:
had cubaan log masuk (10 / 15 min per IP, 5 / 15 min per emel), sesi maksimum 8 jam dan
tamat selepas 60 minit tidak aktif, audit setiap log masuk/keluar, dan kunci API Firebase
yang tidak pernah sampai ke browser (ADR-013). Amaran emel log masuk dari IP baharu
memerlukan outbox email (Fasa 2).

**Pilihan (c), timbul daripada ADR-013 — cadangan saya sekarang.** Kerana Worker sendiri
yang mengendalikan log masuk, ia boleh menguatkuasakan TOTP (RFC 6238, aplikasi
Authenticator) selepas kata laluan, tanpa Identity Platform dan tanpa kos. Kira-kira
50 baris Web Crypto + ujian; rahsia TOTP per admin disimpan sebagai Worker secret. Satu
aliran, satu tempat untuk diaudit. Kelemahan: kod MFA kita sendiri (walaupun standard
yang ringkas) berbanding perkhidmatan terurus.

**Tindakan pemilik:** pilih (a) Identity Platform, (c) TOTP dalam Worker, atau kekal
dengan mitigasi (b) buat sementara. Laman awam boleh dilancarkan tanpa keputusan ini;
panel admin sebaiknya tidak.

---

## ADR-005 — Pelan & anggaran kos ⏳

Selepas ADR-017/018 hanya satu akaun diperlukan: **Cloudflare**.

| Perkhidmatan        | Pelan                                                                       | Anggaran       |
| ------------------- | --------------------------------------------------------------------------- | -------------- |
| Workers             | **Paid (USD 5/bulan) disyorkan** untuk production; Free cukup untuk staging | USD 5          |
| D1                  | Termasuk; pelan percuma jauh melebihi keperluan                             | RM0            |
| Access (Zero Trust) | Free, sehingga 50 pengguna                                                  | RM0            |
| Turnstile           | Free                                                                        | RM0            |
| Domain              | Pendaftaran tahunan                                                         | ikut pendaftar |

**Kenapa Workers Paid.** Pelan Free menghadkan 10 ms CPU setiap permintaan. Pengesahan
JWT RSA, hash HMAC dan validasi zod boleh melepasi had itu sekali-sekala, dan webhook
bayaran (Fasa 2) yang gagal bukan risiko yang berbaloi untuk menjimatkan USD 5. Paid juga
memanjangkan D1 Time Travel daripada 7 kepada 30 hari.

Firebase Blaze **tidak lagi diperlukan**. Foto serahan (Fasa 2) akan menggunakan
Cloudflare R2, dengan peruntukan percuma 10 GB.

⚠️ Angka daripada sumber sekunder kerana halaman harga rasmi disekat dalam sesi ini;
sahkan sebelum production.

**Tindakan pemilik:** setuju dengan Workers Paid untuk production.
---

## ADR-006 — Alat ujian dan versi yang dipin

- **`@cloudflare/vitest-plugin`** menggantikan `@cloudflare/vitest-pool-workers` yang
  dinamakan dalam master prompt. Pakej lama telah **deprecated dan dinamakan semula**
  (README pakej itu sendiri). Ujian Worker berjalan dalam workerd, runtime yang sama
  dengan production.
- **Vitest 5.1**, `@vitest/coverage-v8` untuk gate coverage 90% pada `packages/shared`.
- **TypeScript dipin `~6.0.3`**: `typescript-eslint@8.72` belum menyokong TypeScript 7
  (peer range `<6.1.0`). Naik taraf apabila ia menyokong.
- **`@firebase/rules-unit-testing`** + **Firebase Emulator Suite** untuk ujian rules.

---

## ADR-007 — Rate limiting dua lapis

Workers Rate Limiting binding hanya menyokong tempoh **10 atau 60 saat** (skema
konfigurasi wrangler: `period: enum [10, 60]`). Had dalam §8 ("5 hold / 10 min",
"10 lead / jam") tidak boleh dinyatakan dengan binding sahaja.

**Keputusan.** (1) Binding `RL_BURST` (20 / 60 s per IP) sebagai barisan pertama yang
murah. (2) Kaunter tetingkap-tetap di Firestore untuk had sebenar.

**Pelaksanaan (Fasa 1).** `apps/worker/src/lib/rateLimit.ts`. Satu dokumen per kunci per
tetingkap (`rateLimits/{rule}_{hash}_{window}`), dinaikkan dengan transform `increment`
atomik; `commit` memulangkan nilai baharu, jadi satu semakan = satu round trip, satu
tulisan. Medan `expiresAt` dibersihkan oleh polisi TTL Firestore
(`firestore.indexes.json`). Kunci sentiasa hash (IP dan telefon tidak pernah menjadi ID
dokumen).

| Had                     | Nilai       |
| ----------------------- | ----------- |
| Lead per IP             | 10 / jam    |
| Lead per nombor telefon | 3 / hari    |
| Log masuk per IP        | 10 / 15 min |
| Log masuk per emel      | 5 / 15 min  |

Diuji termasuk penyerahan serentak (6 serentak untuk had 3 → tepat 3 lulus).
Lead dikira hanya selepas Turnstile lulus, supaya bot tanpa token tidak menelan kos
tulisan Firestore.

---

## ADR-008 — Satu Cron Trigger, agihan dalam kod ✅

Pelan Free Cloudflare menghadkan 5 Cron Trigger **per akaun**; staging + production
dengan 5 jadual masing-masing melebihi had itu.

**Keputusan.** Satu trigger `* * * * *` setiap environment (`wrangler.toml`).
`src/scheduled.ts` menjalankan setiap tugas pada setiap larian: tahanan tamat, overdue,
mesej harian, outbox, pembersihan, foto. Tugas harian memeriksa jam MYT (`08`, `18`, `03`)
dan bergantung pada `dedupe_key` supaya 60 larian dalam sejam menghantar sekali sahaja —
lebih teguh daripada mencari minit tepat (larian yang terlepas tidak menghilangkan mesej).
Setiap tugas idempotent dan terhad (20 baris), dan kegagalan satu tugas tidak menghentikan
yang lain.

---

## ADR-009 — Header aset statik

- Aset statik dihidang terus oleh Cloudflare tanpa melalui Worker, jadi header
  keselamatan mereka datang daripada `apps/web/public/_headers` (disahkan berfungsi di
  `wrangler dev`). Respons API menetapkan header sendiri (`lib/http.ts`).
- `/admin/*` menggantikan CSP dengan versi lebih ketat (tiada Turnstile), `no-store` dan
  `X-Robots-Tag: noindex` (sintaks `! Header` untuk menanggalkan header umum, disahkan di
  `wrangler dev`). `/assets/*` di-cache selama setahun kerana nama fail ber-hash.
- Mekanisme `{{t:key}}` Fasa 0 digantikan oleh ADR-015.

---

## ADR-010 — Codec Firestore menolak nombor bukan integer 🔁

Semua nombor dalam skema ialah integer (sen, bilangan, hari, jam). `encodeValue` melempar
ralat untuk sebarang nombor bukan safe-integer, jadi float **tidak boleh** sampai ke
Firestore walaupun validasi di atasnya terlepas.

---

## ADR-011 — Cache token: nilai sahaja, tidak pernah promise

Access token dicache dalam `Map` peringkat modul sebagai nilai biasa. Promise refresh yang
sedang berjalan disimpan pada instance provider (satu per permintaan), **bukan** dikongsi
antara permintaan — di Workers, menunggu promise milik permintaan lain boleh tergantung.

---

## ADR-012 — `ABORTED` sentiasa dicuba semula 🔁

Apabila beberapa commit menyentuh dokumen yang sama serentak, Firestore boleh menjawab
`ABORTED` (dalam emulator: "Transaction lock timeout" selepas 2 s) dan bukannya jawapan
precondition. `ABORTED` bermaksud **tiada apa-apa ditulis** dan tidak berkata apa-apa
tentang precondition. `Firestore.commit` dan `runTransaction` mencuba semula secara
automatik (backoff berjitter), jadi pemanggil sentiasa mendapat jawapan muktamad seperti
`ALREADY_EXISTS`. Ditemui melalui ujian idempotency webhook (10 create serentak).

---

## ADR-013 — Log masuk admin melalui Worker, dengan sesi Worker sendiri 🔁

**Konteks.** Master prompt mencadangkan browser log masuk dengan Firebase Auth SDK dan
menghantar ID token ke Worker pada setiap permintaan.

**Keputusan.** Browser menghantar emel + kata laluan ke `POST /api/admin/session`. Worker
memanggil Identity Toolkit `accounts:signInWithPassword`, mengesahkan ID token (RS256,
JWKS Google, issuer, audience, expiry, `admin === true`) dengan `jose`, kemudian
mengeluarkan **sesinya sendiri**: token rawak 256-bit dalam cookie `__Host-`,
`HttpOnly`, `Secure`, `SameSite=Strict`. Firestore hanya menyimpan SHA-256 token itu
(`adminSessions/{hash}`).

**Kenapa.**

- **Kunci API Firebase tidak pernah sampai ke browser.** Tiada orang lain boleh
  menggunakannya untuk mendaftar akaun, jadi "signup awam dimatikan" benar-benar
  dikuatkuasakan, bukan sekadar tiada butang.
- **Worker boleh mengehadkan cubaan log masuk** (mitigasi MFA (b)) — mustahil jika browser
  bercakap terus dengan Google.
- **Token tidak boleh dicuri oleh skrip** (HttpOnly), tidak seperti ID token dalam memori JS.
- **Sesi boleh ditamatkan serta-merta** (log keluar, `grant-admin --revoke`), dan pendek:
  8 jam mutlak, 60 minit tidak aktif.
- Bundle admin tiada Firebase SDK: 2.5 KB gzip; CSP `connect-src 'self'` sahaja.

**CSRF.** Cookie `SameSite=Strict`, setiap permintaan yang mengubah keadaan mesti membawa
`Origin` sama, dan badan mesti `application/json`.

**Akibat.** Pembatalan claim `admin` berkuat kuasa pada log masuk seterusnya; untuk
memotong sesi aktif, `grant-admin --revoke` memadam sesi akaun itu. Akaun dengan MFA
Identity Platform (jika diaktifkan kemudian) ditolak oleh aliran ini sehingga ia
disokong (`MFA_REQUIRED` dilog).

Endpoint dan medan disahkan daripada dokumen discovery rasmi Identity Toolkit.

---

## ADR-014 — Data lead: hash telefon & IP, persetujuan berversi

- Telefon dinormalkan ke E.164 (bimbit Malaysia sahaja, `+601…`) dan disimpan bersama
  `phoneHash` = HMAC-SHA256 dengan `PHONE_HASH_PEPPER`, berawalan tujuan (`phone:`), untuk
  had kadar dan pemadanan masa depan tanpa membaca nombor.
- **IP mentah tidak pernah disimpan.** Hanya HMAC (`ip:`), dan hanya dalam ID kaunter had
  kadar serta rekod sesi admin.
- Setiap lead merekod `consent: { privacyVersion, at }` daripada `settings.policyVersions`.
  Versi diambil dari pelayan, bukan dari browser.
- Medan bebas (nama, nota) menolak aksara kawalan; tiada input mentah dipantulkan dalam
  mesej ralat.
- Eksport CSV meneutralkan sel yang bermula dengan `= + - @ tab CR` (CSV injection).

---

## ADR-015 — Laman dijana pada masa build daripada settings; pengawal draf

**Keputusan.** Setiap halaman ialah fungsi TypeScript yang memulangkan HTML melalui
templat `html` yang meng-escape setiap nilai; plugin Vite menjana dokumen penuh semasa
build. Harga, deposit, add-on, lokasi dan polisi dibaca daripada `DEFAULT_SETTINGS` —
objek yang sama digunakan oleh `quote()` di pelayan dan kalkulator di browser.

**Kenapa.** HTML statik: pantas di 4G, boleh diindeks, berfungsi tanpa JS (kecuali borang
dan kalkulator). Tiada `innerHTML`. Angka di halaman tidak boleh bercanggah dengan harga
yang dikira. Lighthouse mobile tempatan: Performance / Accessibility / Best Practices 100.

**Had yang disedari.** Dalam Fasa 1, `settings/*` belum boleh disunting melalui UI, jadi
`DEFAULT_SETTINGS` ialah sumber tunggal dan menukar harga = suntingan kod + deploy. Apabila
UI settings tiba (Fasa 2), laman akan membaca `GET /api/pricing` (atau dibina semula
selepas perubahan settings).

**Pengawal draf.** Kandungan yang belum disahkan pemilik dibalut `draft()`. Build staging
memaparkan banner "DRAF" dan `noindex`. **Build production gagal** selagi ada draf, kunci
ujian Turnstile, atau `VITE_SITE_ORIGIN` tiada. Kandungan tekaan tidak boleh sampai ke
pelanggan secara tidak sengaja.

**Pemuat config Vite.** Kod build-time mengimport `shared` melalui laluan relatif
(`src/render/shared.ts`) kerana pemuat config Vite memuatkan pakej bare dengan Node biasa,
yang tidak dapat menyelesaikan import TypeScript tanpa sambungan. Kod browser kekal
menggunakan `@lensarent/shared/...`.

---

## ADR-016 — `grant-admin` berjalan terus dengan Node 🔁

Skrip menggunakan type stripping Node 22.18+ (tiada `tsx`, tiada build) dan mengimport
`googleAuth.ts` / `identityToolkit.ts` Worker terus — kedua-dua fail hanya menggunakan
sintaks TypeScript yang boleh dibuang dan tiada import relatif tanpa sambungan. Ia
menetapkan/menarik balik claim melalui Identity Toolkit Admin REST, dan `--revoke` juga
memadam sesi admin akaun itu. Diuji terhadap emulator Auth + Firestore.

---

## ADR-017 — Cloudflare D1 sebagai pangkalan data

**Konteks.** Pemilik mahu sistem yang lebih ringkas dan mencadangkan Google Sheet. Sheet
ditolak sebagai pangkalan data utama: tiada penulisan atomik (dua pelanggan boleh menempah
hari yang sama), sel boleh disunting tanpa jejak, kuota API, dan risiko perkongsian fail
yang mengandungi data peribadi. Pemilik bersetuju dengan Pilihan C: D1 + Access.

**Keputusan.** Data dalam **Cloudflare D1** (SQLite terurus), dicipta dengan
`--location apac`. Skema dalam `apps/worker/migrations/*.sql`, digunakan dengan
`wrangler d1 migrations apply`.

**Kenapa lebih baik daripada Firestore untuk bisnes ini.**

|                     | Firestore (dahulu)                              | D1 (sekarang)                                                   |
| ------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| Akaun               | Google Cloud + Cloudflare                       | Cloudflare sahaja                                               |
| Kelayakan           | Service account JSON, tandatangan JWT sendiri   | Binding `DB` — tiada kunci                                      |
| Kekangan            | Tiada; semua dalam kod                          | PRIMARY KEY, CHECK, trigger **sebagai lapisan kedua**           |
| Anti double-booking | `exists=false` setiap dokumen dalam satu commit | PRIMARY KEY `(unit_id, date)` dalam satu batch                  |
| Ujian               | Emulator Java, ~25 s                            | D1 tempatan dalam workerd, tiada pemasangan                     |
| Backup              | Export terurus (perlu Blaze)                    | Time Travel (7 hari Free / 30 hari Paid) + `wrangler d1 export` |

**Semantik yang disahkan.**

- `db.batch([...])` ialah satu transaksi SQL: jika satu statement gagal, semuanya
  di-rollback (dokumentasi D1, dipetik dalam sumber sekunder; **diuji terus** dalam
  `test/integration/database.test.ts`).
- Perangkap: UPDATE/DELETE yang tidak menjejaskan sebarang baris **bukan** kegagalan,
  jadi batch tetap commit. Statement yang mesti berlaku bersama dikawal dengan syarat SQL
  (contoh: audit dimasukkan `WHERE EXISTS` lead itu).
- Pelanggaran PRIMARY KEY/UNIQUE dikesan oleh `isUniqueViolation` (diuji).
- Ujian perlumbaan 20 permintaan × 50 pusingan: tepat seorang pemenang setiap pusingan,
  tiada baris separa.

**Akibat.**

- ADR-001 (REST Firestore), 010 (codec), 012 (`ABORTED`) tidak lagi relevan.
- Masa disimpan sebagai rentetan ISO-8601 UTC (boleh disusun, mudah dibaca di konsol D1).
- Kunci dilepaskan dengan DELETE (sama seperti ADR-002).
- `webhook_events`, `receipt_counters`, `ledger_entries` (dengan trigger append-only) dan
  jadual tempahan ditambah dalam migrasi Fasa 2.
- Had pelan percuma D1 (5 juta baris dibaca / 100 ribu ditulis sehari, 500 MB setiap
  pangkalan data) jauh melebihi keperluan. ⚠️ Daripada sumber sekunder; sahkan di
  halaman harga rasmi.

---

## ADR-018 — Cloudflare Access untuk log masuk admin

**Keputusan.** Aplikasi Cloudflare Access melindungi `/admin/*` dan `/api/admin/*`. Admin
log masuk dengan **kod sekali guna (OTP) ke emel** atau akaun Google; Access hanya
menghantar kod kepada emel yang dibenarkan oleh polisinya.

**Pertahanan berlapis.** Worker **tidak** bergantung pada konfigurasi Access sahaja. Setiap
permintaan admin:

1. mesti membawa header `Cf-Access-Jwt-Assertion` (bukan cookie — Cloudflare mengesyorkan
   header kerana cookie tidak dijamin dihantar);
2. JWT disahkan dengan `jose`: tandatangan RS256 terhadap kunci pasukan di
   `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, issuer pasukan, audience =
   tag AUD aplikasi, tamat tempoh;
3. emel mesti ada dalam `ADMIN_EMAILS` Worker;
4. permintaan yang mengubah data mesti dari origin sendiri (CSRF).

Laluan yang tersalah konfigurasi atau URL `workers.dev` tanpa Access → **401**. Kunci
dicache sebagai nilai (ADR-011) dan diambil semula sekali apabila Cloudflare memutar kunci.

**Kesan.**

- **MFA (ADR-004) selesai**: OTP emel ialah faktor kedua berasaskan akses peti emel, dan
  boleh diperketat dalam polisi Access (contoh: wajibkan Google dengan 2FA) tanpa kod.
- Dibuang: log masuk Firebase, sesi Worker, had cubaan log masuk, `grant-admin`.
  Menambah/membuang admin = ubah polisi Access **dan** `ADMIN_EMAILS`.
- Log keluar: `/cdn-cgi/access/logout`.
- Pembangunan tempatan: `ACCESS_DEV_EMAIL` (ditolak oleh Worker di staging/production).
- Pelan percuma Zero Trust: sehingga 50 pengguna. ⚠️ Sumber sekunder; sahkan.
- ⚠️ Belum diuji dengan Access sebenar (perlukan akaun). Semakan pertama selepas deploy staging.

---

## ADR-019 — Google Sheet sebagai paparan sahaja ⏳

Pemilik suka melihat data dalam Sheet. D1 kekal sumber kebenaran; Sheet hanya cermin.

**Sekarang:** panel admin → "Eksport CSV" → buka atau import dalam Google Sheets.

**Belum dibina (perlu keputusan):** penyegerakan automatik. Pilihan paling ringkas ialah
URL CSV rahsia (token panjang, boleh ditukar) yang dibaca oleh `IMPORTDATA` dalam Sheet.
Trade-off: sesiapa yang memegang URL itu boleh membaca nama dan telefon pelanggan. Ia
tidak dilindungi Access kerana pelayan Google yang mengambilnya. Pilihan lain (Sheets API)
memerlukan semula service account Google, bertentangan dengan matlamat "Cloudflare sahaja".

---

## ADR-020 — Tetapan: hanya kunci operasi boleh diubah dari panel admin ✅

Harga, deposit, tambahan, lokasi dan versi polisi muncul dalam laman statik (dijana masa
build, ADR-015) dan dalam teks undang-undang. Jika admin boleh mengubahnya dalam panel,
laman akan memaparkan harga yang berbeza daripada yang dicaj.

**Keputusan.** Jadual `settings` hanya menyimpan kunci dalam `ADMIN_EDITABLE_SETTINGS`:
`handoverSlots`, `peakPeriods`, `holdMinutes`, `minLeadHours`, `buffer`, `retention`.
`loadSettings` menindih nilai lalai kod dengan baris yang sah; baris yang tidak lagi lulus
zod diabaikan dan dilog (satu baris rosak tidak boleh menjatuhkan aliran tempahan).
Kunci lain berubah hanya melalui kod + deploy.

---

## ADR-021 — Status tempahan: peralihan berpengawal `last_transition_id` ✅

D1 tidak mempunyai `SELECT … FOR UPDATE`, dan `UPDATE` yang tidak sepadan bukan kegagalan.

**Keputusan.** Setiap peralihan ialah SATU batch: penyata pertama
`UPDATE bookings SET status = ?, last_transition_id = <baharu> WHERE id = ? AND status = <dilihat>`;
setiap penyata lain (event, audit, kunci, lejar, outbox, resit) membawa pengawal
`EXISTS (… WHERE id = ? AND last_transition_id = <baharu>)`. Jika pihak lain mengubah
tempahan dahulu, tiada apa yang berlaku dan pemanggil mendapat `StaleBookingError` (HTTP
409 `BOOKING_CHANGED`). `canTransition` disemak dahulu; lajur yang boleh diubah bersama
peralihan ada dalam senarai putih. Admin juga menghantar `from` (status yang dilihat) supaya
skrin lapuk tidak boleh bertindak.

---

## ADR-022 — CHIP: sahkan tandatangan, baca semula, batal sebelum lepaskan ✅

Butiran: `PAYMENT_AND_DEPOSIT_SPEC.md`. Tiga peraturan:

1. Callback mesti lulus RSA-SHA256 atas badan mentah; selepas itu pembelian **dibaca semula**
   daripada API (badan callback tidak menentukan hasil).
2. Webhook dan rekonsiliasi cron memanggil fungsi yang sama (`settlePayment`).
3. Hari tahanan dilepaskan **hanya** selepas CHIP mengesahkan pembelian tidak boleh dibayar
   (`cancelled/expired/…` atau `POST /cancel/` berjaya). Digabung dengan `due_strict`, ini
   menutup perlumbaan "dibayar selepas tarikh diberi kepada orang lain".

Ditolak: SDK CHIP (tiada SDK rasmi untuk Workers; `fetch` + Web Crypto memadai); bayaran
balik automatik melalui API (YAGNI untuk MVP).

---

## ADR-023 — Token status tempahan diterbitkan HMAC, tidak disimpan ✅

Pelanggan perlu melihat status tanpa akaun. Token = `HMAC(PHONE_HASH_PEPPER, "lookup:" +
bookingId)`; pangkalan data menyimpan SHA-256 token sahaja. Kerana token boleh diterbitkan
semula, emel boleh membawanya kemudian tanpa ia pernah disimpan. Token bergerak dalam header
`X-Booking-Token` dan dalam **fragmen** URL emel (`#t=`), yang tidak dihantar oleh pelayar ke
mana-mana pelayan atau log. Perbandingan masa-tetap (`crypto.subtle.timingSafeEqual`).
Rujukan salah dan token salah memberi 404 yang sama. Trade-off: menukar pepper membatalkan
semua pautan status (dan hash telefon) — tukar hanya jika bocor.

---

## ADR-024 — Emel melalui outbox + Resend ✅

Emel tidak dihantar dalam permintaan atau batch tempahan. Batch menulis baris
`notifications_outbox` (berpengawal, `dedupe_key` UNIQUE); cron menghantar dengan
`Idempotency-Key` = id baris, mencuba semula 2, 4, 8 … minit (maks 6). Payload hanya id;
kandungan dijana ketika dihantar, dalam BM, setiap nilai di-escape. Tanpa `RESEND_API_KEY`

- `EMAIL_FROM`, mesej menunggu dalam outbox. Rekod yang dihantar dipadam selepas 90 hari.

Dipilih Resend: REST ringkas, tiada SDK diperlukan, domain sendiri, pelan percuma memadai.
Alternatif: Cloudflare Email Routing (hanya ke alamat disahkan — tidak sesuai untuk pelanggan).

---

## ADR-025 — Foto serahan dalam R2 peribadi ✅

Bukti keadaan kamera untuk urusan deposit. Bucket R2 **tanpa akses awam**; muat naik dan
paparan hanya melalui `/api/admin/*` (Access + semakan Worker). Jenis ditentukan oleh
**bait pertama** (JPEG/PNG/WebP sahaja), had 8 MB, `Cache-Control: no-store`, `nosniff`.
Serahan memerlukan ≥1 foto `checkout`; pemulangan ≥1 foto `return`. Cron memadam objek
`retention.photoDays` (lalai 30) selepas tempahan ditutup; pertikaian mengekalkannya.
Risiko diketahui: foto telefon mungkin mengandungi EXIF/GPS lokasi serahan — hanya admin
melihatnya; buang EXIF jika foto dikongsi keluar.

---

## ADR-026 — Sandaran: Time Travel + eksport malam yang disahkan ✅

Lapisan 1: D1 Time Travel (point-in-time). Lapisan 2: `.github/workflows/backup.yml` —
`wrangler d1 export` setiap malam, **dipulihkan ke D1 sementara dan disemak**
(`scripts/verify-backup.sh`: `quick_check`, migrasi, bilangan baris) sebelum dimuat naik
ke bucket R2 peribadi `lensarent-backups`. Pulih diuji secara tempatan (18 Nov 2026).
Keperluan: secret GitHub `CLOUDFLARE_API_TOKEN` (id akaun dalam `wrangler.toml`);
peraturan lifecycle R2 (cadangan: padam selepas 90 hari). Prosedur: `RUNBOOK_MANUAL_FALLBACK.md`.

---

## ADR-027 — Kemas kini bisnes v2.1 ✅

Sumber: `docs/BUSINESS_UPDATE_v2.1.md` (28 Nov 2026), mengatasi master prompt jika bercanggah.
Dokumen itu menyebut Firestore; di sini `settings/*` bermaksud `DEFAULT_SETTINGS` dalam kod
ditambah baris `settings` D1 untuk kunci admin-editable (ADR-020).

| Perkara        | Pelaksanaan                                                                                                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harga          | 4900 / 8000 / 11000, kemudian 3500 × hari (Standard Combo + hard case)                                                                                                                                                                                  |
| Add-on         | Model baharu `perDaySen` × `rentalDays`; `options` (pilih ≥ 1, harga sama) dan `included` (percuma). Permintaan: `{ code, options }`, tiada `qty`. Lejar: satu `ADD_ON` setiap add-on, `note` = kod, lens dan hari (ganti `meta.addOnKey`/`meta.days`). |
| Caj lewat      | _(Dipinda oleh ADR-032.)_ Had 24 jam = `lateFeeCapSen` (harga 1 hari set asas sahaja, RM49), disnapshot dalam `bookings.add_ons` semasa hold.                                                                                                           |
| WhatsApp       | +60 11-1302 4833; nombor lama dibuang (ujian `legacyValues.test.ts` menghalangnya kembali).                                                                                                                                                             |
| Jenama         | _(Digantikan oleh ADR-031: hijau lumut.)_ Oren `#FF6B2C`, hijau WhatsApp `#25D366`. Kedua-duanya terlalu cerah untuk teks putih (2.8:1, 2:1), jadi butang guna teks gelap; teks oren guna `#B3420F` (5.7:1).                                            |
| Retention foto | `retention.photoHours` = 24: dipadam 24 jam selepas tempahan ditutup (deposit selesai). Tempahan `disputed` menyimpannya sehingga selesai — kemudian dipadam 24 jam selepas ditutup (mengikut kontrak "sehingga selesai").                              |
| Nilai ganti    | `settings.replacementValues` (admin-editable); senarai pilihan dalam borang selesai deposit. Haus dan lusuh boleh dicaj.                                                                                                                                |
| Landing        | Hero "Mula RM49/hari · Pakej Standard Combo + hard case", tiada deposit di hero/jadual harga; kad add-on "setiap hari"; kalkulator dengan deposit berasingan. Tiada gambar produk lagi, jadi nota "*Gambar termasuk item add-on" belum diperlukan.      |
| Cap jari       | Tidak dibina.                                                                                                                                                                                                                                           |

Data lama tidak dikira semula: setiap tempahan menyimpan harga dan add-on sendiri.

---

## ADR-028 — Reka bentuk semula editorial + kalendar ketersediaan ✅ (foto ⏳)

Arahan pemilik (28 Nov 2026): laman premium yang membina kepercayaan dan menaikkan tempahan,
tanpa merosakkan logik tempahan atau bayaran.

**Arah seni.** Editorial: kertas hangat `#F6F2EC` dan dakwat `#0E0E10` berselang, tajuk serif
besar (Instrument Serif) dengan aksen italik oren, teks Manrope. Kedua-dua fon dihoskan
sendiri (`public/fonts`, SIL OFL, lesen disertakan, 68 KB) — tiada pakej runtime, tiada
Google Fonts (CSP `font-src 'self'` kekal). Tiada bentuk hiasan atau ikon generik.

**Foto.** Produk hanya dengan foto sebenar (`docs/PHOTOGRAPHY_BRIEF.md`). Slot yang belum ada
foto dipaparkan sebagai bingkai berlabel dan didaftar sebagai `draft()`, jadi production
tidak boleh dilancarkan dengan bingkai kosong. Satu gambar suasana dijana AI (kredit
ElevenLabs pemilik habis selepas satu gambar), tanpa orang/kamera; huruf rekaan dipotong.

**Kepercayaan.** Hanya fakta operasi sebenar: senarai semak + foto keadaan (diwajibkan oleh
sistem), deposit DuitNow, MyKad tidak disimpan (dipinda ADR-032), CHIP, polisi bertulis, WhatsApp pemilik.
Tiada ulasan, bintang, jaminan atau insurans rekaan; laman menyatakan belum ada ulasan.

**Tempahan.** Kalendar sendiri (`src/calendar.ts`) menggantikan input tarikh: hanya hari
dengan slot, ≥ `minLeadHours`, dalam ufuk tempahan, dan tidak penuh boleh dipilih; julat
pulang dihadkan `maxRentalDays` dan tidak boleh melintasi hari penuh. Butang hari dengan
label penuh untuk pembaca skrin. Slot tunggal dipilih automatik; `?addon=` mengisi add-on;
pengawal hantar berganda. Server tetap menyemak semuanya (`planBooking`, kunci D1).

**Tiada gaya sebaris.** CSP `style-src 'self'` menyekat atribut `style`; ujian render gagal
jika mana-mana halaman menggunakannya.

## ADR-029 — Gambar rasmi pengeluar (DJI, LionShield) untuk slot yang sepadan ✅

Keputusan pemilik (29 Nov 2026): guna gambar rasmi DJI bagi slot yang menunjukkan model dan
aksesori yang **sama** dengan kit LensaRent, kerana unit itu dibeli dan disewakan, bukan
ditiru. Risiko hak cipta telah diterangkan dan diterima oleh pemilik; kebenaran DJI belum
diminta.

**Syarat.** Gambar orang lain dilabel "Gambar: <pengeluar>" pada gambar itu sendiri; teks tidak lagi
menyebut "kit sebenar kami" (ujian render menyemaknya); alt menerangkan apa yang kelihatan,
bukan pemilikan; tiada gambar dijana AI untuk produk; tiada gambar penjual lain (banner
Shopee LionShield dengan logo kedai, "FAST DELIVERY", bendera) dan tiada gambar case jenama
lain.

**Slot.** `hero-pocket4p` dan `detail-gimbal` dipotong daripada gambar kamera DJI;
`addon-vlog-combo` = flat lay rasmi Vlog Combo (powerbank LionShield tiada dalam gambar, dan
kapsyen menyatakannya). Pemilik kemudian menghantar gambar Shopee LionShield (29 Nov):
`detail-hardcase` = gambar case terbuka LionShield, dilabel "Gambar: LionShield"; garisan
anotasi merah penjual dibuang (produk tidak diubah; cincin merah butang rakam kamera
dikekalkan). Kemudian (29 Nov): `kit-standard` = flat lay rasmi DJI Standard Combo 4P (hard
case LionShield tiada dalam gambar; senarai kit menyatakannya) dan `addon-lens-filter` =
penapis VND 2-32 LionShield pada kamera bersama magnetic base, dari banner penjual (dipotong;
kapsyen merah "Magnetic Base" di atas latar putih dicat putih; produk tidak diubah). Gambar
CPL dipegang tangan yang digunakan dahulu terlalu kabur dan berkesan gerakan, jadi diganti.
Gambar kecil (< 800 px) dipaparkan dalam kad putih, tidak diregang selebar lajur. Gambar Osmo Pocket **4** (satu lensa, dengan
gimbal clamp) ditolak kerana itu model lain; banner enam penapis ditolak kerana memaparkan
penapis yang tidak disewakan (UV, ND, Mist, Diffusion). Kesemua enam slot kini ada gambar. Slot ketujuh `addon-powerbank` (29 Nov): LionShield Battery
Handle 5000mAh, dipotong daripada banner Shopee mereka (produk sahaja, tanpa teks), dipaparkan
di sebelah gambar Vlog Combo kerana add-on itu ialah "Vlog Combo + Powerbank".

**Kemudian.** Gantikan dengan foto kit sendiri apabila ada: lebih dipercayai pelanggan dan
menghapuskan risiko hak cipta. Jalankan skrip tanpa `--credit` dan label hilang sendiri.

## ADR-030 — Ilustrasi AI untuk slot lens filter ✅

Keputusan pemilik (29 Nov 2026): gunakan versi gambar penapis LionShield yang dibersihkan AI
(ElevenLabs, model `bytedance-seedream-5.5`), kerana "pelanggan kisah fungsi, bukan butiran
lens". Pembangun menolak hasil itu dahulu kerana AI mengubah produk: tulisan "VND2-32" pada
penapis menjadi "WIO5.32" dan panel belakang dilukis semula. Pemilik menerima perbezaan itu.

**Syarat.** Gambar dilabel "Gambar: ilustrasi AI" (bukan "LionShield", kerana gambar itu
bukan lagi gambar mereka); alt bermula dengan "Ilustrasi"; pengenalan bahagian "Isi kotak"
menyatakan butiran kecil mungkin berbeza. Hanya slot `addon-lens-filter`. Gantikan dengan foto
sendiri apabila ada (jalankan skrip tanpa `--credit`).

## ADR-031 — Identiti hijau lumut (moss green) ✅

Arahan pemilik (29 Nov 2026): buang sepenuhnya identiti oren; laman perlu kelihatan premium,
canggih dan dipercayai, dengan palet hijau lumut yang diilhamkan oleh bahasa reka bentuk peranti
premium (inspirasi sahaja, tiada jenama atau reka bentuk ditiru). Ini menggantikan warna jenama
v2.1 §8 (oren `#FF6B2C`, hijau WhatsApp `#25D366`).

**Palet** (`apps/web/src/styles.css`, token `:root`): moss `#53634B` (butang utama, teks aksen
di latar terang), deep forest `#303B32` (seksyen gelap), warm ivory `#F2F0E7` (latar), soft
beige `#E6E2D5` (seksyen kedua, panel gambar), champagne gold `#C4AD7B` (aksen di latar gelap
dan garis halus sahaja), graphite `#292D29` (teks), muted sage `#A6B09B` (teks sekunder di latar
gelap), off-white `#FAF9F5` (kad). Kontras disemak (WCAG AA): teks off-white di atas moss 6.1:1;
moss di atas ivory 5.7:1; sage di atas forest 5.2:1; gold di atas forest 5.4:1. Gold tidak
mencapai 3:1 di atas moss, jadi seksyen akhir guna `--gold-light #E6D7B4` (4.5:1). Butang
WhatsApp tidak lagi hijau WhatsApp: butang kedua (outline) dalam warna jenama.

**Arah seni.** Hero gelap seperti kempen produk: kamera DJI tanpa latar (`scripts/cutout.py`
membuang latar putih sahaja; produk tidak diubah, label "Gambar: DJI" kekal) berdiri dalam
cahaya studio hijau hutan dengan butiran filem halus, dan tiga nota spesifikasi yang disahkan
(1″, 3×, 4K/240). Di telefon, kamera yang ramping duduk di sebelah tajuk supaya produk kelihatan
tanpa skrol. Gambar berlatar putih lain diletakkan pada panel beige (`mix-blend-mode: multiply`)
supaya semuanya sekata. Setiap seksyen mempunyai komposisi sendiri: pakej sebagai kad produk
bergambar (kad asas gelap dengan garis emas), "Kenapa" sebagai pernyataan besar di sebelah senarai
bernombor, langkah sebagai satu garis perjalanan, kepercayaan di atas forest, seruan akhir sebagai
halaman kempen moss. Fon kekal Instrument Serif + Manrope (dihoskan sendiri, sudah editorial);
sudut butang dan kad dikecilkan (2–4 px), label butang huruf besar berjarak.

**Dibuang.** Gambar suasana malam AI (cahayanya oren, bertembung dengan palet); token oren dan
WhatsApp. Tangkapan skrin tempahan dan `og.jpg` dijana semula dalam palet baharu. Ujian render
gagal jika warna lama kembali dalam CSS, favicon atau mana-mana halaman.

**Tidak berubah.** Logik tempahan, harga, API, pangkalan data dan laluan. Disahkan dengan ujian
penuh dan semakan pelayar (kalendar, prefill add-on, sebut harga, hantar tahanan, kalkulator).

## ADR-032 — Selaras dengan Perjanjian Sewaan pemilik (MyKad, caj lewat, perlindungan) ✅

Pemilik menghantar Perjanjian Sewaan (Terma dan Syarat, muka surat 3–5) pada 29 Nov 2026.
Jadual 1 sama dengan sistem: set asas 10 item, Vlog Combo 14 item, dan kesemua 16 nilai ganti
sepadan dengan `settings/replacementValues`. Tiga keputusan pemilik:

1. **MyKad — gambar diambil (pilihan B).** Gambar MyKad depan dan belakang (bertanda
   "SALINAN UNTUK SEWAAN KAMERA LensaRent SAHAJA — [TARIKH]") dan gambar penyewa memegang
   peralatan ialah syarat wajib sewaan. MyKad asal tidak ditahan. Gambar ini diambil dan
   disimpan **oleh pemilik, di luar sistem**, dan dimusnahkan sejurus deposit dipulangkan
   tanpa pertikaian. Sistem kekal: hanya 4 digit terakhir, pengesah dan masa; tiada muat naik
   MyKad (peraturan 12). Laman (langkah, kepercayaan, FAQ, panduan, terma §2, notis privasi)
   dan emel pengesahan kini menyatakan amalan sebenar; janji lama "tiada salinan atau gambar
   MyKad" dibuang. Risiko: tanggungjawab PDPA lebih berat (keselamatan dan pemusnahan salinan
   adalah tanggungjawab pemilik); runbook menetapkan cara menyimpannya.
2. **Had caj lewat = RM49 sahaja** (kadar sewa sehari set asas), add-on tidak ditambah.
   `dailyChargeSen` diganti `lateFeeCapSen(pricing)`; snapshot tempahan baharu menyimpan
   `lateFeeCapSen`. Tempahan lama (data ujian staging sahaja) jatuh kepada harga 1 hari semasa.
3. **Tiada DJI Care / pelan perlindungan pengeluar.** Laman tidak pernah menyebutnya; frasa itu
   perlu dibuang daripada klausa B5 PDF pemilik.

Pindaan yang dicadangkan kepada PDF pemilik (bukan dalam repo): B5 buang "yuran penggantian di
bawah pelan perlindungan pengeluar"; B7 tambah tempoh ihsan 30 minit dan nyatakan had "RM49";
notis privasi versi Inggeris (PDPA s.7(3)); warna tajuk ikut jenama hijau lumut (ADR-031).

## ADR-033 — Lebih daripada satu kamera (Nikon Z50 II) ✅

Pemilik menambah **Nikon Z50 II + kanta 16-50mm** (dibeli 6 Dis 2026, sampai 8–9 Dis).
Keputusan pemilik: harga 1 hari RM59, 2 hari RM110, 3 hari RM150, 4 hari ke atas RM45/hari;
**deposit RM100 juga**; **1 tempahan = 1 kamera**.

- `settings/pricing` diganti `settings/products` (`items: [{ id, name, active, pricing,
addOnCodes }]`). Setiap kamera ada harga sendiri dan senarai add-on yang sesuai dengannya
  (Pocket: Vlog Combo, lens filter; Nikon: tiada buat masa ini). Deposit, lokasi, slot,
  pembatalan dan caj lewat dikongsi. Bukan kunci yang boleh diubah admin (ADR-020): perubahan
  harga = perubahan kod + deploy, seperti sebelum ini.
- Migrasi `0003_products.sql`: `units.product_id` dan `bookings.product_id` (lalai
  `pocket-4p` untuk baris sedia ada), indeks `(product_id, status, sort_order)`, trigger yang
  memastikan unit tempahan sama model dengan tempahan, dan unit yang sudah ada tempahan tidak
  boleh ditukar model (barisan kedua; Worker menyemak dahulu).
- Ketersediaan dikira **per kamera**: `/api/availability?product=…`, `/api/quote` dan hold
  memilih hanya unit aktif model itu. Kunci hari (`availability_locks`) tidak berubah — kunci
  masih per unit, jadi peraturan anti double-booking (peraturan 4) kekal.
- Had caj lewat ikut peraturan ADR-032 yang sama: harga 1 hari kamera yang disewa — **RM59
  untuk Nikon** (disnapshot dalam tempahan). Perlu disahkan pemilik bersama klausa B7.
- Laman: bahagian Nikon dalam "Kamera & pakej", dua jadual harga, kalkulator pilih kamera,
  langkah "Pilih kamera" di `/tempah` (`?kamera=` prefill).

Kemas kini 6 Dis 2026 (jawapan pemilik):

- **Isi set Nikon disahkan** ("takda apa yg ditambah"): kamera, kanta 16-50mm, 2 bateri, kad
  64GB, beg bahu kecil, strap/kabel USB/penutup kanta — semak semula dengan kotak bila sampai.
- **Gambar:** gambar rasmi Nikon (hadapan, kanta Z DX 16-50mm VR yang sama) daripada
  imaging.nikon.com, dipotong dengan `cutout.py` dan dilabel "Gambar: Nikon" (ADR-029, pemilik
  bersetuju gambar pengeluar sesuai).
- **Spesifikasi** disemak dengan halaman rasmi Nikon (imaging.nikon.com/…/z50_2/): 20.9 MP
  DX, EXPEED 7, AF 9 jenis subjek, sehingga 30 fps, 4K/60p (crop), Full HD/120p, skrin
  vari-angle 3.2" sentuh, EVF OLED, input mic & bicu fon kepala.
- **Nilai ganti** (dikemas kini 7 Dis 2026, kumpulan `NIKON_Z50II`): body kamera RM3,500
  (`NIKON_Z50II`), kanta 16-50mm RM899 (`NIKON_LENS_16_50`), bateri RM299 setiap satu
  (`NIKON_BATTERY`; set ada 2), kad 64GB RM40 (`NIKON_SD_64GB`), beg RM50 (`NIKON_BAG`),
  strap + kabel USB + penutup kanta RM30 sekali (`NIKON_ACCESSORIES`). Jumlah set: RM5,117.
- **Deposit Nikon kekal RM100** (sama seperti Pocket), keputusan pemilik 7 Dis 2026, walaupun
  nilai ganti set hampir RM5,000. Risiko diterima: perlindungan bergantung pada MyKad dan
  perjanjian sewaan. Pilihan lain yang ditolak buat masa ini: deposit lebih tinggi untuk Nikon,
  atau Nikon hanya untuk pelanggan `returning`.

Landing page disusun semula untuk dua kamera (6 Dis 2026, permintaan pemilik — sebelum ini
ia berpusat pada Pocket): hero menunjukkan kedua-dua kamera dan harga mula setiap satu;
seksyen **01 Pilih kamera** (`#kamera`) dengan dua kad "Pilih ini jika:" dan jadual
perbandingan ringkas; kemudian **02 Pocket 4P** (`#kamera-pocket-4p`, pakej & add-on) dan
**03 Nikon Z50 II** (`#kamera-nikon-z50ii`, isi set); seksyen umum (kenapa, cara sewa,
harga, FAQ, borang) menyusul. Tangkapan skrin tempahan dan `og.jpg` dijana semula dengan
langkah pilih kamera dan kedua-dua kamera. Teks pemilihan (`cameraGuide`,
`cameraComparison`) berada dalam `content/site.ts`.

Belum ada: unit Nikon sebenar dalam armada production (admin → Unit → Tambah, kamera
"Nikon Z50 II"); Jadual 1 PDF pemilik untuk Nikon. Di staging, unit
ujian `nikonz50ii-01` dimasukkan terus ke D1.

---

## ADR-034 — Ambil percuma di rumah, hantar ke rumah pelanggan dicaj setiap trip ✅

**Keputusan pemilik (8 Dis 2026).** Tiada lagi "ambil & pulang percuma di tiga lokasi".
Pelanggan ambil dan pulang kamera **percuma di rumah pemilik (Parit Buntar)**, atau pemilik
hantar/ambil balik **di rumah pelanggan** dengan caj **setiap trip**: Parit Buntar RM5,
Nibong Tebal RM10, Bandar Baharu RM10. Hantar dan ambil balik dikira berasingan (contoh:
hantar ke Nibong Tebal, pulang sendiri ke rumah pemilik = RM10).

**Pelaksanaan.** Tiada logik harga baharu — `quote()` memang sudah caj yuran lokasi ambil +
yuran lokasi pulang secara berasingan. Yang berubah:

- `meetupLocations` dapat dua medan: `kind` (`self` = datang ke kami, `delivery` = kami ke
  rumah pelanggan) dan `area` (nama bandar untuk baris kawasan di laman). ID baharu:
  `rumah-lensarent`, `hantar-parit-buntar`, `hantar-nibong-tebal`, `hantar-bandar-baharu`.
  `meetupLocations` bukan tetapan boleh-ubah admin (ADR-020), jadi tiada override D1 yang
  perlu dipindahkan. Slot `malam` melayan keempat-empat lokasi.
- Salinan laman (`content/site.ts`) dijana daripada `kind`/`area`/`feeSen`: langkah, sebab,
  FAQ, terma, nota di bawah pilihan lokasi `/tempah`, dan fakta hero "Hantar dari RM5".
- Label caj: "Caj hantar/ambil" (lejar `MEETUP_FEE` tidak berubah).
- Emel pengesahan dan peringatan ambil memberitahu di mana alamat dikongsi (lihat bawah).

**Privasi — alamat tidak masuk sistem.**

- _Alamat pemilik:_ laman dan emel hanya menyebut "Rumah LensaRent, Parit Buntar"; alamat
  penuh dihantar melalui WhatsApp selepas bayar. Alamat rumah tidak terdedah kepada umum.
- _Alamat pelanggan:_ dikongsi melalui WhatsApp, tidak disimpan dalam D1 (kurang data
  peribadi, kurang skop PDPA). Polisi privasi menyatakannya.

**Alternatif ditolak.** Ruangan alamat dalam borang (data peribadi tambahan, perlu polisi
simpanan dan pemadaman; YAGNI pada skala sekarang). Caj sekali setiap tempahan (pemilik
menanggung dua trip).

**Risiko.** Pelanggan lupa WhatsApp alamat → emel pengesahan dan peringatan sehari sebelum
mengingatkan. Tempahan staging lama yang merujuk ID lokasi lama memaparkan ID mentah dalam
emel (data ujian sahaja).

## Dependency & justifikasi

| Pakej                                                                                           | Di mana        | Sebab                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zod`                                                                                           | shared, worker | Validasi input & settings; satu-satunya dependency runtime Fasa 0                                                                                                                        |
| `typescript`, `eslint`, `typescript-eslint`, `@eslint/js`, `eslint-config-prettier`, `prettier` | root (dev)     | TS strict, lint, format                                                                                                                                                                  |
| `vitest`, `@vitest/coverage-v8`                                                                 | dev            | Ujian + gate coverage                                                                                                                                                                    |
| `@cloudflare/vitest-plugin`                                                                     | worker (dev)   | Jalankan ujian dalam workerd                                                                                                                                                             |
| `wrangler`, `@cloudflare/workers-types`                                                         | worker (dev)   | Dev lokal, deploy, jenis runtime                                                                                                                                                         |
| `vite`                                                                                          | web (dev)      | Build laman statik                                                                                                                                                                       |
| `firebase-tools`                                                                                | root (dev)     | Emulator Suite, deploy rules                                                                                                                                                             |
| `@firebase/rules-unit-testing`, `firebase`                                                      | firebase (dev) | Ujian Security Rules                                                                                                                                                                     |
| `jose`                                                                                          | worker         | Pengesahan JWT Cloudflare Access (RS256 + JWKS). Kod kritikal keselamatan: pustaka yang diuji luas, tanpa dependency, berasaskan Web Crypto; contoh rasmi Cloudflare juga menggunakannya |

Dibuang pada 18 Nov 2026: `firebase-tools`, `firebase`, `@firebase/rules-unit-testing`.

**Nota saiz.** Bundle Worker ≈ 851 KiB (142 KiB gzip), kebanyakannya zod dan jose. Jauh di bawah
had; jika perlu dikecilkan kemudian, `zod/mini` ialah pilihan.

---

## Sumber yang disahkan

| Perkara                                                                            | Sumber                                                                                                     |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Semantik `commit` / `Precondition` / `batchWrite` / `exportDocuments`              | Dokumen discovery rasmi: `https://firestore.googleapis.com/$discovery/rest?version=v1`                     |
| Konfigurasi static assets, `run_worker_first`, `ratelimits`, `triggers`            | `node_modules/wrangler/config-schema.json` (wrangler 4.160.0)                                              |
| Sokongan fail `_headers`                                                           | Diuji di `wrangler dev`                                                                                    |
| Keserasian `firebase-admin`                                                        | Percubaan langsung (ADR-001)                                                                               |
| Atomicity dan tingkah laku perlumbaan                                              | Ujian emulator (ADR-002)                                                                                   |
| `signInWithPassword`, `accounts:lookup`, `accounts:update`, `customAttributes`     | Dokumen discovery rasmi: `https://identitytoolkit.googleapis.com/$discovery/rest?version=v1`               |
| JWKS ID token Firebase                                                             | `https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com` (diambil, 200) |
| Polisi TTL dalam `fieldOverrides`                                                  | Validator `firebase-tools` sendiri (`FirestoreApi.validateSpec`)                                           |
| Kunci ujian Turnstile (`1x00000000000000000000AA` dsb.)                            | Kunci ujian yang didokumenkan Cloudflare; **siteverify tidak dapat dicapai dari sesi ini**                 |
| CHIP: purchases, `due_strict`, callback, `X-Signature`, `/public_key/`, cancel     | `docs.chip-in.asia` + spesifikasi OpenAPI (dibaca 18 Nov 2026)                                             |
| D1 `batch` = satu transaksi; Time Travel; `d1 export`                              | `developers.cloudflare.com/d1` (dibaca 18 Nov 2026); eksport/pulih diuji tempatan                          |
| Resend `POST /emails`, `Idempotency-Key`                                           | `resend.com/docs/api-reference` (dibaca 18 Nov 2026)                                                       |
| D1 menolak `PRAGMA integrity_check` (`SQLITE_AUTH`), membenarkan `quick_check`     | Percubaan langsung                                                                                         |
| Spesifikasi Pocket 4P di laman (sensor, lensa, 4K/240fps, gimbal, D-Log 2 17 stop) | `www.dji.com/uk/osmo-pocket-4p/specs` dan `/faq` (dibaca 29 Nov 2026; halaman `/my` dialih ke 404)         |

Fasa 2: hos `docs.chip-in.asia`, `developers.cloudflare.com` dan `resend.com` dibenarkan
dalam environment sesi, dan dokumentasi dibaca terus.

---

## Tafsiran domain yang menunggu pengesahan pemilik

Semua ini nilai dalam `settings/*` (boleh diubah tanpa deploy), ditanda `TO CONFIRM` dalam
`packages/shared/src/defaultSettings.ts`:

1. ✅ **Jadual slot serahan** — disahkan 28 Nov 2026: setiap hari 21:00–22:00, semua lokasi, ambil & pulang.
2. ✅ **Add-on** — v2.1: dicaj setiap hari; lens filter satu harga untuk CPL/VND/kedua-dua.
3. **`holdMinutes`** — 15 minit (tiada nilai dalam master prompt).
4. ✅ **Had caj lewat 24 jam** — disahkan 29 Nov 2026 (ADR-032): had = harga 1 hari set asas
   **sahaja** (RM49), add-on tidak ditambah. Dengan RM15 × 4 blok = RM60, had ini terpakai
   (24 jam lewat = RM49, bukan RM60).
5. **Buffer peak** — 24 jam terpakai apabila _tarikh pemulangan_ jatuh dalam `peakPeriods`.
   ✅ Buffer biasa disahkan **2 jam** (28 Nov 2026): pulangan 22:00 selesai sebelum tengah
   malam, jadi pelanggan seterusnya boleh ambil malam berikutnya. (12 jam akan mengunci hari
   itu juga.) Buffer peak 24 jam masih mengunci satu hari selepas pemulangan pada musim puncak.
6. **Yuran meetup** — yuran lokasi pickup + yuran lokasi pemulangan, setiap trip. ✅
   ADR-034: rumah pemilik RM0; hantar Parit Buntar RM5, Nibong Tebal RM10, Bandar Baharu RM10.
7. **Sempadan pembatalan** — `> 72 jam` refund penuh; `24–72 jam` inklusif; `< 24 jam`
   lucut RM30.

Fasa 2 menambah (had teknikal, boleh diubah atas permintaan):

8. **Ufuk tempahan** — paling jauh 365 hari ke hadapan (`MAX_BOOKING_DAYS_AHEAD`).
9. **Tahanan belum bayar** — maksimum 2 serentak setiap pelanggan; 5 cubaan / 10 minit
   setiap IP dan setiap telefon.
10. **Mesej harian** — ringkasan admin 08:00 MYT; peringatan pelanggan 18:00 MYT untuk
    pengambilan esok.
11. **Senarai semak serahan** — 6 item dalam panel admin (`adminOps.ts`).
12. **Bayaran balik** — dihantar manual oleh admin (DuitNow/CHIP), kemudian direkod.
13. **Tahap pelanggan** — `new` → `verified` selepas semakan MyKad di serahan →
    `returning` selepas tempahan selesai. Deposit sama untuk semua tahap (RM100) buat masa ini.
