# Road to Marathon 2027

Aplikasi web pribadi untuk satu pengguna. Dokumen lengkapnya ada di `data-pribadi/PROMPT-claude-code.md` (lokal, tidak dilacak git). Baca itu dulu sebelum mengerjakan tahap berikutnya. Dua bagian di bawah disalin apa adanya dan selalu berlaku.

## 1. Keputusan yang sudah tetap

- **Stack:** Vite + React + TypeScript, CSS biasa dengan custom properties. Tanpa Tailwind, tanpa UI kit, tanpa pustaka grafik (semua grafik SVG buatan sendiri).
- **Repo:** `zakyarkan/road-to-marathon`, publik. Tayang di `https://zakyarkan.github.io/road-to-marathon/` lewat GitHub Actions. `base: '/road-to-marathon/'`, hash routing.
- **Sinkron:** Firebase Auth (Google, `signInWithPopup`) + Cloud Firestore, paket gratis Spark. Tanpa Cloud Functions, tanpa Firebase Hosting.
- **Project Firebase:** pakai yang sudah ada, `kasir-usaha-92940`, dengan ruang terpisah `marathon/{uid}`. Ambil config web-nya dari `js/awan.js` di repo `zakyarkan/menuju-2200`. Domain `zakyarkan.github.io` sudah diizinkan di sana.
- **Bisa dipasang di HP dan jalan offline** (PWA, `vite-plugin-pwa`). Ada pemberitahuan "Versi baru tersedia" dengan tombol muat ulang, supaya browser tidak mencampur berkas lama dan baru.
- **Tidak dikerjakan:** sambungan langsung ke Strava. Itu butuh client secret yang tidak bisa disimpan aman di GitHub Pages.

### Larangan keras

1. **Jangan pernah menjalankan `firebase deploy` atau menimpa Firestore rules.** Project ini juga dipakai aplikasi kasir usaha saya. Aturan baru hanya boleh *ditambahkan* sebagai blok, dan saya sendiri yang menempelnya di Console.
2. **Jangan membaca atau menulis koleksi selain `marathon`.**
3. **Repo ini publik, data saya tidak.** Tidak boleh ada di repo, riwayat git, maupun hasil build: isi spreadsheet, berat badan, HR, link Strava, atau email saya. Baris pertama pekerjaanmu: buat `.gitignore` yang memuat `data-pribadi/`, sebelum `git add` apa pun. Kode hanya berisi rumus dan tampilan; isi rencana masuk ke Firestore lewat layar impor (bagian 6).

## 2. Tiga skill, tiga wilayah, tanpa tumpang tindih

Pasang per proyek (butuh Node 22+):

```
npx -y skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend" --agent claude-code
npx -y skills add https://github.com/emilkowalski/skills --skill emil-design-eng --agent claude-code
npx impeccable install --providers=claude --scope=project
```

Hanya tiga ini. Jangan memasang skill lain dari repo Emil (`animate`, `learn-taste`, `break-ui`, dan lain-lain) atau `taste-copywriting`, karena wilayahnya bertabrakan. Tolak "design hook" saat instalasi Impeccable. Kalau terlanjur aktif, matikan dengan `/impeccable hooks off`. Setelah terpasang, baca ketiga `SKILL.md`. Kalau nama perintahnya sudah berubah, ikuti pembagian wilayah di bawah, bukan nama perintahnya.

Ketiga skill ini masing-masing merasa berhak mengatur semuanya: Taste juga bicara soal motion dan QA, Emil juga bicara soal desain, Impeccable punya perintah warna, layout, dan animasi. Karena itu wilayahnya dikunci:

| | **Taste** (`design-taste-frontend`) | **Emil** (`emil-design-eng`) | **Impeccable** |
|---|---|---|---|
| Pertanyaan yang dijawab | Seperti apa bentuknya? | Bagaimana rasanya saat disentuh? | Apakah sudah benar dan tahan banting? |
| Wilayah | Arah visual, komposisi, grid, jarak, tipografi, warna, bentuk grafik, ikon | Transisi, easing, durasi, keadaan tekan, gestur sheet, reduced motion, apa yang *tidak* dianimasikan | Aksesibilitas, kontras, teks antarmuka, keadaan kosong/galat/offline, teks panjang, semua ukuran layar, performa |
| Dipakai di | Tahap 2 saja | Tahap 5 saja | Tahap 6 saja |
| Berkas miliknya | `DESIGN.md`, `src/gaya/token.css` | `src/gaya/gerak.css`, bagian "Gerak" di `DESIGN.md` | `PRODUCT.md`, `docs/QA.md` |
| Cara pakai | Jenis `dashboard` (alat kerja, bukan landing page). Jangan pakai builder kit-nya (`start.mjs`, `gate.mjs`), karena stack sudah ditentukan | Ikuti urutan keputusannya: perlu dianimasikan? untuk apa? easing? durasi? | `init` (hanya untuk `PRODUCT.md`), lalu `critique`, `audit`, `harden`, `clarify`, `onboard`, `adapt`, `optimize`, `polish`, dan `npx impeccable detect src/` |
| Dilarang | Menentukan animasi, menulis teks final, melakukan QA akhir | Mengubah warna, ukuran, jarak, atau tata letak | `bolder`, `quieter`, `distill`, `colorize`, `typeset`, `layout`, `shape`, `document`, `extract`, `live`, `generate` (milik Taste); `animate`, `delight`, `overdrive` (milik Emil) |

**Serah terima**
- Taste menyerahkan `DESIGN.md` + token. Sejak itu desain dibekukan. Komponen hanya memakai token.
- Emil menambah gerak di atas desain yang sudah beku.
- Impeccable memeriksa hasil keduanya. Kalau temuannya menyangkut warna, ukuran, atau tata letak, perbaikannya dilakukan di `token.css` menurut aturan `DESIGN.md`. Kalau menyangkut gerak, di `gerak.css` menurut aturan Emil. Impeccable tidak membuat gaya ketiga.

**Kalau saran mereka bertentangan**, urutan pemenangnya: dokumen ini → aksesibilitas → `DESIGN.md` → gerak. Catat keputusannya satu baris di `docs/QA.md`.

**Jaga batasnya dengan mesin.** Buat `npm run cek:batas` yang gagal kalau ada warna (`#hex`, `rgb(`, `hsl(`, `oklch(`) di luar `token.css`, atau `cubic-bezier(`, `@keyframes`, dan durasi `ms`/`s` transisi di luar `gerak.css`. Jalankan di CI.

---

## Catatan kerja

- Pengecualian yang disetujui pemilik (1 Januari 2027): Three.js, hanya untuk barbel di mode gym (`src/komponen/barbel3d.ts`) dan peraga gerakan (`src/komponen/peraga/`), dan selalu dimuat belakangan. Grafik tetap SVG buatan sendiri.
- Tampilan kaca seperti iPhone (1 Januari 2027, dipilih pemilik dari tiga contoh): bahannya di `token.css`, siapa memakai yang mana di `src/gaya/kaca.css`, aturannya di `DESIGN.md` bagian "Kaca". Buram sungguhan hanya untuk yang menimpa isi bergerak.
- Istilah gym dan lari yang aslinya Inggris tampil dalam bahasa Inggris (2 Januari 2027, diminta pemilik). Daftarnya di `src/inti/istilah.ts`, dipasang di `App.tsx` saat rencana ditampilkan. Nama gerakan dan sesi yang lama tetap kunci catatan: simpan dan cocokkan dengan nama lama, tampilkan lewat `istilah()`.
- Rencana berubah sesudah spreadsheet dibuat (2 Januari 2027, diminta pemilik): tulis di `data-pribadi/ubahan.json`, lalu `npm run ekstrak`. Spreadsheet tidak disunting. `seed-spreadsheet.json` tetap sama persis dengan spreadsheet dan dipakai tes rumus; `seed.json` yang diimpor. Mengganti berat awal menggeser semua target mingguan sama besar.
- Streak harian (2 Januari 2027, diminta pemilik): `statusHari` dan `streakHarian` di `src/inti/ringkasan.ts`. Rest day ikut dihitung mulai 1 Januari, hari latihan yang sama sekali tidak dikerjakan memutusnya, hari ini yang belum dikerjakan belum memutus.
- Peraga gerakan: pose dan alatnya di `peraga/gerakan.ts`, ototnya di `peraga/daftar.ts`. Tubuhnya `src/aset/tubuh.bin`, dibuat `npm run tubuh` dari `skrip/tubuh.ts`; jangan disunting langsung. Gerakan baru di Kamus butuh pose baru, dan `npm run tes` di laptop ini gagal kalau ada yang belum punya.
- `npm run periksa` menjalankan semua pemeriksaan (tipe, tes, cek:batas, build, lalu cek:privasi). Wajib lolos sebelum commit.
- `.claude/skills/` tidak dilacak git. Pasang ulang dengan tiga perintah di bagian 2, dan tambahkan `--no-hooks` untuk Impeccable.
- `SKILL.md` Taste membawa hook `gate.mjs`. Baca berkasnya langsung, jangan dipanggil sebagai skill, supaya hook itu tidak menyala.
- Alamat commit memakai alamat noreply GitHub (`git config user.email`), karena riwayat repo ini publik.
- Tangkapan layar berisi data asli hanya disimpan di `data-pribadi/layar/`.
