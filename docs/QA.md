# Pemeriksaan

Tahap 6, dengan Impeccable, 1 Januari 2027. Desain sudah beku: temuan soal warna, ukuran, dan tata letak diperbaiki menurut `DESIGN.md`, soal gerak menurut `gerak.css`.

**Batas tinjauan ini.** Impeccable menyarankan dua peninjau terpisah. Di sini satu jalan, oleh pembuat yang sama, jadi skornya penilaian sendiri. Yang bisa diukur diserahkan ke mesin (`uji:audit`, `uji:alur`, `uji:sinkron`, `detect`), dan angkanya ada di bawah.

## Hasil

| | Sebelum | Sesudah |
|---|---|---|
| Temuan P0 | 0 | 0 |
| Temuan P1 | 4 | 0 |
| `uji:audit`, 124 pemeriksaan | 90 temuan | 0 temuan |
| `detect src/` | bersih | bersih |
| `detect`, 19 layar × 2 ukuran | 25 temuan | 2 saran |
| Kontras teks terendah | 5,51:1 | 5,51:1 |
| Buka lembar hari, prosesor 4× lebih lambat | 580 ms | 81 ms |
| Skor audit teknis | 15/20 | 18/20 |

| Skor audit | Sebelum | Sesudah | Yang menahan nilai penuh |
|---|---|---|---|
| Aksesibilitas | 2 | 3 | Belum dicoba dengan pembaca layar sungguhan |
| Performa | 3 | 4 | |
| Tema | 4 | 4 | |
| Responsif | 2 | 3 | Belum dicoba di HP fisik |
| Keutuhan kode | 4 | 4 | |

Sepuluh heuristik Nielsen, 0 sampai 4: keadaan sistem 4, bahasa pengguna 3, kendali 4, konsistensi 4, mencegah salah 3, mengenali 3, efisiensi 3, kesederhanaan 4, pulih dari galat 3, bantuan 3. Jumlah 34 dari 40. Bahasa pengguna tertahan di 3 karena beberapa teks asli masih menyebut nama tab spreadsheet.

## Temuan dan perbaikannya

| | Temuan | Perbaikan |
|---|---|---|
| P1 | Teks 200% meluap di delapan layar; di mode gym kendalinya keluar layar (WCAG 1.4.4) | Di bawah 15rem isi, kolom menumpuk. Label bilah bawah ikut membesar sampai batas muatnya |
| P1 | Geser horizontal dan teks terpotong di 320 px (WCAG 1.4.10) | Subnavigasi membungkus, kolom tabel menghitung sendiri jumlahnya |
| P1 | HP mendatar menyisakan 32 px untuk isi mode gym | Dua kolom: gerakan di kiri, kendali di kanan |
| P1 | Satu layar yang gagal digambar atau dimuat mengosongkan seluruh aplikasi | `Penjaga`: layar itu saja yang diganti pesan, navigasinya tetap jalan |
| P2 | Ingatan browser penuh atau mati menghentikan aplikasi | Semua tulisan kecil lewat `data/ingatan.ts`, yang tidak pernah melempar galat |
| P2 | Tombol masuk yang ditekan sebelum Firebase termuat hanya memulai, tidak masuk | Ketukannya ditunggu lalu diteruskan |
| P2 | Membuka lembar menggambar ulang 365 baris | `memo` untuk daftar dan barisnya |
| P2 | Kata panjang tanpa spasi melebarkan lembar dan daftar | Kolom boleh menyusut, kata boleh dipotong |
| P2 | Baris teks sampai 149 huruf di desktop | `--lebar-teks` 42 → 36rem dan berlaku untuk semua paragraf; kini paling panjang 82 |
| P2 | Fokus hilang dari pandangan saat berada di tombol kalender isian tanggal | Seluruh isian ditandai |
| P3 | `aria-controls` merujuk menu yang belum ada | Hanya dipasang saat menu terbuka |
| P3 | Kata yatim di akhir paragraf | `text-wrap: pretty` |
| P3 | Pesan sinkron yang panjang memecah "hari lagi" jadi tiga baris | Sisa hari tidak ikut menyusut |
| P3 | "Coba lagi sebentar lagi" | "Tunggu sebentar, lalu coba lagi" |

## Yang sengaja dibiarkan

- **`straggler` di Riwayat Strava, 390 px.** Kata "dihitung." sendirian di baris kedua. Isinya keterangan grafik yang panjangnya berubah menurut data.
- **`unbalanced-heading` di Race, 390 px.** Nama event dari data. `text-wrap: balance` sudah dipasang untuk judul; yang ini nama di dalam baris daftar.

## Keputusan saat saran bertentangan

- Evaluasi gym tetap berbunyi "Isi beban di Log Gym" walau layar bernama itu tidak ada. Dokumen menetapkan kalimatnya persis begitu. Dokumen menang atas `clarify`.
- "Cara pakai" di Panduan dan pengantar Progres, Lari menyebut nama tab dan sel kuning. Semua teks spreadsheet harus tampil apa adanya. Dokumen menang atas `clarify`.
- Label bilah bawah menjadi rapat dan "Hari ini" turun dua baris saat teks 200%. Membatasinya lebih kecil akan lebih rapi, tetapi aksesibilitas menang atas `DESIGN.md`. Di 390 px mencapai 200% penuh, di 360 px berhenti di 188% karena lima kata itu tidak muat lagi.
- Lebar teks turun dari 42 ke 36rem setelah desain beku. Aksesibilitas menang atas `DESIGN.md`; angkanya diubah di `token.css`.
- Barbel 3D memakai Three.js, padahal dokumen menetapkan tanpa pustaka grafik. Diminta dan dipilih sendiri oleh pemilik proyek. Batasnya: satu berkas (`barbel3d.ts`), 135 KB gzip yang dimuat belakangan, dan tidak dimuat di layar yang terlalu pendek.
- Peraga gerakan juga memakai Three.js, diminta pemilik proyek dengan gambar contoh. Gambar contohnya berhak cipta, jadi tidak disalin: tubuhnya dibuat sendiri dari bentuk matematika. Beratnya 13 KB kode dan 108 KB tubuh (gzip), ditambah Three.js 130 KB yang dipakai bersama barbel. Semuanya dimuat belakangan dan ikut disimpan untuk offline.
- Peraga bergerak sendiri lebih dari lima detik di lembar, jadi punya tombol jeda (WCAG 2.2.2). Putar juga punya tombol, karena menggeser saja tidak terjangkau keyboard.
- Tombol −/+ di semua gerakan kini 56 px di HP yang tingginya sampai 54rem, sebelumnya hanya di gerakan barbel. Kalau tetap 72, peraganya tidak kebagian tempat. Batas 56 px di mode gym masih terpenuhi.
- Rel kiri hanya ikon sampai kursor ke sana, diminta pemilik. Kata yang tersembunyi tetap terbaca pembaca layar. Menunya bisa ditutup dengan Esc tanpa memindahkan kursor (WCAG 1.4.13), dan status sinkron yang bermasalah ditulis juga di kepala halaman.
- Hitung mundur di gerakan barbel turun dari 96 ke 64 px di HP yang tingginya sampai 54rem, lalu berlaku juga untuk gerakan lain yang punya peraga. Kalau tetap 96, gambarnya menyusut setiap kali istirahat.

- Bahannya diganti menjadi kaca, padahal `DESIGN.md` semula melarang kaca buram, bayangan, dan gradasi. Diminta pemilik dan dipilih dari tiga contoh. Aturan lamanya diganti, bukan dikecualikan.
- Tinta redup, biru, dan tiga warna status digelapkan sedikit, karena di atas biru langit rasionya turun sampai sekitar 4,1. Yang terendah di layar sekarang 4,82:1, turun dari 5,51:1, dan masih di atas batas 4,5.
- Istilah gym dan lari yang aslinya Inggris tidak lagi tampil seperti di spreadsheet, tetapi dalam bahasa Inggris. Diminta pemilik 2 Januari 2027. Yang tersimpan di Firestore tetap teks aslinya.
- Di HP yang mendatar kapsul tanggal tidak ikut turun, supaya isi kebagian tempat.

## Setelah menjadi kaca

| Diperiksa | Hasil |
|---|---|
| Kontras dari gambar layar, 21 layar × HP dan laptop × terang dan gelap | 14.633 tulisan, terendah 4,82:1 |
| Gulir di layar HP, prosesor 6× lebih lambat, kartu grafis laptop | ±7 ms per gambar, sama dengan atau tanpa buram |
| Yang difokuskan dengan Tab | Tidak tertutup bilah. Isian catatan semula separuh tertutup, sudah diperbaiki |
| Teks 200% | Label bilah bawah keluar dari kapsul dan kabut kepala lembar menutupi isi, sudah diperbaiki |
| Transparansi dikurangi dan kontras tinggi | Kacanya menjadi padat |

## Yang dijalankan

| Perintah | Isi |
|---|---|
| `npm run periksa` | Tipe, tes, `cek:batas`, build, `cek:privasi`. Juga di CI |
| `npm run uji:alur` | 31 alur di browser, termasuk jari, keyboard, teks ekstrem, dan layar yang gagal dimuat |
| `npm run uji:sinkron` | 9 skenario dua perangkat, offline, ditolak, dan versi baru, dengan server Firestore tiruan |
| `npm run uji:audit` | Kontras dari gambar layar, nama kendali, ARIA, fokus, 320 px, teks 200%, mendatar, kecepatan. Sebagian layar saja: `npm run uji:audit -- hari-ini,sesi` |
| `npm run uji:tayang` | Situs yang sudah naik: terbuka, bisa dipasang, offline, pintu Google, isinya sama dengan build lokal |
| `node skrip/layar.mjs` | 79 layar: terang dan gelap, 360 sampai 1440 px |

`uji:alur`, `uji:audit`, dan `layar.mjs` butuh data asli, jadi hanya jalan di laptop, tidak di CI.

## Belum diuji

- Login Google sampai selesai dan aturan Firestore yang sungguhan. Yang terbukti: jendela Google terbuka untuk domain ini. Sisanya diuji dengan server tiruan.
- HP fisik: kelancaran kaca buram, barbel, dan peraga gerakan, memasang aplikasi, layar tetap menyala, getar, dan papan ketik angka.
- Pembaca layar sungguhan (TalkBack, NVDA). Yang diperiksa struktur dan namanya.
- Ketepatan pose peraga menurut pelatih. Posenya disusun dari teks "Cara melakukan" dan diperiksa dengan dilihat.
- Safari dan Firefox. Semua uji memakai Edge.
