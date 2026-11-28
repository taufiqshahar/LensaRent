# Logik Tempahan & Inventori

Peraturan bisnes seperti yang dilaksanakan dalam `packages/shared` dan
`apps/worker/src/lib/availabilityLocks.ts`. Setiap nilai di bawah datang daripada
`settings`; tiada yang di-hardcode. Item bertanda ⚠️ menunggu pengesahan pemilik.

**Status:** peraturan dan kunci slot siap (Fasa 0). Aliran hold → bayar → sah tiba pada
Fasa 2.

## Wang dan masa

- Semua wang ialah **integer sen**. `sumSen` / `multiplySen` menolak float dan integer
  tidak selamat. Lajur wang dalam D1 (Fasa 2) turut menolak bukan integer melalui `CHECK`.
- Semua masa ialah instant UTC; hari kalendar ialah rentetan `yyyy-MM-dd` dalam **MYT**
  (UTC+8, tiada DST). Hari bertukar pada 16:00 UTC.

## Tempoh sewa

`rentalDays = ceil((returnAt − pickupAt) / 24 jam)`, minimum 1.

| Tempoh                  | Hari dicaj |
| ----------------------- | ---------- |
| 1 jam – 24 jam          | 1          |
| 24 jam 1 minit – 48 jam | 2          |
| 7 × 24 jam              | 7          |

Semakan tempoh (`validateRentalPeriod`):

- pemulangan mesti selepas pickup;
- pickup sekurang-kurangnya `minLeadHours` (24) dari sekarang — tepat 24 jam diterima;
- `rentalDays ≤ maxRentalDays` (7).

## Harga

Kemas kini bisnes v2.1 (`docs/BUSINESS_UPDATE_v2.1.md`): harga untuk **Pakej Standard Combo +
hard case**.

| Hari          | Harga          |
| ------------- | -------------- |
| 1             | RM49.00        |
| 2             | RM80.00        |
| 3             | RM110.00       |
| 4 dan ke atas | RM35.00 × hari |

`quote()` mengira dan memulangkan pecahan berikut. Harga daripada klien tidak pernah
dipercayai.

| Medan             | Kiraan                                                                    |
| ----------------- | ------------------------------------------------------------------------- |
| `rentalSen`       | Jadual di atas                                                            |
| `addOnsSen`       | Σ (harga add-on sehari × `rentalDays`)                                    |
| `meetupSen`       | Yuran lokasi pickup + yuran lokasi pemulangan ⚠️                          |
| `discountSen`     | 0 pada MVP; tidak boleh melebihi caj sewa; tidak pernah menyentuh deposit |
| `depositSen`      | `depositTiers[tier]` — RM100 rata untuk semua tier                        |
| `totalPayableSen` | sewa + add-on + meetup − diskaun + deposit                                |

**Add-on (v2.1) — dicaj setiap hari sewa.**

| Kod           | Nama                   | Sehari | Pilihan                                    |
| ------------- | ---------------------- | ------ | ------------------------------------------ |
| `VLOG_COMBO`  | Vlog Combo + Powerbank | RM10   | —                                          |
| `LENS_FILTER` | Lens filter            | RM5    | `CPL`, `VND` atau kedua-duanya: harga sama |

Lens filter mesti ada sekurang-kurangnya satu lens. Magnetic Filter Base disertakan
automatik dan percuma (`includedItems`). Battery handle ialah powerbank dan hanya ada dalam
Vlog Combo. Kod dokumen v2.1 `vlogCombo`/`lensFilter` = `VLOG_COMBO`/`LENS_FILTER` di sini.

**Deposit** ialah liabiliti, bukan hasil, dan sentiasa dipaparkan berasingan (tidak di
hero atau jadual harga utama, v2.1 §3).

Contoh: 2 hari + Vlog Combo + lens filter = RM80 + RM20 + RM10 = **RM110** + deposit RM100.

## Hari yang dikunci

Satu tempahan mengunci setiap hari kalendar (MYT) dari **hari pickup** hingga **hari
buffer selepas pemulangan berakhir**:

```
hari dikunci = tarikh(pickupAt) … tarikh(returnSlotEnd + buffer − 1 ms)
```

- `buffer` = 2 jam (disahkan pemilik); 24 jam jika tarikh pemulangan jatuh dalam `peakPeriods` ⚠️.
- Unit bebas tepat pada saat buffer tamat, jadi buffer yang berakhir tepat tengah malam
  **tidak** mengunci hari berikutnya; satu minit selepas itu mengunci.

| Pickup       | Slot pulang tamat | Buffer tamat | Hari dikunci            |
| ------------ | ----------------- | ------------ | ----------------------- |
| Sabtu 09:00  | Ahad 10:00        | Ahad 22:00   | Sabtu, Ahad             |
| Jumaat 20:00 | Sabtu 22:00       | Ahad 10:00   | Jumaat, Sabtu, **Ahad** |
| Sabtu 09:00  | Ahad 12:00        | Isnin 00:00  | Sabtu, Ahad             |
| Sabtu 09:00  | Ahad 12:01        | Isnin 00:01  | Sabtu, Ahad, **Isnin**  |

### Nota bisnes: penggunaan unit

Kunci peringkat hari adalah ringkas dan selamat, tetapi kasar: satu unit melayan paling
banyak satu tempahan pada mana-mana hari kalendar. Dengan slot 21:00–22:00 dan buffer 2
jam (disahkan 28 Nov 2026), sewaan 1 hari mengunci 2 hari kalendar dan pelanggan
seterusnya boleh mengambil malam selepas pemulangan.

Pilihan untuk dinilai dengan data sebenar (Fasa 3), tanpa mengubah kod — semuanya
`settings`:

- slot pemulangan pagi/tengah hari supaya buffer tamat pada hari yang sama;
- memendekkan `buffer.normalHours`;
- harga yang menggalakkan sewaan lebih panjang.

## Anti double-booking

Lihat [DECISIONS.md, ADR-002 dan ADR-017](DECISIONS.md) untuk sebab dan bukti.

- Satu baris per unit per hari dalam jadual `availability_locks`, dengan **PRIMARY KEY
  `(unit_id, date)`**. **Baris wujud = hari itu dikunci**; pangkalan data sendiri menolak
  tuntutan kedua.
- `acquireDayLocks` memasukkan semua hari dalam **satu batch D1 (satu transaksi)**, bersama
  statement pemanggil (baris `bookings`, `booking_events`). Mana-mana hari sudah diambil →
  seluruh batch di-rollback, tiada apa-apa ditulis, dan hari yang bertembung dipulangkan.
- `releaseDayLocks` memadam kunci milik pemilik yang diberi sahaja, dalam batch yang sama
  dengan statement pemanggil (contoh: status → `cancelled`).

| Jenis kunci (`kind`) | Pemilik     | Bila                                            |
| -------------------- | ----------- | ----------------------------------------------- |
| `hold`               | `bookingId` | Tempahan `pending_payment`; ada `holdExpiresAt` |
| `booking`            | `bookingId` | Tempahan disahkan                               |
| `maintenance`        | `blockId`   | Blok penyelenggaraan / blackout oleh admin      |

Blok penyelenggaraan menggunakan mekanisme yang sama, jadi ia tidak boleh menindih hari
yang sudah ditempah, dan sebaliknya.

**Jaminan yang diuji** (D1 tempatan dalam workerd, setiap CI):

- 20 permintaan serentak untuk hari bertindih × 50 pusingan → tepat 1 berjaya setiap
  pusingan; tiada kunci atau booking yatim.
- Kunci dilepaskan → tepat 1 daripada 10 yang menunggu mendapatnya.
- Pemilik lain tidak boleh melepaskan kunci orang.
- Skema menolak kunci tanpa pemilik, dengan dua pemilik, atau hold tanpa masa tamat.

## State machine

Jadual penuh dalam `packages/shared/src/stateMachine.ts` (sama dengan master prompt §7).

```
pending_payment ─► confirmed ─► ready_for_pickup ─► active_rental ─► return_inspection ─► completed
      │                │               │                  │                 │
      ├─► cancelled    └───────┬───────┘                  ▼                 ▼
      │                        ▼                       overdue ────────► disputed ─► completed
      └──────────────► refund_pending ─► refunded
```

- `canTransition(from, to, actor)` ialah satu-satunya definisi; UI dan Worker
  menggunakannya. Diuji untuk kesemua 363 gabungan status × status × actor.
- Actor: `system` (cron), `admin`, `webhook`.
- Terminal: `completed`, `refunded`, `cancelled`.
- `→ completed` memerlukan baki deposit tepat 0 (`depositBalanceSen`).

Kesan peralihan terhadap kunci (dilaksana Fasa 2):

| Peralihan                                                      | Kunci                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| `pending_payment → confirmed`                                  | `hold` → `booking`, kosongkan `holdExpiresAt`                    |
| `→ cancelled` / `refund_pending` (sebelum pickup) / `refunded` | Dilepaskan (dipadam)                                             |
| `→ completed` awal                                             | Hari yang tidak lagi diperlukan dilepaskan                       |
| `→ overdue`                                                    | Kekal; tempahan seterusnya yang terjejas dilaporkan kepada admin |

## Deposit dan ledger

Entri ledger bertanda dan **append-only**; pembetulan ialah entri reversal baharu.

```
baki deposit = Σ amountSen bagi DEPOSIT_IN, DEPOSIT_REFUND, DEPOSIT_DEDUCTION
```

Contoh lewat pulang RM15 ditolak daripada deposit:

| Entri               | Amaun                     |
| ------------------- | ------------------------- |
| `DEPOSIT_IN`        | +10000                    |
| `LATE_FEE`          | +1500                     |
| `DEPOSIT_DEDUCTION` | −1500                     |
| `DEPOSIT_REFUND`    | −8500                     |
| **Baki deposit**    | **0** → boleh `completed` |

## Lewat pulang

- Tiada caj dalam grace 30 minit selepas `returnSlotEnd`. Selepas itu status → `overdue`.
- Kelewatan dikira dari `returnSlotEnd` ⚠️. RM15 bagi setiap blok 6 jam yang dimulakan,
  dihadkan kepada **kadar sewa sehari tempahan itu** bagi setiap 24 jam: harga 1 hari +
  add-on sehari yang dipilih (`dailyChargeSen`, disnapshot semasa tempahan). Contoh: set
  asas sahaja = RM49. **PERLU SAHKAN DENGAN TAUFIQ** (v2.1 §4).
- `lateFeeSen` hanya **cadangan**; admin mesti meluluskan sebelum ia menjadi entri
  `LATE_FEE`.

| Lewat                 | Caj  |
| --------------------- | ---- |
| ≤ 30 minit            | RM0  |
| 31 minit – 6 jam      | RM15 |
| 6 jam 1 saat – 12 jam | RM30 |
| 24 jam                | RM60 |
| 24 jam 1 minit        | RM75 |

## Pembatalan

`cancellationOutcome` mengira hasilnya; refund dihantar manual oleh admin dan direkod.

| Bila                                    | Hasil                                                      |
| --------------------------------------- | ---------------------------------------------------------- |
| Lebih 72 jam sebelum pickup             | Refund penuh tolak yuran gateway sebenar                   |
| 24 – 72 jam (kedua-dua hujung inklusif) | Satu kali tukar tarikh percuma, **atau** refund tolak RM30 |
| Kurang 24 jam, atau tidak hadir         | RM30 dilucutkan; baki termasuk deposit dipulangkan         |
| Dibatal oleh perniagaan                 | Refund 100%, tiada potongan                                |

Refund tidak pernah negatif: yuran dan potongan dihadkan kepada jumlah yang dibayar.
