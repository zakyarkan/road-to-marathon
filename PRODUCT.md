<!-- impeccable:product-schema 1 -->

# Road to Marathon 2027

Diisi dari dokumen proyek, tanpa wawancara. Yang disimpulkan, bukan dikutip, ditandai *(disimpulkan)*.

## Platform

web

## Users

Satu orang, pemilik aplikasi ini, yang berlatih lari dan gym dalam satu rencana. Memakai HP di gym dan di luar, dan laptop di rumah. Tidak ada pengguna kedua dan tidak akan ada pendaftaran.

Tiga keadaan pakai, dari yang paling menentukan:

1. **Di gym**, berdiri, berkeringat, satu tangan, kadang tanpa sinyal. Perlu tahu beban berikutnya dan mencatat set dalam satu ketukan.
2. **Pagi hari**, beberapa detik: hari ini latihan apa, sejauh apa, sepelan apa.
3. **Di laptop**, akhir pekan: melihat minggu, berat, dan tes, lalu mengatur ulang jadwal yang berantakan.

## Product Purpose

Menggantikan satu spreadsheet rencana latihan setahun. Rencananya tidak berubah; yang berubah adalah betapa mudahnya dipakai di HP. Berhasil kalau semua isi spreadsheet ada di sini, angkanya sama persis, dan mencatat satu set gym tidak lebih lama dari istirahatnya.

## Positioning

Setahun latihan digambar sebagai profil elevasi lomba: tinggi berarti km per minggu, yang terisi penuh adalah yang benar-benar dijalani. Lari dan gym berada dalam satu rencana yang saling tahu, bukan dua aplikasi.

## Operating Context

- Rencananya ditulis sekali dan diimpor dari satu berkas di laptop. Catatan harian ditulis di HP.
- Data lari lama datang dari berkas ekspor Strava, bukan sambungan langsung.
- Dua perangkat bisa mengubah hari yang sama. Kolom berbeda digabung, kolom yang sama memakai yang terakhir.

## Capabilities and Constraints

- Jalan penuh tanpa internet setelah sekali masuk, dan bisa dipasang di HP.
- Kodenya publik, datanya tidak. Tidak ada isi rencana, catatan, atau alamat email di repo maupun hasil build.
- Kuota Firestore gratis dipakai bersama aplikasi lain, jadi normalnya di bawah 1.000 baca per hari.
- Kalori, pace, dan saran beban adalah perkiraan, dan selalu disebut begitu.
- Bukan alat medis. Aturan nyeri mengarahkan ke Panduan, dan Panduan mengarahkan ke dokter.
- Tidak dikerjakan: sambungan langsung ke Strava, berbagi, banyak pengguna, notifikasi dorong.

## Brand Commitments

- Istilah gym dan lari yang aslinya Inggris ditulis Inggris (Push day, Rest day, deload week, nama gerakan, alat). Kata sehari-hari tetap Indonesia. Diminta pemilik 2 Januari 2027.
- Bahasa Indonesia santai, "kamu", kalimat pendek. Angka memakai format Indonesia, waktu memakai Asia/Jakarta.
- Kalimat evaluasi dan isi Panduan berasal dari spreadsheet dan ditampilkan kata demi kata.
- Bentuk visualnya ditentukan `DESIGN.md`.

## Evidence on Hand

Angka kontrol dari spreadsheet, dihitung ulang setiap kali mengimpor. Semua data asli tinggal di `data-pribadi/`, yang tidak dilacak git. Tidak ada testimoni, angka pengguna, atau klaim lain, dan jangan dikarang.

## Product Principles

1. **Hari ini dulu.** Layar pertama menjawab "latihan apa sekarang" tanpa digulir.
2. **Jujur soal keadaan.** Tersinkron, menunggu, atau ditolak ditulis apa adanya. Perkiraan disebut perkiraan.
3. **Catatan tidak boleh hilang.** Ditulis ke perangkat dulu, baru ke server.
4. **Rencana asli tetap ada.** Jadwal boleh diubah dan selalu bisa dikembalikan.
5. **Tidak menyemangati.** Tidak ada lencana, confetti, atau kalimat motivasi. *(disimpulkan dari daftar "Tidak dipakai" di `DESIGN.md`)*

## Accessibility & Inclusion

WCAG 2.2 AA: kontras teks minimal 4,5:1, semua fungsi lewat keyboard dengan fokus terlihat, grafik punya ringkasan teks, `prefers-reduced-motion` dihormati, tidak ada geser horizontal mulai 320 px, dan teks 200% tetap terbaca utuh. Target sentuh 44 px, 56 px di mode gym.
