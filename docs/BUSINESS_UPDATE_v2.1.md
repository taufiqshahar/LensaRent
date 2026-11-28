# LensaRent — Kemas Kini Peraturan Bisnes v2.1

> Tarikh: 28 Nov 2026 · Pemilik: Taufiq
> Dokumen ini **menggantikan** nilai yang bercanggah dalam `CLAUDE_CODE_MASTER_PROMPT.md` v2.0 (terutamanya Seksyen 1, 5, 9 dan 15).
> Jika ada konflik, **dokumen ini menang**. Bahagian master prompt yang tidak disebut di sini kekal sah.
> Semua nilai bisnes disimpan dalam `settings/*` (Firestore), bukan di-hardcode. Nilai di bawah ialah **nilai awal / seed**.

---

## 1. Pakej asas & harga sewa (`settings/pricing`)

Harga asas kini untuk **Standard Combo + hard case** (bukan Vlog Combo).

| Tempoh         | Harga (sen) | Harga     |
| -------------- | ----------- | --------- |
| 1 hari         | 4900        | RM49      |
| 2 hari         | 8000        | RM80      |
| 3 hari         | 11000       | RM110     |
| 4 hari ke atas | 3500 × hari | RM35/hari |

- `rentalDays` = `ceil((returnAt − pickupAt) / 24j)`, minimum 1 (tiada perubahan).
- Tiada pakej hujung minggu (tiada perubahan).

**Set asas (10 keping):** Osmo Pocket 4P, Osmo Pocket 4 Handle (1/4"), Fill Light, DJI Wrist Strap, kabel USB-C to USB-C PD, Portable Carrying Pouch, LionShield Hard Case (+ Crossbody Strap 70cm, Wrist Strap 18cm, Retractable Lanyard Hook yang datang bersama hard case).

---

## 2. Add-on (`settings/addOns`) — dicaj **setiap hari sewa**

Model lama (lens filter RM5 **sekali** bagi setiap lens) **dibuang**.

| Kunci        | Label (BM)             | Harga         | Cara kira                                                                           | Isi                                                                                                                                                                                                       |
| ------------ | ---------------------- | ------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vlogCombo`  | Vlog Combo + Powerbank | 1000 sen/hari | `1000 × rentalDays`                                                                 | Osmo FrameTap + holder strap, DJI Mic Mini 2 Transmitter + aksesori mic, mini tripod, wrist strap tambahan, kabel FrameTap & mic, carrying bag, LionShield 5000mAh Battery Handle (powerbank). 14 keping. |
| `lensFilter` | Lens filter            | 500 sen/hari  | `500 × rentalDays` — **harga sama** sama ada pilih CPL, VND 2-32, atau kedua-duanya | Pelanggan pilih `CPL`, `VND`, atau kedua-duanya. Magnetic Filter Base disertakan automatik (bukan item boleh pilih, tiada caj).                                                                           |

Peraturan:

- Battery handle **ialah** powerbank. Satu item sahaja, dan hanya ada dalam add-on `vlogCombo`. **Tiada** add-on powerbank berasingan.
- `lensFilter` mesti simpan pilihan lens (`lenses: ['CPL'] | ['VND'] | ['CPL','VND']`), minimum 1 lens jika add-on ini dipilih.
- Ledger: setiap add-on ditulis sebagai `ADD_ON` dengan `meta.addOnKey` dan `meta.days`.

Contoh: 2 hari + Vlog Combo + Lens = 8000 + 2000 + 1000 = **11000 sen (RM110)** + deposit.

---

## 3. Deposit — tiada perubahan

Flat **RM100 (10000 sen)**. Dipaparkan **berasingan** daripada harga sewa. **Jangan** sebut deposit dalam bahan promosi landing page bahagian hero/harga utama; tunjuk hanya di kalkulator/quote dan checkout.

---

## 4. Lewat pulang — perlu disahkan

Kontrak: RM15 bagi setiap 6 jam (atau sebahagian), **dihadkan kepada kadar sewa sehari** bagi setiap 24 jam.

- Andaian sementara: had = `pricing['1'] + Σ addOn per hari yang dipilih` (contoh asas sahaja = 4900).
- Tandakan sebagai **"PERLU SAHKAN DENGAN TAUFIQ"** dalam `docs/DECISIONS.md`.

---

## 5. Slot serahan — maklumat operasi semasa

- Serahan & pemulangan **waktu malam sahaja** (contoh sebenar: ambil 9:00 malam, pulang 9:00 malam).
- Jadual slot tepat masih disahkan dengan Taufiq. Simpan dalam `settings/handoverSlots`, jangan hardcode.

---

## 6. Hubungan & jenama (`settings/business`)

| Item          | Nilai                                       |
| ------------- | ------------------------------------------- |
| Jenama        | LensaRent                                   |
| WhatsApp      | **011-1302 4833**                           |
| Link WhatsApp | `https://wa.me/601113024833`                |
| Kawasan       | Parit Buntar · Bandar Baharu · Nibong Tebal |
| Warna         | Orange `#FF6B2C`, WhatsApp green `#25D366`  |

Nombor lama **017-491 3169** dan **011-1449 4833** — **cari dan buang semua** dari kod, seed, template mesej, landing page dan dokumen.

---

## 7. Privasi & retention — perubahan

- Kontrak kini menyatakan: **gambar MyKad dan gambar Penyewa dimusnahkan sejurus deposit dipulangkan tanpa pertikaian**; jika ada pertikaian, disimpan sehingga selesai.
- Oleh itu, foto serahan/pemulangan dalam sistem: tukar retention daripada 30 hari kepada **sejurus baki deposit = 0 tanpa pertikaian** (laksana: Cron harian padam foto bagi tempahan `completed` tanpa `disputed`, ≥ 24 jam selepas baki = 0). Simpan tempoh dalam `settings/retention`.
- Sistem tetap **tidak** menyimpan salinan MyKad (hanya `idLast4`). Tiada perubahan.
- Cap ibu jari **dibuang** dari kontrak. Jangan bina medan/aliran berkaitan cap jari.

---

## 8. Nilai ganti (Jadual 1 kontrak) — untuk rujukan admin sahaja

Gunakan dalam `settings/replacementValues` untuk dropdown potongan deposit / caj kerosakan (admin boleh ubah).

| Item                                            | Nilai (RM)      | Kumpulan   |
| ----------------------------------------------- | --------------- | ---------- |
| Osmo Pocket 4P (kamera)                         | 2000 (anggaran) | asas       |
| Aksesori asas (handle, fill light, wrist strap) | 120 (anggaran)  | asas       |
| Kabel USB-C to USB-C PD                         | 10 (anggaran)   | asas       |
| Portable Carrying Pouch                         | 20 (anggaran)   | asas       |
| LionShield Hard Case (termasuk 3 strap/hook)    | 91              | asas       |
| Osmo FrameTap                                   | 300 (anggaran)  | vlogCombo  |
| LionShield Magnetic Viewfinder Wrist Strap      | 25              | vlogCombo  |
| DJI Mic Mini 2 Transmitter                      | 139             | vlogCombo  |
| Aksesori mic (5 keping)                         | 30 (anggaran)   | vlogCombo  |
| Mini tripod & wrist strap tambahan              | 30 (anggaran)   | vlogCombo  |
| Kabel cas FrameTap & Mic Mini 2                 | 20 (anggaran)   | vlogCombo  |
| Carrying Bag                                    | 20 (anggaran)   | vlogCombo  |
| LionShield 5000mAh Battery Handle (powerbank)   | 95.90           | vlogCombo  |
| LionShield VND 2-32 Filter                      | 66.90           | lensFilter |
| LionShield CPL Filter                           | 47.90           | lensFilter |
| LionShield Magnetic Filter Base                 | 21.90           | lensFilter |

Haus dan lusuh biasa **boleh dicaj** (klausa pengecualian telah dibuang dari kontrak).

---

## 9. Landing page — kandungan wajib

- Hero: "Sewa DJI Osmo Pocket 4P" + harga **mula RM49/hari**, dilabel jelas **"Pakej Standard Combo + hard case"** supaya pelanggan tidak sangka harga itu untuk Vlog Combo.
- Jadual harga (Seksyen 1) + kad add-on (Seksyen 2) yang jelas menyatakan **"setiap hari"**.
- Jika gambar produk menunjukkan item add-on, tambah nota **"\*Gambar termasuk item add-on"**.
- Kalkulator: tempoh + add-on → jumlah sewa, deposit RM100 dipaparkan berasingan.
- CTA WhatsApp → `https://wa.me/601113024833` dengan mesej pra-isi.

---

## 10. Acceptance criteria tambahan

- [ ] Unit test pricing: 1/2/3/4/5/7 hari × kombinasi add-on (tiada, vlogCombo, lensFilter CPL, lensFilter CPL+VND, kedua-dua add-on). Contoh wajib lulus: 2 hari + vlogCombo + lensFilter = 11000.
- [ ] `lensFilter` dengan CPL+VND = harga sama dengan satu lens.
- [ ] Tiada rujukan kepada harga lama (6900/12000/17000/5000) atau nombor lama dalam repo (`grep` dalam CI atau ujian).
- [ ] Seed `settings/*` dikemas kini; migrasi/skrip seed boleh dijalankan semula (idempotent).
- [ ] Tempahan lama (jika ada data ujian) tidak dikira semula — harga disnapshot pada masa tempahan.
