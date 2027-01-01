# Desain

Ditulis di Tahap 2. Setelah disetujui, desain ini beku: komponen hanya memakai token dari `src/gaya/token.css`, dan perubahan warna, ukuran, atau tata letak dilakukan di sana menurut aturan di bawah. Gerak bukan urusan dokumen ini, kecuali bagian terakhir yang diisi di Tahap 5.

## Gagasan

Setahun latihan digambar sebagai **profil elevasi lomba**. Tinggi = km per minggu. Yang sudah dijalani terisi penuh dengan km yang benar-benar ditempuh, rencananya tetap terlihat sebagai garis tipis di atasnya, hari ini satu titik, puncaknya marathon. Ini satu-satunya elemen yang boleh mencolok. Kalau ada elemen lain yang ikut menarik perhatian, elemen itu yang dikecilkan.

Tidak ada gambar di `data-pribadi/referensi/` saat desain ini dibuat, jadi arahnya dari dokumen proyek saja.

## Dua tinta

- **Lari = biru. Otot dan teks = tinta.** Berlaku untuk angka, grafik, centang, dan tombol. "Mulai sesi gym" karena itu hitam (putih di tema gelap), sedangkan aksi utama untuk lari biru.
- Jenis sesi dibedakan dengan kata, bukan warna tambahan.
- Hijau, kuning, dan merah hanya untuk status dan selalu ditemani kata.
- Fokus keyboard memakai garis biru di semua tempat.

Kontras dihitung dari token (rasio terang / gelap):

| Pasangan | Terang | Gelap |
|---|---|---|
| tinta di latar | 16,47 | 16,42 |
| tinta redup di latar | 5,84 | 7,40 |
| biru di latar | 6,36 | 8,82 |
| baik di latar | 6,02 | 9,36 |
| waspada di latar | 5,51 | 9,67 |
| bahaya di latar | 6,08 | 8,30 |
| garis kendali di latar (batas tombol dan isian) | 3,40 | 4,33 |

Batas bawah: 5,5 untuk teks, 3 untuk batas kendali. `--garis` hanya pemisah hiasan, jadi tidak boleh menjadi satu-satunya tanda sebuah kendali.

Tema mengikuti sistem lewat `light-dark()`. `data-tema="terang"` atau `"gelap"` di `<html>` menimpanya.

## Huruf

Satu keluarga: **Archivo** 400, 500, 600 (OFL, di-host sendiri, disubset, ±16 KB per berkas). Dipilih setelah berkasnya dicek: punya `tnum` dan glif `≤ ≥ → × – ±` yang dipakai rencana latihan. Angka tabular aktif di seluruh aplikasi.

| Token | HP | 1440 | Dipakai untuk |
|---|---|---|---|
| `--huruf-kecil` | 13 | 13 | label navigasi dan fase. Ini batas terkecil |
| `--huruf-sedang` | 14 | 14 | keterangan |
| `--huruf-isi` | 16 | 16 | isi |
| `--huruf-sub` | 20 | 20 | judul bagian |
| `--huruf-nilai` | 28 | 28 | target lari, isian |
| `--huruf-gerakan` | 34 | 52 | nama gerakan di mode gym, judul halaman |
| `--huruf-judul` | 40 | 72 | sesi hari ini |
| `--huruf-angka` | 48 | 56 | angka utama |
| `--huruf-angka-gym` | 64 | 64 | beban dan repetisi |
| `--huruf-jeda` | 96 | 96 | hitung mundur istirahat |

Tebal 600 untuk angka dan judul, 500 untuk nama dan tombol sekunder, 400 untuk sisanya. Tanpa huruf kapital semua.

## Tata letak

- Jarak kelipatan 4 (`--j1` sampai `--j8`). Antarbagian `--j7`, di dalam bagian `--j3` sampai `--j5`.
- Pemisah adalah jarak dan garis 1 px. Tidak ada kartu. Permukaan (`--permukaan`) hanya untuk satu lapis: pilihan aktif, sheet, dan menu.
- Lembar detail naik dari bawah di HP dan menjadi panel kanan selebar `--lebar-lembar` mulai 768 px. Di belakangnya lapisan redup `--tirai`.
- Tabel mengikuti lebar tempatnya: di bawah 42rem tiap baris menjadi blok berlabel, jadi tidak ada geser ke samping.
- Radius 12 px untuk semua tombol dan permukaan, 8 px untuk kotak centang. Tanpa bayangan.
- Titik ubah: 48rem (768) dan 70rem (1120). Di bawah 70rem navigasinya bilah bawah, di atasnya rel kiri.
- Target sentuh minimal 44 px, 56 px di mode gym. Tombol −/+ 72 px.
- Baris daftar: nama di kiri, angka rata kanan, garis tipis di antaranya.

## Komponen kunci

**Profil elevasi.** Kurva monoton, jadi tidak pernah melampaui angka aslinya. Nomor fase berdiri di garis seperti penanda km. Di HP namanya ditulis di bawah garis, karena enam nama tidak muat berjajar; mulai 1120 px langsung di samping nomornya. Fase 5 hanya tiga minggu, jadi namanya ditulis ke kiri dari tandanya. Di atasnya ada input geser sungguhan, sehingga sentuhan, tetikus, keyboard, dan pembaca layar memakai kendali yang sama.

**Angka utama.** Satu angka per baris, keterangan di kanan. Rangka awal menaruh tiga angka sebaris, tetapi pada 48 px "0 dari 1.429 km" tidak muat di 390 px.

**Mode gym.** Kendali selalu di bagian bawah, dalam jangkauan jempol; penjelasan di atas. Satu tombol penuh untuk tindakan berikutnya. Hitung mundur mengambil tempat tombol −/+, jadi tidak ada lapisan baru. Di desktop daftar gerakan tampil di kiri.

**Tanda kurang dan hubung.** Nilai kosong ditulis "–". Rentang memakai "–" tanpa spasi. Perkalian memakai "×".

## Tidak dipakai

Cincin progres, kaca buram, bayangan, gradasi, emoji sebagai ikon, foto stok, confetti, kalimat motivasi.

## Gerak

Diisi di Tahap 5.
