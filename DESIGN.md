# Desain

Ditulis di Tahap 2. Setelah disetujui, desain ini beku: komponen hanya memakai token dari `src/gaya/token.css`, dan perubahan warna, ukuran, atau tata letak dilakukan di sana menurut aturan di bawah. Bahannya diganti menjadi kaca pada 1 Januari 2027: diminta pemilik, dipilih dari tiga contoh. Gerak bukan urusan dokumen ini, kecuali bagian terakhir yang diisi di Tahap 5.

## Gagasan

Setahun latihan digambar sebagai **profil elevasi lomba**. Tinggi = km per minggu. Yang sudah dijalani terisi penuh dengan km yang benar-benar ditempuh, rencananya tetap terlihat sebagai garis tipis di atasnya, hari ini satu titik, puncaknya marathon. Ini satu-satunya elemen yang boleh mencolok. Kalau ada elemen lain yang ikut menarik perhatian, elemen itu yang dikecilkan.

Tidak ada gambar di `data-pribadi/referensi/` saat desain ini dibuat, jadi arahnya dari dokumen proyek saja.

## Dua tinta

- **Lari = biru. Otot dan teks = tinta.** Berlaku untuk angka, grafik, centang, dan tombol. "Mulai sesi gym" karena itu hitam (putih di tema gelap), sedangkan aksi utama untuk lari biru.
- Jenis sesi dibedakan dengan kata, bukan warna tambahan.
- Hijau, kuning, dan merah hanya untuk status dan selalu ditemani kata. Satu pengecualian: merah `--otot` menandai otot yang bekerja di peraga gerakan, seperti gambar anatomi, dan nama ototnya tetap ditulis di bawahnya.
- Kalender di Hari ini memakai hijaunya sendiri (`--selesai`) dan api streak memakai oranye (`--api`), diminta pemilik 2 Januari 2027. Di kotaknya tidak ada kata, jadi beda terang gelapnya dibuat besar dan keadaannya dibacakan ke pembaca layar.
- Fokus keyboard memakai garis biru di semua tempat.

Kontras dihitung dari token di warna langit yang paling tidak menguntungkan (rasio terang / gelap):

| Pasangan | Langsung di langit | Di kartu kaca |
|---|---|---|
| tinta | 12,14 / 10,52 | 15,41 / 11,56 |
| tinta redup | 5,60 / 6,16 | 7,12 / 6,77 |
| biru | 5,37 / 5,65 | 6,82 / 6,20 |
| baik | 5,17 / 6,00 | 6,57 / 6,59 |
| waspada | 4,89 / 6,19 | 6,21 / 6,80 |
| bahaya | 5,08 / 5,32 | 6,45 / 5,84 |
| garis kendali (garis isian dan kotak centang) | 3,21 / 3,45 | 4,08 / 3,79 |

Batas bawah: 4,5 untuk teks, 3 untuk garis isian dan kotak centang. Di atas kaca hitungan saja tidak cukup, karena isi yang lewat di belakangnya ikut menentukan. Jadi `uji:audit` membaca warna yang sungguh tampil sambil menggulir halaman. Tombol dikenali dari kata atau ikonnya, bukan dari tepinya. `--garis` hanya pemisah hiasan, jadi tidak boleh menjadi satu-satunya tanda sebuah kendali.

Tema mengikuti sistem lewat `light-dark()`. `data-tema="terang"` atau `"gelap"` di `<html>` menimpanya.

## Kaca

Seperti iPhone: kaca buram yang mengambang di atas langit pagi. Kaca hanya terlihat kalau ada warna di belakangnya, jadi latarnya tiga warna lembut (biru dan peach di atas, hijau embun di bawah) yang diam saat halaman digulir.

| Lapisan | Dipakai untuk | Bahan |
|---|---|---|
| Kartu | Satu per bagian halaman, panel kendali dan daftar gerakan di mode gym | `--kaca`, tanpa buram |
| Bilah | Bilah bawah, rel kiri, kapsul tanggal | `--kaca-bilah`, `--buram` |
| Lembar | Lembar, menu titik tiga, pemberitahuan versi baru | `--kaca-tebal`, `--buram-tebal` |

- **Buram sungguhan hanya untuk yang menimpa isi bergerak.** Kartu duduk di atas langit yang halus, jadi buram tidak akan terlihat dan hanya membebani HP.
- Makin tinggi lapisannya, makin tebal kacanya dan makin jauh bayangannya. Bayangan hanya untuk kaca dan tombol, tidak untuk teks atau grafik.
- Tidak ada kartu di dalam kartu, dan tidak ada kartu di dalam lembar.
- Judul halaman, aksi utama, dan isian cari tidak masuk kartu. Judul dan angka di kartu tetap sejajar, karena kartunya yang melebar keluar sebesar bantalannya (`--dalam`).
- Tombol padat tetap tinta atau biru. Yang dari kaca hanya tombol sekunder.
- Kaca menjadi padat kalau perangkatnya meminta transparansi dikurangi atau kontras lebih, atau kalau browsernya tidak bisa membuat buram.
- Semua nilainya di `token.css`. Siapa memakai yang mana ada di `kaca.css`.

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

- Jarak kelipatan 4 (`--j1` sampai `--j8`). Antarkartu `--j5`, di dalam kartu `--j3` sampai `--j5`.
- Pemisah antarbagian adalah kartu, pemisah di dalamnya jarak dan garis 1 px. Garis hanya di antara dua baris, tidak di awal atau akhir daftar.
- Yang mengambang berjarak `--sela` (12 px) dari tepi layar; lembar dan panel kendali di HP 8 px. Yang difokuskan tidak boleh berhenti di baliknya (`scroll-padding`).
- Lembar detail naik dari bawah di HP dan menjadi panel kanan selebar `--lebar-lembar` mulai 768 px. Di belakangnya lapisan redup `--tirai`.
- Tabel mengikuti lebar tempatnya: di bawah 42rem tiap baris menjadi blok berlabel, jadi tidak ada geser ke samping.
- Tombol dan isian berbentuk kapsul, kartu 28 px, lembar di HP 34 px, kotak centang 8 px.
- Titik ubah: 48rem (768) dan 70rem (1120). Di bawah 70rem navigasinya bilah bawah, di atasnya rel kiri berisi ikon saja.
- Target sentuh minimal 44 px, 56 px di mode gym. Tombol −/+ 72 px.
- Baris daftar: nama di kiri, angka rata kanan, garis tipis di antaranya.
- Paragraf paling lebar `--lebar-teks` (36rem, sekitar 80 huruf). Diturunkan dari 42rem di Tahap 6 karena barisnya terlalu panjang untuk dibaca.
- Huruf besar (teks 200%) dan layar 320 px: kolom menumpuk, tidak ada yang bergeser ke samping. Label bilah bawah membesar hanya sampai lima katanya masih berjajar (`--huruf-nav`).
- HP mendatar: mode gym menjadi dua kolom, gerakan di kiri dan kendali di kanan.

## Komponen kunci

**Profil elevasi.** Kurva monoton, jadi tidak pernah melampaui angka aslinya. Puncaknya tidak diberi tulisan atau garis, diminta pemilik 2 Januari 2027; tanggalnya muncul saat minggunya dipilih. Nomor fase berdiri di garis seperti penanda km. Di HP namanya ditulis di bawah garis, karena enam nama tidak muat berjajar; mulai 1120 px langsung di samping nomornya. Fase 5 hanya tiga minggu, jadi namanya ditulis ke kiri dari tandanya. Di atasnya ada input geser sungguhan, sehingga sentuhan, tetikus, keyboard, dan pembaca layar memakai kendali yang sama. Dengan tetikus, minggu di bawah kursor langsung tampil tanpa klik; klik menahannya, dan saat kursor pergi tampilannya kembali ke minggu yang dipilih.

**Angka utama.** Satu angka per baris, keterangan di kanan. Rangka awal menaruh tiga angka sebaris, tetapi pada 48 px "0 dari 1.429 km" tidak muat di 390 px.

**Kalender.** Dipilih pemilik 2 Januari 2027 dari dua contoh. Satu kotak per hari, angkanya selalu ada. Hijau penuh kalau semua latihan hari itu selesai, hijau muda untuk rest day yang sudah lewat dan hari yang baru sebagian, abu-abu untuk yang belum atau terlewat, tanpa kotak untuk rest day yang belum tiba. Jadi yang hijau, penuh atau muda, semuanya masuk streak. Di kirinya nama bulan, tanggal hari ini, dan streak; kalau kartunya kurang dari 24rem, pindah ke atas. Panahnya tidak bergeser walau jumlah baris tiap bulan berbeda. Di bulan lain tanggalnya diganti "Ke hari ini". Mulai 1120 px kartunya di bawah angka utama, jadi di hari tanpa gym catatan lari (atau timbangan hari Senin) naik ke sampingnya supaya tidak ada ruang kosong.

**Rel kiri.** Diminta pemilik 1 Januari 2027: seperti taskbar Windows, hanya ikon selebar 72 px (`--lebar-rel-ikon`), dan melebar jadi 208 px (`--lebar-rel`) saat kursor ke sana. Melebarnya di atas isi, jadi halaman tidak bergeser, dan isi yang tertutup terlihat buram di baliknya. Ikonnya tidak pindah tempat. Fokus keyboard juga membukanya, dan Esc menutupnya. Di layar lebar tanpa kursor (tablet) relnya tetap lebar dengan katanya, karena tidak ada yang bisa digeser ke sana. Status sinkron di rel berupa ikon awan yang bentuknya berbeda tiap keadaan. Kalau bermasalah, kalimatnya juga tampil di bawah tanggal, supaya tidak ada warna tanpa kata.

**Mode gym.** Kendali selalu di bagian bawah, dalam jangkauan jempol; penjelasan di atas. Satu tombol penuh untuk tindakan berikutnya. Hitung mundur mengambil tempat tombol −/+, jadi tidak ada lapisan baru. Di desktop daftar gerakan tampil di kiri.

**Peraga gerakan.** Badan berotot abu-abu yang melakukan gerakannya, otot utama merah, otot pembantu merah muda. Diminta pemilik 1 Januari 2027. Ada di paling atas lembar gerakan dan di lembar "Cara", tingginya tetap (`--tinggi-peraga`) supaya isi di bawahnya tidak bergeser. Di bawahnya nama otot, tombol jeda, dan tombol putar. Alatnya sengaja polos dan abu-abu supaya yang dilihat ototnya. Bayangan di lantai hanya penanda pijakan. Di mode gym ada versi kecil di sisa tinggi di bawah set (mulai 1120 px di kanan nama gerakan), tanpa tombol, dan menyentuhnya membuka "Cara". Kalau sisanya kurang dari 5,5rem tidak ditampilkan. Gerakan barbel memakai tempat itu untuk barbelnya, jadi peraganya ada di "Cara". Gerakan pengganti yang tidak ada di Kamus tidak diberi peraga, kecuali kalau memang gerakan yang sama dengan nama lain.

**Barbel.** Disetujui 1 Januari 2027 setelah desain beku, sebagai pengecualian dari "tanpa pustaka". Hanya di empat gerakan barbel, karena hanya di sana ada yang perlu dihitung: piring apa di tiap sisi. Warnanya tinta, bukan biru, dan tidak memakai bayangan jatuh. Tempatnya sisa tinggi di antara daftar set dan kendali: teks di bawahnya kalau sisanya 9rem atau lebih, di sampingnya kalau 3rem sampai 9rem, dan hanya teks kalau kurang. Supaya muat di HP yang tingginya sampai 54rem, tombol −/+ memakai tinggi 56 px dan hitung mundur 64 px. Tinggi kendali sama di semua keadaan, jadi barbelnya tidak berubah ukuran saat istirahat. Mulai 1120 px barbelnya di kanan tombol bantuan. Teksnya selalu ada, jadi gambarnya boleh gagal.

**Tanda kurang dan hubung.** Nilai kosong ditulis "–". Rentang memakai "–" tanpa spasi. Perkalian memakai "×".

## Tidak dipakai

Cincin progres, gradasi pada teks atau tombol, emoji sebagai ikon, foto stok, confetti, kalimat motivasi.

## Gerak

Semua easing, durasi, dan keyframes ada di `src/gaya/gerak.css`. Tiap gerak harus lolos dua pertanyaan dulu: seberapa sering dilihat, dan untuk apa. Kalau tujuannya tidak bisa disebut, tidak ada gerak.

| Before | After | Why |
|---|---|---|
| Tombol tidak bereaksi saat ditekan | `scale(0.97)`, 160 ms, `--laju-keluar` | Umpan balik. Kilat sentuh bawaan dimatikan, jadi tanpa ini tekanan di HP tidak terasa |
| Tautan, baris daftar, dan ikon tidak bereaksi | Meredup ke 0,55 seketika, pulih dalam 160 ms | Umpan balik. Baris selebar layar yang mengecil terlihat goyang, jadi cukup meredup |
| Centang muncul tiba-tiba | Warna kotak 160 ms, tandanya dari `scale(0.9)` dan pudar | Penanda keadaan, paling banyak beberapa kali sehari |
| Kotak hari di kalender berganti warna tiba-tiba | Warna 160 ms, angkanya diam | Penanda keadaan: menghubungkan centang yang baru ditekan dengan kalendernya |
| Garis set berganti warna tiba-tiba | Warna garis 160 ms | Penanda keadaan. Terjadi sekitar 28 kali per sesi, jadi dibuat hampir tidak terasa |
| Lembar muncul dan hilang seketika | Masuk 320 ms, keluar 220 ms, `--laju-laci`, latar ikut meredup | Kesinambungan ruang: terlihat datang dari mana dan pergi ke mana. Keluar lewat jalan yang sama, sedikit lebih cepat |
| Lembar hanya bisa ditutup dengan tombol | Di HP, kepalanya bisa ditarik turun: menempel di jari, menutup kalau dijentik atau lewat seperempat tinggi | Gestur yang biasa dicoba orang pada lembar bawah. Tombol tutup dan Esc tetap ada |
| Pindah hari di dalam lembar memasang lembar baru | Lembarnya tetap, hanya isinya berganti | Kalau tidak, lembar meluncur naik lagi di setiap hari |
| Geser gerakan gym baru bereaksi setelah jari diangkat | Isinya menempel di jari, seperlima jarak di ujung daftar; yang baru masuk 24 px dari arahnya, 200 ms | Kesinambungan ruang dan tanda bahwa daftar sudah habis |
| Garis sisa istirahat melompat tiap detik | Surut rata, `1s linear` | Gerak tetap memakai `linear`. Garisnya sampai tepat saat angkanya berganti |
| Pemberitahuan versi baru muncul tiba-tiba | Naik setengah tingginya dan pudar, 320 ms | Jarang terjadi, dan tidak boleh mengagetkan saat sedang mengisi |
| Piring berganti seketika saat beban diubah | Masuk dari ujung batang 280 ms, keluar 180 ms, selisih 55 dan 30 ms, `--laju-keluar`. Yang terluar lepas dulu. Ditekan lagi di tengah jalan, piringnya berbalik dari tempatnya | Menunjukkan piring mana yang dilepas dan dipasang, sesuai urutan di gym |
| Cara melakukan gerakan hanya berupa teks | Badannya bergerak dari pose awal ke akhir dan kembali: 1 sampai 1,9 detik sekali jalan mengikuti tempo di "Cara", berhenti sebentar di ujungnya. Tangan dan kaki melengkung di sendinya, bukan lurus | Menjelaskan. Gerakan lebih cepat dipahami dengan dilihat |
| Rel kiri berisi kata terus-menerus | Kacanya melebar 200 ms dengan `--laju-keluar`, katanya memudar masuk 160 ms. Baru mulai setelah kursor singgah 100 ms, begitu juga saat menutup. Dengan keyboard langsung terbuka tanpa gerak | Kesinambungan ruang: menunya keluar dari ikon yang ditunjuk. Jedanya mencegah menu terbuka oleh kursor yang hanya lewat |
| Peraga berjalan terus | Di lembar bisa dijeda, dan berhenti sendiri saat tergulir keluar layar. Di mode gym berhenti sendiri dalam lima detik, di pose kerjanya | Yang bergerak terus di sebelah angka yang sedang dibaca mengganggu, dan memakai baterai |
| Peraga hanya terlihat dari satu sisi | Digeser mendatar: menempel di jari. Tombolnya memutar seperempat lingkaran | Melihat punggung atau kaki yang tertutup |
| Barbel hanya terlihat dari satu sisi | Kamera mengikuti tetikus sampai 20°. Dengan sentuhan diam | Melihat piring kecil yang tertutup piring besar |

**Sengaja tidak dianimasikan**

- Garis pilihan di profil elevasi. Ia harus tepat di bawah jari atau kursor; perpindahan halus justru membuatnya tertinggal.
- Angka: hitung mundur, beban, repetisi, dan semua hasil. Angka sedang dibaca atau dipakai memutuskan.
- Mengetik, pindah halaman, menu titik tiga, dan saringan. Terlalu sering, dan isinya sudah jelas.
- Panel istirahat yang menggantikan tombol −/+. Muncul puluhan kali per sesi dan harus siap ditekan.

**Gerak dikurangi** (`prefers-reduced-motion`): lembar dan gerakan gym hanya memudar tanpa berpindah, tombol meredup tanpa mengecil, garis istirahat melangkah per detik, piring langsung terpasang dan kameranya diam, peraga gerakan menjadi dua pose diam (awal dan akhir) berdampingan, rel kiri langsung selebar menunya dan hanya katanya yang memudar. Yang mengikuti jari tetap ada, karena geraknya dari tanganmu sendiri.
