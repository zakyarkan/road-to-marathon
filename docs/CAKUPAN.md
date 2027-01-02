# Cakupan

Setiap blok di spreadsheet dan tempatnya di aplikasi. Nama blok saja, tanpa isinya. Kolom isian ditandai ✎. `npm run uji:alur cakupan` menelusuri semua layar, 365 lembar hari, dan 46 lembar kamus, lalu gagal kalau ada satu teks di seed yang tidak muncul. Istilah yang aslinya Inggris dibandingkan setelah lewat `src/inti/istilah.ts`, dan nama lamanya tidak boleh tampil lagi.

| Tab | Blok | Tempat di aplikasi |
|---|---|---|
| **Plan Harian** | Tanggal, jenis, sesi, km target, detail | Hari ini; Rencana, harian dan lembar hari |
| | Centang Lari dan Gym ✎ | Hari ini; lembar hari |
| | Gerakan dan alat | Hari ini; lembar hari; mode gym |
| | Target pace, target HR | Hari ini; lembar hari |
| | Km, durasi, HR, RPE, nyeri, catatan ✎ | Hari ini; lembar hari |
| | Pace aktual, evaluasi | Hari ini; lembar hari |
| | Info (libur, pengingat) | Hari ini; Rencana, harian dan lembar hari |
| | Minggu, fase | Rencana, kepala minggu dan saringan; profil setahun |
| **Log Gym** | Gerakan, sesi, target, alat, saran beban | Mode gym; Hari ini; lembar hari |
| | Beban, repetisi per set, catatan ✎ | Mode gym |
| | Hasil | Mode gym; Hari ini; riwayat gerakan |
| | Riwayat per sesi | Gym, Riwayat |
| | Riwayat per gerakan, grafik beban, saran berikutnya | Gym, Kamus dan lembar gerakannya |
| **Program Gym** | Pengantar, pembagian minggu, aturan naik beban | Gym, Program |
| | Enam tahap dan tabelnya | Gym, Program |
| | Rabu versi gym | Gym, Program; pilihan Rabu di Hari ini dan lembar hari |
| | Alat di rumah | Gym, Program |
| **Kamus Gerakan** | 46 gerakan, semua kolom | Gym, Kamus; "Cara" dan "Alat dipakai orang" di mode gym |
| **Makan dan Berat** | Tinggi, umur, faktor aktivitas ✎ | Pengaturan; Progres, Berat & makan |
| | BMI dan berat minimal | Progres, Berat & makan |
| | Kebutuhan per fase, surplus ✎ | Progres, Berat & makan; surplus di Pengaturan |
| | Timbangan bulanan dan saran | Progres, Berat & makan |
| | Contoh menu, penambah kalori, aturan main | Progres, Berat & makan |
| | Catatan abu-abu | Di bawah bloknya masing-masing |
| | Grafik berat vs target, garis BMI normal | Progres, Berat & makan |
| **Mingguan** | Minggu, mulai, fokus, fase | Rencana, Mingguan; profil setahun |
| | Km, long run, gym, kepatuhan, HR easy, streak | Rencana, Mingguan dan lembar minggu |
| | Target berat | Rencana, Mingguan; Progres |
| | Berat, HR istirahat ✎ | Lembar minggu; Hari ini setiap Senin |
| | Refleksi ✎ | Lembar minggu; Hari ini setiap Minggu |
| **Pace HR** | HR maksimal, target marathon ✎ | Pengaturan |
| | Tujuh tes dan target pace ✎ | Progres, Lari |
| | Enam zona | Progres, Lari |
| | Tes aerobik ✎ | Progres, Lari |
| | Long run per minggu | Progres, Lari |
| | Catatan | Di bawah bloknya; keterangan isian di Pengaturan |
| **Race** | Tiga target | Race |
| | Sembilan checkpoint | Race |
| | Lima event ✎ | Race |
| | Split dan gel | Race |
| | Checklist race week ✎ | Race |
| **Panduan** | 12 bagian, 62 butir | Panduan; ditautkan dari evaluasi, ubah jadwal, dan hari Senin |
| **Analisis Strava** | Tujuh temuan, perbandingan tahun, rekor | Progres, Riwayat Strava |
| | Tabel dan grafik per bulan, sebaran pace dan HR | Progres, Riwayat Strava |
| **Data Strava** | 295 aktivitas, semua kolom | Progres, Riwayat Strava |
| **Dashboard** | Angka utama | Hari ini; hitung mundur di kepala setiap halaman |
| | Sesi hari ini dan tujuh hari ke depan | Hari ini |
| | Kalender sebulan dan streak harian (tidak ada di spreadsheet) | Hari ini |
| | Tabel per bulan dan fokusnya | Hari ini |
| | Grafik | Profil setahun di Hari ini; Progres |

## Tidak dipindahkan

- Judul tab Makan dan Berat, serta dua keterangan di dalamnya yang hanya menjelaskan dari tab mana sebuah sel mengambil angka. Di aplikasi tidak ada tab.
- Panduan ditampilkan kata demi kata, termasuk bagian cara pakai yang masih menyebut tab dan sel spreadsheet.

## Yang baru

Pilihan Rabu rumah atau gym, ubah jadwal satu hari dengan rencana asli tetap tersimpan, ganti gerakan saat alat dipakai orang, cadangan, tema.
