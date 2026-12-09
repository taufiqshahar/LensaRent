# Panduan foto produk

Laman web direka untuk **foto sebenar kit LensaRent**. Selagi foto belum dimasukkan, laman
staging memaparkan bingkai "Foto sebenar akan datang", dan **build production ditolak**
(setiap slot dikira draf). Ini disengajakan: gambar ialah janji tentang apa yang pelanggan
terima, jadi kami tidak menggunakan gambar rekaan (AI) untuk produk.

**Status (29 Nov 2026, ADR-029):** pemilik memilih gambar rasmi pengeluar untuk slot yang
isinya sama dengan kit: `hero-pocket4p`, `detail-gimbal`, `addon-vlog-combo`, `kit-standard`
(DJI) dan `detail-hardcase`, `addon-powerbank` (LionShield). Gambar ini dilabel "Gambar: DJI" / "Gambar:
LionShield" di laman. `addon-lens-filter` ialah ilustrasi AI berdasarkan gambar LionShield,
dilabel "Gambar: ilustrasi AI" (ADR-030). `camera-nikon-z50ii` ialah gambar rasmi Nikon (hadapan,
kanta 16-50mm), dilabel "Gambar: Nikon" (ADR-033); begitu juga `detail-nikon-back` dan
`detail-nikon-lens` (kanta NIKKOR Z DX 16-50mm sahaja, dari imaging.nikon.com, diputar dan
latar dibuang dengan `cutout.py`). Gantikan dengan foto kit sendiri bila ada (lebih dipercayai,
tiada risiko hak cipta): jalankan skrip tanpa `--credit`.

## Enam foto yang diperlukan

| Nama fail (slot)        | Apa yang dirakam                                            | Bentuk         |
| ----------------------- | ----------------------------------------------------------- | -------------- |
| `hero-pocket4p.jpg`     | Kamera Pocket 4P sebenar, latar gelap, cahaya sisi lembut   | Potret 4:5     |
| `kit-standard.jpg`      | Flat lay kesemua 10 item set asas di atas permukaan neutral | Landskap 3:2   |
| `addon-vlog-combo.jpg`  | Flat lay 14 item Vlog Combo                                 | Segi empat 1:1 |
| `addon-lens-filter.jpg` | Penapis CPL, VND 2-32 dan Magnetic Filter Base, dekat       | Segi empat 1:1 |
| `detail-gimbal.jpg`     | Close-up gimbal dan skrin unit sebenar                      | Potret 4:5     |
| `detail-hardcase.jpg`   | Hard case terbuka, kamera di dalam, strap kelihatan         | Potret 4:5     |

## Tip merakam dengan telefon

- Cahaya tingkap pada waktu siang, tanpa flash. Elakkan cahaya kuning lampu bilik.
- Latar ringkas: kain gelap, kayu atau kertas besar. Tiada barang lain dalam bingkai.
- Lap kamera dan lensa dahulu; habuk jelas dalam gambar dekat.
- Rakam lebih besar daripada perlu; kami boleh memotong (crop).
- Jangan sertakan MyKad, wajah pelanggan, atau maklumat peribadi dalam mana-mana gambar.

## Cara memasukkan

Hantar foto asal (resolusi penuh) kepada pembangun, atau jalankan sendiri:

```sh
python3 apps/web/scripts/optimize-photos.py <folder-foto-asal>
```

Untuk gambar pengeluar, tambah `--credit DJI` (atau `--credit LionShield`) supaya laman melabelkannya. Skrip ini
menghasilkan WebP dalam 3 saiz di `apps/web/public/images/` dan **membuang data
EXIF/GPS** (lokasi tempat gambar diambil). Kemudian deploy seperti biasa.

## Gambar tanpa latar (cut-out)

Hero dan seruan akhir berlatar hijau gelap, jadi kamera dipaparkan **tanpa latar putih**.
`apps/web/scripts/cutout.py` hanya membuang latar putih yang bersambung dengan tepi gambar
(skrin terang dan bahagian putih produk kekal), kemudian `optimize-photos.py` menyimpan
ketelusan dalam WebP:

```sh
python3 apps/web/scripts/cutout.py <gambar-latar-putih> <folder>/hero-pocket4p.png --crop x0,y0,x1,y1
python3 apps/web/scripts/optimize-photos.py <folder> --credit DJI
```

Untuk foto sendiri: ambil kamera berdiri di atas kertas putih, cahaya rata, tiada bayang
gelap di sekeliling — kemudian jalankan arahan yang sama tanpa `--credit`.

Gambar berlatar putih yang lain diletakkan pada panel beige; CSS `mix-blend-mode: multiply`
menjadikan putihnya sewarna panel, jadi gambar DJI dan LionShield kelihatan satu set.

## Gambar lain di laman

- `images/screens/*.webp` — tangkapan skrin sebenar halaman `/tempah` dan `/tempahan` dengan
  data contoh (API dipalsukan dalam pelayar, tiada data sebenar). Ambil semula jika reka bentuk
  borang berubah.
- `og.jpg` — imej perkongsian pautan (1200×630): kamera cut-out, harga semasa, warna jenama.
  Jana semula jika harga atau jenama berubah.
- Gambar suasana malam (AI) telah dibuang dalam penukaran ke identiti hijau lumut (ADR-031).
