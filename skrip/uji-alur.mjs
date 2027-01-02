// Uji alur di browser sungguhan dengan data asli di laptop (npm run uji:alur). Tidak jalan di CI karena datanya tidak ada di repo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { slug } from '../src/inti/gym.ts';
import { denganIstilah, istilah, namaJenis } from '../src/inti/istilah.ts';

const akar = fileURLToPath(new URL('..', import.meta.url));
const fSeed = fileURLToPath(new URL('../data-pribadi/seed.json', import.meta.url));
const tersimpan = JSON.parse(readFileSync(fSeed, 'utf8'));
// Yang tampil di layar. Nama gerakan di dalamnya masih nama lama, karena itu kunci catatan.
const seed = denganIstilah(tersimpan);
const server = await createServer({ root: akar, logLevel: 'silent', server: { port: 5299, strictPort: false } });
await server.listen();
const dasar = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'msedge' });
const HP = { width: 390, height: 844 };
const jum = (p, l) => p.locator(l).count();
const fokus = (p) => p.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 40) || document.activeElement?.ariaLabel);

/** Sentuhan baru terasa di bingkai berikutnya, jadi nilainya ditunggu sebentar. */
async function tunggu(f, harap) { let n; for (let i = 0; i < 40; i++) { if ((n = await f()) === harap) return; await new Promise((r) => setTimeout(r, 25)); } assert.equal(n, harap); }

/** Layar "Membuka…" juga punya h1. Tanpa ditunggu, yang dihitung di awal uji bisa nol saat laptop sibuk. */
const dimuat = (p) => p.waitForFunction(() => !/^Membuka/.test(document.querySelector('.pintu p')?.textContent ?? ''));

/** Selisih warna terbesar (0–255) antara dua foto. Foto layar yang sama persis pun kadang berselisih 1–2 tingkat, jadi "sama" berarti paling banyak 4. */
const selisih = (p, a, b) => p.evaluate(async (dua) => {
  const [x, y] = await Promise.all(dua.map(async (t) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(t), (c) => c.charCodeAt(0))])); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; }));
  if (x.length !== y.length) return 255; let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i])); return m;
}, [a, b]);
const samaGambar = async (p, a, b, apa) => { const n = await selisih(p, a, b); assert.ok(n <= 4, `${apa}: berselisih ${n}`); };
const bedaGambar = async (p, a, b, apa) => { const n = await selisih(p, a, b); assert.ok(n > 40, `${apa}: hanya berselisih ${n}`); };

/** Satu jari sungguhan lewat protokol browser, jadi touch-action dan pembatalan ikut teruji. */
async function jariDi(p) {
  const c = await p.context().newCDPSession(p); const kirim = (type, t) => c.send('Input.dispatchTouchEvent', { type, touchPoints: t });
  return { turun: (x, y) => kirim('touchStart', [{ x, y }]), ke: (x, y) => kirim('touchMove', [{ x, y }]), angkat: () => kirim('touchEnd', []) };
}

const ALUR = {
  'hari ini: isi lari, evaluasi, galat, batal': ['?hari=2027-01-05#/', async (p) => {
    await p.getByLabel('Lari selesai').check();
    await p.getByLabel('Km', { exact: true }).fill('4,2');
    await p.getByLabel('Durasi').fill('abc'); await p.getByLabel('HR rata-rata').click();
    await p.locator('.isian-galat').waitFor(); assert.match(await p.locator('.isian-galat').textContent(), /42:30/);
    await p.getByLabel('Durasi').fill('36,5'); await p.getByLabel('HR rata-rata').fill('150'); await p.keyboard.press('Enter');
    assert.equal(await p.getByLabel('Durasi').inputValue(), '36:30'); assert.equal(await jum(p, '.isian-galat'), 0);
    await p.getByText('Pace kamu 8:41 per km').waitFor(); await p.locator('.evaluasi.nada-baik').waitFor();
    await p.getByLabel('Nyeri, 0–10').fill('5'); await p.keyboard.press('Tab');
    await p.locator('.evaluasi.nada-bahaya a').click(); await p.waitForURL(/#\/panduan\/.*nyeri/);
    assert.match(await fokus(p), /nyeri/i);
    await p.goBack(); await p.getByLabel('Lari selesai').uncheck(); assert.equal(await p.getByLabel('Lari selesai').isChecked(), false);
    assert.equal(await p.getByLabel('Km', { exact: true }).inputValue(), '4,2');
    await p.getByLabel('RPE, 1–10').fill('11'); await p.keyboard.press('Tab'); await p.getByText('Isi antara 1 dan 10.').waitFor();
  }],
  'ketikan tersimpan saat pindah layar tanpa keluar dari isian': ['?hari=2027-01-05#/', async (p) => {
    await p.getByRole('textbox', { name: 'Catatan' }).fill('uji'); await p.evaluate(() => { location.hash = '#/race'; }); await p.locator('.race-kepala').waitFor();
    await p.goBack(); assert.equal(await p.getByRole('textbox', { name: 'Catatan' }).inputValue(), 'uji');
  }],
  'kalender: hari selesai terisi, rest day masuk streak, yang terlewat memutus': ['?hari=2027-01-02#/', async (p) => {
    const hari = (n) => p.locator('.kal-kisi li').nth(n - 1).getAttribute('data-status'); const streak = async () => Number(await p.locator('.kal-streak strong').textContent());
    assert.equal(await p.locator('.kal-tanggal p').evaluate((e) => e.lastChild.textContent), '2'); assert.deepEqual([await hari(1), await hari(2), await streak()], ['istirahat', 'belum', 1]);
    await p.getByLabel('Gym selesai').check(); await tunggu(() => hari(2), 'selesai'); assert.equal(await streak(), 2);
    assert.deepEqual(await p.locator('.kal-kisi li > [aria-hidden]').allTextContents(), Array.from({ length: 31 }, (_, i) => String(i + 1)), 'angkanya hilang');
    await p.getByLabel('Gym selesai').uncheck(); await tunggu(() => hari(2), 'belum'); assert.equal(await streak(), 1);
    // Besoknya: kemarin terlewat, lalu diisi belakangan.
    await p.goto(`${dasar}?hari=2027-01-03#/`); await p.locator('.kal-streak[data-padam]').waitFor(); assert.deepEqual([await hari(2), await streak()], ['terlewat', 0]);
    await p.evaluate(() => { location.hash = '#/rencana/2027-01-02'; }); await p.locator('dialog').getByLabel('Gym selesai').check(); await p.evaluate(() => { location.hash = '#/'; }); await p.locator('.kal').waitFor();
    assert.deepEqual([await hari(2), await streak()], ['selesai', 2]); await p.getByLabel('Gym selesai').check(); await tunggu(() => hari(3), 'selesai'); assert.equal(await streak(), 3);
    // Hari dengan lari dan gym: satu saja sudah masuk streak, tetapi kotaknya baru penuh setelah keduanya.
    await p.goto(`${dasar}?hari=2027-01-10#/`); await p.getByLabel('Gym selesai').check(); await tunggu(() => hari(10), 'sebagian'); assert.equal(await streak(), 1);
    await p.getByLabel('Lari selesai').check(); await tunggu(() => hari(10), 'selesai'); assert.equal(await streak(), 1);
    // Panahnya diam di tempat di bulan yang empat, lima, dan enam baris.
    const maju = p.getByRole('button', { name: 'Bulan berikutnya' }); const tempat = () => maju.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY)); const awal = await tempat();
    for (const [nama, kolom, jumlah] of [['Februari', 1, 28], ['Maret', 1, 31], ['April', 4, 30], ['Mei', 6, 31]]) {
      await maju.click(); await p.getByRole('heading', { name: nama }).waitFor(); assert.equal(await tempat(), awal, nama); assert.equal(await jum(p, '.kal-kisi li'), jumlah);
      assert.equal(await p.locator('.kal-kisi li').first().evaluate((e) => Math.round((e.getBoundingClientRect().left - e.parentElement.getBoundingClientRect().left) / (e.parentElement.clientWidth / 7)) + 1), kolom, nama);
    }
    assert.equal(await jum(p, '.kal-tanggal p'), 0); await p.getByRole('button', { name: 'Ke hari ini' }).click(); await p.getByRole('heading', { name: 'Januari' }).waitFor(); assert.equal(await fokus(p), 'Januari');
  }],
  'senin: timbang dan tautan mobilitas': ['?hari=2027-01-04#/', async (p) => {
    await p.getByLabel('Berat, kg').fill('70,4'); await p.keyboard.press('Enter');
    await p.locator('.angka-utama dd', { hasText: '70,4' }).waitFor();
    await p.getByRole('link', { name: 'Mobilitas Senin' }).click(); await p.waitForURL(/mobilitas/);
  }],
  'rabu di gym mengganti daftar gerakan': ['?hari=2027-01-06#/', async (p) => {
    const nama = () => p.locator('.gerakan .nama').allTextContents();
    const rumah = await nama(); await p.getByRole('radio', { name: 'Gym, Rp15.000' }).check();
    assert.deepEqual(await nama(), seed.program.rabuGym.tabel.map((b) => istilah(b.gerakan))); assert.notDeepEqual(await nama(), rumah);
    await p.getByRole('radio', { name: 'Rumah' }).check(); assert.deepEqual(await nama(), rumah);
    // "bodyweight" kata terpanjang di kolom beban: satu baris, tidak dipenggal, dan tidak menempel ke targetnya.
    for (const width of [360, 390, 768, 1440]) { await p.setViewportSize({ width, height: 800 }); assert.deepEqual(await p.locator('.gerakan .beban').evaluateAll((l) => l.filter((e) => { const r = document.createRange(); r.selectNodeContents(e.firstElementChild ?? e); const q = r.getBoundingClientRect(); return r.getClientRects().length !== 1 || q.left < e.previousElementSibling.getBoundingClientRect().right + 6 || q.right > e.parentElement.getBoundingClientRect().right + 0.5; }).map((e) => e.textContent)), [], `lebar ${width}`); }
  }],
  'rencana: cari, saring, buka hari, ubah jadwal, kembalikan': ['?hari=2027-01-02#/rencana', async (p) => {
    assert.equal(await jum(p, '.pekan li'), 365);
    await p.getByLabel('Fase').selectOption('1 Fondasi'); await p.getByLabel('Jenis').selectOption('Long run');
    const n = await jum(p, '.pekan li'); assert.equal(n, seed.rencana.filter((h) => h.fase === '1 Fondasi' && h.jenis === 'Long run').length);
    await p.getByLabel(/Cari sesi/).fill('zzz'); await p.locator('.keadaan-kosong').waitFor();
    await p.getByRole('button', { name: 'Ke hari ini' }).click(); assert.equal(await jum(p, '.pekan li'), 365);
    await p.waitForFunction(() => document.activeElement?.id === 'h-2027-01-02'); await p.keyboard.press('Enter');
    await p.locator('dialog[open]').waitFor(); assert.equal(await fokus(p), seed.rencana[1].sesi);
    const d = p.locator('dialog'); await d.getByRole('button', { name: 'Ubah jadwal' }).click();
    await d.getByLabel('Nama sesi').fill('Sesi uji'); await d.getByLabel('Target km').fill('3'); await p.keyboard.press('Tab');
    await d.getByText('3 km', { exact: true }).waitFor(); await d.getByLabel('Lari selesai').waitFor();
    await d.getByRole('radio', { name: 'Pull day' }).check(); assert.match(await d.locator('.gerakan .nama').first().textContent(), /\w/);
    await d.getByRole('button', { name: 'Kembalikan rencana asli' }).click();
    await d.getByRole('heading', { name: seed.rencana[1].sesi, exact: true }).waitFor(); assert.equal(await d.getByLabel('Lari selesai').count(), 0);
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog'));
    assert.equal(await p.evaluate(() => document.activeElement?.id), 'h-2027-01-02');
  }],
  'mingguan: isi dari lembar minggu': ['?hari=2027-01-12#/rencana/mingguan/1', async (p) => {
    const d = p.locator('dialog'); await d.getByLabel('Berat, kg').fill('70,3'); await d.getByLabel('Resting HR').fill('50'); await d.getByLabel(/Refleksi/).fill('uji'); await p.keyboard.press('Tab');
    await d.getByRole('button', { name: 'Tutup' }).click(); assert.match(await p.locator('#w-1').textContent(), /70,3 kg/);
  }],
  'gym: sesi penuh, jeda, sunting, hapus, ganti gerakan, selesai': ['?hari=2027-01-02#/gym/sesi', async (p) => {
    const kepala = () => p.locator('.gym h1').textContent(); const awal = await kepala();
    await p.getByRole('button', { name: 'Tambah beban' }).click(); const beban = (await p.locator('.setelan output').first().textContent()).replace('kg', '');
    await p.getByRole('button', { name: 'Set 1 selesai' }).click(); await p.getByRole('timer').waitFor();
    await p.getByRole('button', { name: 'Tambah istirahat 15 detik' }).click(); assert.match(await p.getByRole('timer').textContent(), /^1:(30|29)$/);
    await p.reload(); await p.getByRole('timer').waitFor(); await p.getByRole('button', { name: 'Lewati' }).click();
    await p.getByRole('button', { name: 'Set 1 selesai' }).click(); await p.getByRole('button', { name: 'Lewati' }).click();
    await p.getByRole('button', { name: /Ubah set 1/ }).click(); await p.getByRole('button', { name: 'Kurangi rep' }).click(); await p.getByRole('button', { name: 'Simpan set 1' }).click();
    assert.match(await p.locator('.gym-set').textContent(), /× 9/);
    await p.getByRole('button', { name: /Ubah set 1/ }).click(); await p.getByRole('button', { name: 'Hapus set 1' }).click(); await p.getByRole('button', { name: 'Set 1 selesai' }).waitFor();
    assert.ok(beban);
    await p.getByRole('button', { name: 'Alat dipakai orang' }).click(); const g = p.locator('dialog .daftar button').first(); const baru = (await g.locator('.nama').evaluate((e) => e.firstChild.textContent)); await g.click();
    assert.equal(await kepala(), baru); assert.notEqual(baru, awal); await p.getByText(`Ganti dari ${awal}`).waitFor();
    await p.getByRole('button', { name: 'Cara' }).click(); await p.locator('dialog .kamus-isi').waitFor(); await p.keyboard.press('Escape');
    for (let i = 0; i < 60; i++) {
      if (await p.getByRole('button', { name: 'Selesaikan sesi' }).count()) break;
      await p.locator('.gym-kendali .tombol').last().click();
    }
    await p.getByRole('button', { name: 'Selesaikan sesi' }).click(); await p.waitForURL(/#\/$/);
    assert.equal(await p.getByLabel('Gym selesai').isChecked(), true); assert.equal(await jum(p, '.gerakan .hasil'), await jum(p, '.gerakan li'));
    const banyak = await jum(p, '.gerakan li'); await p.evaluate(() => { location.hash = '#/gym'; }); await p.getByText('1 sesi', { exact: true }).waitFor();
    assert.equal(await p.locator('.bagian h2').textContent(), 'Push day, Sab, 2 Jan'); assert.equal(await jum(p, '.bagian .daftar li'), banyak); assert.match(await p.locator('.bagian .beban').first().textContent(), /× \d/);
  }],
  'tombol sesi gym: mulai, lanjutkan, selesaikan, lalu hilang setelah selesai': ['?hari=2027-01-02#/', async (p) => {
    const aksi = p.locator('.hari-aksi .tombol'); const ke = (r) => p.evaluate((x) => { location.hash = x; }, r); const centang = p.getByLabel('Gym selesai');
    assert.equal(await aksi.textContent(), 'Mulai sesi gym'); const banyak = await jum(p, '.gerakan li'); assert.ok(banyak > 3); await aksi.click(); await p.getByRole('button', { name: 'Set 1 selesai' }).click(); await p.getByRole('timer').waitFor(); await ke('#/'); await centang.waitFor();
    assert.equal(await aksi.textContent(), 'Lanjutkan sesi gym');
    // Selesai sebelum semua set terisi: tombolnya hilang, dan tab Gym menawarkan sesi berikutnya.
    await centang.check(); await tunggu(() => aksi.count(), 0); await ke('#/gym'); const berikut = p.locator('.gym-berikut'); await berikut.waitFor(); assert.doesNotMatch(await berikut.textContent(), /Hari ini|Lanjutkan/);
    await ke('#/'); await centang.uncheck(); assert.equal(await aksi.textContent(), 'Lanjutkan sesi gym');
    // Semua set terisi, tetapi mode gym ditutup lewat tanda silang.
    for (let i = 0; i < banyak; i++) {
      await ke('#/'); await p.locator('.gerakan a').nth(i).click(); await p.getByLabel(`Gerakan ${i + 1} dari`).waitFor(); const set = p.getByRole('button', { name: /^Set \d selesai$/ }); const lewati = p.getByRole('button', { name: 'Lewati' });
      for (let n = 0; n < 6 && !(await p.getByText('Gerakan selesai. Istirahat').or(p.locator('.gym-selesai')).count()); n++) { if (await lewati.count()) await lewati.click(); await set.click(); await p.getByRole('timer').or(p.locator('.gym-selesai')).first().waitFor(); }
    }
    await p.getByRole('button', { name: 'Selesaikan sesi' }).waitFor(); await ke('#/gym'); assert.match(await berikut.textContent(), /Hari ini.*Selesaikan sesi gym/); await ke('#/'); assert.equal(await jum(p, '.gerakan .hasil'), banyak);
    assert.equal(await aksi.textContent(), 'Selesaikan sesi gym'); await aksi.click(); await tunggu(() => aksi.count(), 0); assert.equal(await centang.isChecked(), true); await tunggu(() => centang.evaluate((e) => e === document.activeElement), true);
    // Set masih bisa dibetulkan lewat daftar gerakan, tanpa diminta menyelesaikan lagi.
    await p.locator('.gerakan a').last().click(); await p.locator('.gym-selesai').waitFor(); assert.equal(await p.getByRole('button', { name: 'Selesaikan sesi' }).count(), 0); await p.locator('.gym-selesai .tombol').click(); await centang.waitFor(); assert.equal(await aksi.count(), 0);
  }],
  'riwayat gym hanya berisi sesi yang sudah dikerjakan, saran bebannya di kamus': ['?hari=2027-01-03#/', async (p) => {
    const ke = (r) => p.evaluate((x) => { location.hash = x; }, r); const judul = () => p.locator('.bagian h2').allTextContents(); const cari = p.getByRole('searchbox'); const sesi = (n) => p.getByText(`${n} sesi`, { exact: true }).waitFor();
    const saran = Object.fromEntries(await p.locator('.gerakan li').evaluateAll((l) => l.map((e) => [e.querySelector('.nama').textContent, e.querySelector('.beban').textContent])));
    await ke('#/gym'); await p.getByText(/^Belum ada sesi gym yang selesai/).waitFor(); assert.equal(await cari.count(), 0); assert.equal(await p.getByText('Saran berikutnya').count(), 0);
    // Sesi kemarin yang setnya tercatat tetapi lupa dicentang tetap tampil, dengan keterangannya.
    await ke('#/gym/sesi/2027-01-02/1'); await p.getByRole('button', { name: 'Set 1 selesai' }).click(); await p.getByRole('button', { name: 'Set 2 selesai' }).waitFor(); await ke('#/gym'); await sesi(1);
    assert.deepEqual(await judul(), ['Push day, Sab, 2 Jan']); assert.match(await p.locator('.riwayat-ket').textContent(), /^Belum dicentang selesai, 1 dari \d gerakan dicatat$/);
    // Kamus: setiap gerakan sekali, menurut sesinya, dan sarannya sama dengan di Hari ini.
    await ke('#/gym/kamus'); await p.getByText('46 gerakan').waitFor(); assert.deepEqual(await judul(), ['Leg day', 'Push day', 'Pull day', 'Full Body rumah', 'Gerakan pengganti']);
    const kamus = await p.locator('.bagian .daftar li').evaluateAll((l) => l.map((e) => [e.querySelector('.nama').firstChild.textContent, e.querySelector('.beban').textContent])); assert.equal(new Set(kamus.map((k) => k[0])).size, 46);
    assert.ok(Object.keys(saran).length > 4); for (const [n, b] of Object.entries(saran)) assert.equal(kamus.find((k) => k[0] === n)?.[1], b, n);
    await cari.fill('push day'); assert.deepEqual(await judul(), ['Push day']);
    // Riwayat panjang: terbaru di atas, sepuluh dulu, bisa dicari dengan nama lama maupun baru.
    await p.goto(p.url().replace(/\?.*/, '?hari=2027-07-04&isi=uji#/gym')); await sesi(88); assert.equal((await judul()).length, 10);
    const tanggal = await p.locator('.bagian-kepala a').evaluateAll((l) => l.map((e) => e.getAttribute('href'))); assert.deepEqual(tanggal, tanggal.toSorted().reverse());
    await p.getByRole('button', { name: 'Tampilkan 10 lagi' }).click(); assert.equal((await judul()).length, 20);
    await cari.fill('leg day'); assert.ok((await judul()).every((x) => x.startsWith('Leg day, '))); await cari.fill('pull-up dibantu'); const lama = await p.locator('[role=status].kecil').textContent(); await cari.fill('assisted pull-up'); assert.equal(await p.locator('[role=status].kecil').textContent(), lama); assert.ok(parseInt(lama) > 0);
    await cari.fill('zzz'); await p.getByText(/^Tidak ada sesi yang cocok/).waitFor(); await cari.fill('');
    await p.locator('.bagian .daftar a').first().click(); await p.locator('dialog .kamus-isi').waitFor(); await p.keyboard.press('Escape'); await p.waitForURL(/#\/gym$/); await p.locator('.bagian-kepala a').first().click(); await p.locator('dialog[open]').waitFor(); await p.waitForURL(/#\/rencana\/2027-/);
  }],
  'gym: geser pindah gerakan, tautan gerakan, alamat salah': ['?hari=2027-01-02#/gym/sesi/2027-01-02/3', async (p) => {
    await p.getByText('3/', { exact: false }).first().waitFor();
    const geser = (dari, ke) => p.evaluate(([a, b]) => { const e = document.querySelector('.gym-isi'); const t = (x) => new Touch({ identifier: 1, target: e, clientX: x, clientY: 200 }); e.dispatchEvent(new TouchEvent('touchstart', { touches: [t(a)], changedTouches: [t(a)], bubbles: true })); e.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(b)], bubbles: true })); }, [dari, ke]);
    await geser(300, 100); await p.getByLabel('Gerakan 4 dari').waitFor(); await geser(100, 300); await p.getByLabel('Gerakan 3 dari').waitFor();
    await p.evaluate(() => { location.hash = '#/gym/sesi/2027-01-04'; }); await p.waitForURL(/#\/gym$/);
  }],
  'gerak: lembar masuk, pindah hari tanpa meluncur lagi, ditarik turun, lalu dikurangi': ['?hari=2027-01-02#/rencana', async (p) => {
    const jari = await jariDi(p); const jalan = () => p.evaluate(() => document.querySelector('dialog')?.getAnimations().map((a) => a.transitionProperty) ?? []);
    // Gerak yang dimulai lembar dicatat saat itu juga, jadi hasilnya tidak bergantung pada seberapa cepat uji ini sempat melihat. StrictMode memasangnya dua kali.
    await p.evaluate(() => { window.mulai = []; document.addEventListener('transitionrun', (e) => { if (e.target.tagName === 'DIALOG' && !e.pseudoElement) window.mulai.push(e.propertyName); }); });
    const gerak = async (klik) => { await p.evaluate(() => { window.mulai = []; }); await klik(); await p.waitForFunction(() => window.mulai.length); return p.evaluate(() => [...new Set(window.mulai)]); };
    const buka = () => gerak(() => p.locator('#h-2027-01-05').click());
    assert.deepEqual(await buka(), ['transform']); await p.waitForFunction(() => !document.querySelector('dialog').getAnimations().length);
    const d = p.locator('dialog'); const geser = () => p.evaluate(() => Math.round(new DOMMatrix(getComputedStyle(document.querySelector('dialog')).transform).m42));
    await d.evaluate((e) => { e.scrollTop = 9999; }); await p.locator('.lembar-pindah a').last().click(); await p.waitForURL(/2027-01-06/); assert.deepEqual(await jalan(), []); assert.equal(await d.evaluate((e) => e.scrollTop), 0); assert.equal(await fokus(p), seed.rencana[5].sesi);
    const y = (await p.locator('.lembar-kepala h2').boundingBox()).y + 8;
    // Ditarik sedikit lalu ditahan: kembali. Ditarik jauh: menutup. Jari dan lembarnya bergerak sama jauh.
    await jari.turun(120, y); await jari.ke(120, y + 7); await jari.ke(120, y + 67); await tunggu(geser, 60); await p.waitForTimeout(80); await jari.angkat(); await p.waitForFunction(() => !document.querySelector('dialog').getAnimations().length); assert.equal(await geser(), 0);
    await jari.turun(120, y); await jari.ke(120, y + 7); await jari.ke(120, y + 400); await p.waitForTimeout(80); await jari.angkat(); await d.waitFor({ state: 'detached' }); await p.waitForURL(/#\/rencana$/); assert.equal(await p.evaluate(() => document.activeElement.id), 'h-2027-01-05');
    await buka(); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await d.waitFor({ state: 'detached' }); await p.waitForURL(/#\/rencana$/);
    await p.emulateMedia({ reducedMotion: 'reduce' }); assert.deepEqual(await buka(), ['opacity']); assert.deepEqual(await gerak(() => p.getByRole('button', { name: 'Tutup' }).click()), ['opacity']); await d.waitFor({ state: 'detached' });
  }],
  'gerak: geseran di gym menempel di jari dan berat di ujung daftar': ['?hari=2027-01-02#/gym/sesi/2027-01-02/1', async (p) => {
    const jari = await jariDi(p); const posisi = () => p.evaluate(() => Math.round(new DOMMatrix(getComputedStyle(document.querySelector('.gym-isi')).transform).m41)); const di = (n) => tunggu(posisi, n);
    await p.getByLabel('Gerakan 1 dari').waitFor(); const y = (await p.locator('.gym-fakta').boundingBox()).y;
    await jari.turun(300, y); await jari.ke(285, y); await jari.ke(260, y + 3); await di(-40); await jari.angkat(); await p.waitForFunction(() => !document.querySelector('.gym-isi').getAnimations().length); await p.getByLabel('Gerakan 1 dari').waitFor(); await di(0);
    await jari.turun(100, y); await jari.ke(120, y); await jari.ke(250, y); await di(30); await jari.angkat(); await p.getByLabel('Gerakan 1 dari').waitFor();
    await jari.turun(300, y); await jari.ke(280, y); await jari.ke(180, y); await jari.angkat(); await p.getByLabel('Gerakan 2 dari').waitFor(); assert.equal(await p.locator('.gym-isi').getAttribute('data-arah'), 'maju');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await p.getByRole('button', { name: 'Set 1 selesai' }).click(); const lebar = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.jeda-sisa i')).transform).m11);
    await p.waitForTimeout(1300); const l = []; for (let i = 0; i < 5; i++) { l.push(await lebar()); await p.waitForTimeout(120); } assert.ok(l.every((v, i) => !i || v < l[i - 1]), `garis tersendat: ${l}`);
  }],
  'barbel: piring mengikuti beban, diam saat tidak disentuh, dan hanya di gerakan barbel': ['?hari=2027-07-09#/gym/sesi/2027-07-09/1', async (p) => {
    const teks = () => p.locator('.barbel p').innerText().then((t) => t.replace(/\s+/g, ' ')); const kanvas = p.locator('.barbel canvas'); const bingkai = () => kanvas.evaluate((e) => Number(e.dataset.bingkai));
    const diam = async () => { for (let a = -1, b; (b = await bingkai()) !== a; a = b) await p.waitForTimeout(150); }; const gambar = () => p.locator('.barbel-kanvas').screenshot().then((b) => b.toString('base64')); const tambah = p.getByRole('button', { name: 'Tambah beban' });
    await kanvas.waitFor(); await diam(); assert.equal(await teks(), 'Tiap sisi Tanpa plate'); const kosong = await gambar();
    for (let i = 0; i < 9; i++) await tambah.click(); assert.equal(await teks(), 'Tiap sisi 10 + 1,25 kg'); await diam(); const isi = await gambar(); await bedaGambar(p, isi, kosong, 'plate tidak muncul');
    const n = await bingkai(); await p.waitForTimeout(500); assert.equal(await bingkai(), n, 'masih menggambar padahal diam');
    // Ditekan cepat bolak-balik: piring yang sedang keluar dan masuk harus berakhir di susunan yang sama.
    for (let i = 0; i < 4; i++) { await tambah.click({ delay: 0 }); await p.getByRole('button', { name: 'Kurangi beban' }).click({ delay: 0 }); } await diam(); await samaGambar(p, await gambar(), isi, 'susunan plate berubah');
    // Ukurannya tidak berubah saat istirahat, dan bebannya tetap terlihat.
    const kotak = () => kanvas.evaluate((e) => [e.clientWidth, e.clientHeight].join('x')); const k = await kotak(); await p.getByRole('button', { name: 'Set 1 selesai' }).click(); await p.getByRole('timer').waitFor(); assert.equal(await kotak(), k); assert.equal(await teks(), 'Tiap sisi 10 + 1,25 kg'); await p.getByRole('button', { name: 'Lewati' }).click(); assert.equal(await kotak(), k);
    await p.getByRole('button', { name: 'Berikutnya' }).click(); await p.getByLabel('Gerakan 2 dari').waitFor(); await kanvas.waitFor(); assert.equal(await jum(p, 'canvas'), 1); assert.equal(await teks(), 'Tiap sisi 2,5 kg');
    await p.getByRole('button', { name: 'Berikutnya' }).click(); await p.getByLabel('Gerakan 3 dari').waitFor(); assert.equal(await jum(p, '.barbel'), 0); assert.equal(await jum(p, '.barbel canvas'), 0);
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.getByRole('button', { name: 'Sebelumnya' }).click(); await kanvas.waitFor(); await diam(); const m = await bingkai(); await tambah.click(); await p.waitForTimeout(400); assert.ok((await bingkai()) - m <= 1, 'gerak dikurangi seharusnya langsung jadi');
  }],
  'barbel: beban yang tidak bisa dipasang diberi yang terdekat': ['?hari=2027-07-09&isi=uji#/gym/sesi/2027-07-09/1', async (p) => {
    await p.locator('.barbel p').waitFor(); const beban = Number((await p.locator('.setelan output').first().innerText()).replace(/\s*kg/, '').replace(',', '.')); const t = (await p.locator('.barbel p').innerText()).replace(/\s+/g, ' ');
    assert.ok(beban % 2.5, 'data uji seharusnya memakai beban ganjil'); assert.match(t, /^Terdekat [\d,]+ kg, tiap sisi /);
  }],
  'barbel: tanpa 3D dan di layar pendek tinggal teksnya, Three.js tidak dimuat': ['?hari=2027-07-09#/gym/sesi/2027-07-09/3', async (p) => {
    // Lewat halaman kosong dulu, supaya sisa permintaan dari layar yang lebih tinggi tidak ikut tercatat.
    const alamat = p.url(); await p.goto('about:blank'); await p.setViewportSize({ width: 360, height: 640 }); const muat = []; p.on('request', (r) => /three|tubuh/.test(r.url()) && muat.push(r.url())); await p.goto(alamat); await p.getByRole('button', { name: 'Sebelumnya' }).click(); await p.locator('.barbel p').waitFor(); await p.waitForTimeout(300); assert.match(await p.locator('.barbel p').innerText(), /Tiap sisi\s+2,5/); assert.equal(await jum(p, 'canvas'), 0); assert.deepEqual(muat, []);
    await p.evaluate(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await p.setViewportSize(HP); await p.waitForFunction(() => !document.querySelector('.barbel-kanvas')); assert.match(await p.locator('.barbel p').innerText(), /Tiap sisi\s+2,5/); assert.ok(await p.locator('.barbel p').isVisible());
  }],
  'peraga: tampil saat gerakan diklik, bergerak, bisa dijeda dan diputar, berhenti saat ditutup': ['?hari=2027-01-02#/gym/kamus', async (p) => {
    await p.getByRole('link', { name: /^Goblet squat/ }).click(); const kanvas = p.locator('dialog .peraga canvas'); await kanvas.waitFor(); assert.equal(await jum(p, 'canvas'), 1);
    const bingkai = () => kanvas.evaluate((e) => Number(e.dataset.bingkai)); const maju = async (apa) => { const n = await bingkai(); await p.waitForFunction((m) => Number(document.querySelector('dialog .peraga canvas').dataset.bingkai) > m + 2, n).catch(() => assert.fail(apa)); };
    const diam = async () => { for (let a = -1, b; (b = await bingkai()) !== a; a = b) await p.waitForTimeout(150); }; const gambar = () => p.locator('.peraga-kanvas').screenshot().then((b) => b.toString('base64'));
    assert.match(await p.locator('.peraga figcaption').innerText(), /^Bekerja: paha depan, bokong\s+Membantu: paha dalam, hamstring$/); await maju('tidak bergerak');
    await p.getByRole('button', { name: 'Jeda gerakan' }).click(); await diam(); const depan = await gambar(); const n = await bingkai(); await p.waitForTimeout(400); assert.equal(await bingkai(), n, 'masih menggambar padahal dijeda');
    await p.getByRole('button', { name: /^Putar badan/ }).click(); await maju('tidak berputar'); await diam(); const samping = await gambar(); await bedaGambar(p, samping, depan, 'badan tidak berputar'); assert.equal(await p.getByRole('button', { name: 'Jalankan gerakan' }).count(), 1);
    const k = await p.locator('.peraga-kanvas').boundingBox(); await p.mouse.move(k.x + 100, k.y + 100); await p.mouse.down(); await p.mouse.move(k.x + 220, k.y + 104, { steps: 4 }); await p.mouse.up(); await diam(); await bedaGambar(p, await gambar(), samping, 'badan tidak ikut digeser');
    await p.getByRole('button', { name: 'Jalankan gerakan' }).click(); await maju('tidak jalan lagi'); await kanvas.evaluate((e) => { window.lama = e; });
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog')); const a = await p.evaluate(() => window.lama.dataset.bingkai); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => window.lama.dataset.bingkai), a, 'masih menggambar setelah ditutup');
  }],
  'peraga: semua gerakan di kamus punya gambar, dengan gerak dikurangi jadi dua pose diam': ['?hari=2027-01-02#/gym/kamus', async (p) => {
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.setViewportSize({ width: 360, height: 700 });
    for (const k of seed.kamus) { await p.evaluate((s) => { location.hash = '#/gym/kamus/' + s; }, slug(k.gerakan)); await p.locator('dialog h2', { hasText: new RegExp('^' + istilah(k.gerakan) + '$') }).waitFor(); await p.locator('dialog .peraga canvas').waitFor(); assert.equal(await jum(p, '.peraga button'), 1, k.gerakan); }
    // Saat baru tampil gambarnya dibuat dua atau tiga kali (ukuran, lalu terlihat). Setelah itu harus berhenti.
    const bingkai = () => p.locator('canvas').getAttribute('data-bingkai'); await p.waitForTimeout(300); const n = await bingkai(); await p.waitForTimeout(600); assert.equal(await bingkai(), n, 'bergerak padahal gerak dikurangi');
  }],
  'peraga: di mode gym sekilas lalu diam, disentuh membuka cara, dan kembali setelah ditutup': ['?hari=2027-01-02#/gym/sesi/2027-01-02/1', async (p) => {
    const kecil = p.locator('.peraga-sekilas canvas'); await kecil.waitFor(); const bingkai = () => kecil.evaluate((e) => Number(e.dataset.bingkai)); const a = await bingkai(); await p.waitForTimeout(600); assert.ok((await bingkai()) > a, 'tidak bergerak');
    await p.waitForTimeout(5200); const b = await bingkai(); await p.waitForTimeout(400); assert.equal(await bingkai(), b, 'belum berhenti setelah lima detik');
    await p.getByRole('button', { name: /^Lihat gerakan/ }).click(); await p.locator('dialog .peraga canvas').waitFor(); assert.equal(await jum(p, 'canvas'), 1); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog')); await kecil.waitFor(); assert.equal(await jum(p, 'canvas'), 1);
    await p.getByRole('button', { name: 'Berikutnya' }).click(); await p.getByLabel('Gerakan 2 dari').waitFor(); await kecil.waitFor(); assert.equal(await jum(p, 'canvas'), 1);
  }],
  'peraga: tanpa 3D atau berkasnya gagal dimuat, caranya tetap terbaca': ['?hari=2027-01-02#/gym/kamus', async (p) => {
    p.abaikan = /ERR_FAILED/; await p.route(/tubuh/, (r) => r.abort()); await p.evaluate(() => { location.hash = '#/gym/kamus/leg-press'; }); await p.getByText('Cara melakukan').waitFor(); await p.waitForFunction(() => !document.querySelector('.peraga')); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog'));
    await p.unroute(/tubuh/); await p.evaluate(() => { location.hash = '#/gym/kamus/leg-press'; }); await p.locator('dialog .peraga canvas').waitFor();
    await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await p.reload(); await p.getByText('Cara melakukan').waitFor(); await p.waitForFunction(() => !document.querySelector('.peraga'));
  }],
  'pengaturan mengalir ke zona, split, dan tema': ['?hari=2027-01-02#/pengaturan', async (p) => {
    await p.getByLabel('HR maksimal').fill('190'); await p.getByLabel('Target marathon').fill('4:45:00'); await p.keyboard.press('Enter');
    await p.getByRole('radio', { name: 'Gelap' }).check(); assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'gelap');
    await p.evaluate(() => { location.hash = '#/progres/lari'; }); await p.getByText('HR maksimal 190').waitFor();
    await p.evaluate(() => { location.hash = '#/race'; }); await p.getByText('Ikut target utama 4:45:00').waitFor();
    await p.getByLabel('Ikut').first().check(); const c = p.locator('.checklist .centang input').first(); await c.check(); await p.getByText('1 dari 9 siap').waitFor();
    await p.reload(); assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'gelap');
  }],
  'tes lari mengubah pace dan checkpoint': ['?hari=2027-04-01#/progres/lari', async (p) => {
    const b = p.locator('.tes > li').nth(1); const lama = await b.locator('.fakta').textContent();
    await b.getByLabel('Hasil').fill('28:00'); await p.keyboard.press('Enter'); assert.notEqual(await b.locator('.fakta').textContent(), lama);
    await p.evaluate(() => { location.hash = '#/race'; }); await p.getByText('Hasil kamu 28:00').waitFor();
  }],
  'strava: 295 aktivitas, saring, cari': ['?hari=2027-01-02#/progres/strava', async (p) => {
    await p.getByText('295 aktivitas', { exact: true }).waitFor(); await p.getByLabel('Dihitung').selectOption('tidak'); await p.getByText('21 aktivitas', { exact: true }).waitFor();
    assert.equal(await jum(p, '.aktivitas a[target=_blank]'), 21); await p.getByLabel('Jenis').selectOption('Lari'); await p.getByLabel('Dihitung').selectOption('ya');
    await p.getByLabel('Tahun').selectOption('2025'); await p.getByText('137 aktivitas', { exact: true }).waitFor();
    for (let i = 0; i < 3; i++) await p.getByRole('button', { name: /Tampilkan/ }).click(); assert.equal(await jum(p, '.aktivitas li'), 137);
  }],
  'profil: minggu tampil saat kursor lewat, klik menahannya, sentuhan dan keyboard tetap': ['?hari=2027-07-04&isi=uji#/', async (p) => {
    await p.setViewportSize({ width: 1440, height: 900 }); const bidang = p.locator('.profil-bidang'); await bidang.scrollIntoViewIfNeeded(); const judul = () => p.locator('.profil-kepala p').first().textContent(); const nilai = () => p.locator('.profil-geser').inputValue();
    const ke = async (n) => { const k = await bidang.boundingBox(); await p.mouse.move(k.x + (k.width * n) / 52, k.y + k.height / 2); }; const awal = await judul(); assert.match(awal, /^Minggu 26,/);
    for (const n of [0, 15, 46, 52]) { await ke(n); assert.match(await judul(), new RegExp(`^Minggu ${n},`)); assert.equal(await p.locator('.profil-kepala p').nth(2).textContent(), seed.mingguan[n].fokus); } assert.equal(await nilai(), '26');
    const tinggi = new Set(); for (let n = 0; n <= 52; n++) { await ke(n); tinggi.add((await bidang.boundingBox()).y); } assert.equal(tinggi.size, 1, 'grafik bergeser saat kursor lewat');
    await p.mouse.move(5, 5); await p.waitForFunction((x) => document.querySelector('.profil-kepala p').textContent === x, awal); assert.equal(await p.locator('.profil-pilih').count(), 0);
    await ke(15); const k = await bidang.boundingBox(); await p.mouse.click(k.x + (k.width * 15) / 52, k.y + k.height / 2); await ke(30); assert.match(await judul(), /^Minggu 30,/); await p.mouse.move(5, 5); await p.waitForFunction(() => document.querySelector('.profil-kepala p').textContent.startsWith('Minggu 15,')); assert.equal(await nilai(), '15');
    await ke(40); await p.keyboard.press('ArrowRight'); assert.match(await judul(), /^Minggu 16,/); assert.match(await p.locator('.profil-geser').getAttribute('aria-valuetext'), /^Minggu 16,/);
    const c = await p.context().newCDPSession(p); await p.mouse.move(5, 5); const titik = [{ x: k.x + (k.width * 8) / 52, y: k.y + k.height / 2 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: titik }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForFunction(() => document.querySelector('.profil-kepala p').textContent.startsWith('Minggu 8,'));
  }],
  'tahan banting: satu layar gagal dimuat, yang lain tetap jalan': ['?hari=2027-01-02#/progres', async (p) => {
    p.abaikan = /Failed to fetch dynamically|ERR_FAILED|Strava|error boundary/i; await p.route('**/Strava.tsx*', (r) => r.abort());
    await p.evaluate(() => { location.hash = '#/progres/strava'; }); await p.getByRole('heading', { name: 'Halaman ini gagal dibuka' }).waitFor(); assert.equal(await p.locator('.nav').isVisible(), true);
    await p.getByRole('link', { name: 'Race' }).click(); await p.locator('.race-kepala').waitFor();
  }],
  'tahan banting: teks panjang tanpa spasi, emoji, dan ingatan browser mati': ['?hari=2027-01-05#/', async (p) => {
    const panjang = 'Lariii'.repeat(40) + ' 🏃‍♂️💨 <b>&amp;</b>'; const pas = async (di) => assert.deepEqual(await p.evaluate(() => { const lapis = document.querySelector("dialog") ?? document.documentElement; return lapis.scrollWidth <= lapis.clientWidth ? [] : [...lapis.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map((e) => `${e.tagName} ${e.className}`); }), [], `meluap di ${di}`);
    await p.setViewportSize({ width: 360, height: 640 }); await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('penuh', 'QuotaExceededError'); }; });
    await p.getByRole('textbox', { name: 'Catatan' }).fill(panjang.repeat(20)); await p.keyboard.press('Tab'); await pas('hari ini');
    await p.evaluate(() => { location.hash = '#/rencana/2027-01-05'; }); const d = p.locator('dialog'); await d.getByRole('button', { name: 'Ubah jadwal' }).click(); await d.getByLabel('Nama sesi').fill(panjang); await d.getByLabel('Target km').fill('123456'); await p.keyboard.press('Tab'); await d.getByRole('heading', { name: /Lariii/ }).waitFor(); await pas('lembar');
    for (const h of ['#/rencana', '#/rencana/mingguan/1', '#/', '#/progres/lari', '#/race']) { await p.evaluate((x) => { location.hash = x; }, h); await p.locator('h1').first().waitFor(); await p.waitForTimeout(450); await pas(h); }
    await p.evaluate(() => { location.hash = '#/gym/sesi/2027-01-02/1'; }); await p.getByRole('button', { name: 'Set 1 selesai' }).click(); await p.getByRole('button', { name: 'Set 2 selesai' }).waitFor(); await pas('sesi');
  }],
  'panduan dan kamus bisa dicari': ['?hari=2027-01-02#/panduan', async (p) => {
    await p.locator('.temuan dt').first().waitFor(); assert.equal(await jum(p, '.temuan dt'), 62); await p.getByLabel('Cari di panduan').fill('nyeri'); assert.ok(await jum(p, '.temuan dt') < 20);
    await p.evaluate(() => { location.hash = '#/gym/kamus'; }); await p.getByText('46 gerakan').waitFor(); await p.getByLabel(/Cari gerakan/).fill('hamstring');
    await p.locator('.daftar a').first().click(); await p.locator('dialog .kamus-isi').waitFor();
  }],
  'impor: berkas salah, berkas rusak, lalu benar': ['?isi=kosong&hari=2027-01-02#/', async (p) => {
    const f = p.locator('input[type=file]');
    await f.setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('{') }); await p.getByRole('alert').waitFor();
    const rusak = structuredClone(tersimpan); rusak.rencana[10].km = 99;
    await f.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(rusak)) }); await p.getByText(/tidak cocok, jadi berkas ini tidak diimpor/).waitFor();
    assert.equal(await p.getByRole('button', { name: 'Impor isi rencana' }).count(), 0); await p.getByRole('button', { name: 'Pilih berkas lain' }).click();
    await f.setInputFiles(fSeed); await p.getByText('58 angka kontrol cocok.').waitFor(); await p.getByRole('button', { name: 'Impor isi rencana' }).click(); await p.locator('.hari').waitFor();
  }],
  'cadangan: unduh, tolak berkas asing, pulihkan': ['?hari=2027-01-05#/', async (p) => {
    await p.getByLabel('Km', { exact: true }).fill('4'); await p.keyboard.press('Enter'); await p.evaluate(() => { location.hash = '#/pengaturan'; });
    const [u] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Unduh cadangan' }).click()]);
    const isi = JSON.parse(readFileSync(await u.path(), 'utf8')); assert.equal(isi.catatan['hari-2027-01-05'].km, 4);
    const f = p.locator('input[type=file]').first(); await f.setInputFiles(fSeed); await p.getByText(/bukan cadangan catatan/).waitFor();
    isi.catatan['hari-2027-01-05'].km = 7; await f.setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(isi)) });
    await p.getByRole('button', { name: /Pulihkan \d+ catatan/ }).click(); await p.evaluate(() => { location.hash = '#/'; }); assert.equal(await p.getByLabel('Km', { exact: true }).inputValue(), '7');
  }],
  'cakupan: setiap teks di seed muncul di salah satu layar': ['?hari=2027-01-02#/', async (p) => {
    const rata = (t) => String(t).replace(/\s+/g, ' ').replace(/ ?× ?/g, '×').trim(); const potongan = []; const mentah = []; const tautan = new Set();
    const ke = async (r, h = p) => { await h.evaluate((x) => { location.hash = x; }, r); await h.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))); };
    const baca = async (pilih = 'body', h = p) => { const t = await h.evaluate((q) => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); const e = document.querySelector(q); return e.innerText + ' ' + [...e.querySelectorAll('input,textarea')].map((i) => i.value).join(' '); }, pilih); potongan.push(rata(t)); mentah.push(t); };
    for (const r of ['#/', '#/rencana', '#/rencana/mingguan', '#/gym', '#/gym/program', '#/gym/kamus', '#/progres', '#/progres/lari', '#/race', '#/panduan', '#/pengaturan']) { await ke(r); await baca(); }
    await ke('#/progres/strava'); await p.getByText('295 aktivitas', { exact: true }).waitFor(); while (await p.getByRole('button', { name: /Tampilkan/ }).count()) await p.getByRole('button', { name: /Tampilkan/ }).click(); await baca();
    for (const l of await p.locator('.aktivitas a').evaluateAll((a) => a.map((x) => x.href))) tautan.add(l);
    const lembar = [...seed.rencana.map((h) => `#/rencana/${h.tanggal}`), ...seed.kamus.map((k) => `#/gym/kamus/${slug(k.gerakan)}`)]; const alamat = p.url().replace(/#.*/, '#/');
    await Promise.all(Array.from({ length: 3 }, async () => { const h = await p.context().newPage(); await h.goto(alamat); await h.locator('.hari').waitFor(); for (let r; (r = lembar.pop()); ) { await ke(r, h); await baca('dialog', h); } }));
    // Kolom gerakan di rencana sudah dicocokkan satu-satu dengan log gym oleh angka kontrol.
    // Bentuk yang memang ditulis lain di layar: tanggal, kode, dan kalimat yang dijelaskan di docs/CAKUPAN.md.
    const LEWAT = new Set(['versi', 'kontrol', 'tanggal', 'waktu', 'mulai', 'kunci', 'slug', 'zonaPace', 'zonaHR', 'link', 'targetPace', 'targetHR']);
    const semua = potongan.join(' '); const hilang = []; const telusur = (x, jalur) => {
      if (typeof x === 'string') { const t = rata(x); if (t.length > 2 && !semua.includes(t)) hilang.push(`${jalur}: ${t.slice(0, 50)}`); }
      else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (!LEWAT.has(k) && !(k === 'gerakan' && /^\.rencana\.\d+$/.test(jalur))) telusur(v, `${jalur}.${k}`);
    };
    const s = JSON.parse(JSON.stringify(seed), (k, v) => (k === 'gerakan' || k === 'pengganti' ? istilah(v) : v)); delete s.makan.judul;
    s.rencana.forEach((h) => { h.jenis = namaJenis(h.jenis); }); s.logGym.forEach((b) => { b.sesi = b.sesi === 'Rumah' ? 'Full Body rumah' : istilah(`Gym ${b.sesi}`); });
    // Istilah yang aslinya Inggris tidak boleh tampil lagi dengan nama lamanya.
    const LAMA = new RegExp([...tersimpan.kamus.map((k) => k.gerakan).filter((n) => istilah(n) !== n).map((n) => n.replace(/[+]/g, '\\+')), 'gym (?:kaki|dorong|tarik)', 'minggu ringan', 'repetisi', 'barbel', 'bangku', 'penjaga', 'HR istirahat', 'pace marathon', 'mesin (?:kabel|leg|chest|lat|pec|calf|shoulder)', 'kualitas'].map((n) => `\\b${n}\\b`).join('|'), 'gi');
    assert.equal([...new Set(mentah.join('\n').match(LAMA) ?? [])].join(' | '), '', 'masih ada istilah lama'); delete s.makan.keterangan.berat; delete s.makan.keterangan.targetBerat;
    telusur(s, ''); assert.equal(seed.strava.filter((a) => !tautan.has(a.link)).length, 0);
    assert.equal([...new Set(hilang)].slice(0, 40).join('\n     '), '');
  }],
  'rel: hanya ikon, melebar saat kursor atau fokus ke sana, isi halaman tidak bergeser': ['?hari=2027-01-02#/', async (p) => {
    await p.setViewportSize({ width: 1280, height: 720 }); const c = await p.context().newCDPSession(p); await c.send('Emulation.setTouchEmulationEnabled', { enabled: false }); assert.equal(await p.evaluate(() => matchMedia('(hover: hover)').matches), true);
    const lebar = () => p.evaluate(() => { const n = document.querySelector('.nav'); return Math.round(parseFloat(getComputedStyle(n, '::before').width)); });
    const kata = () => p.locator('.nav a span').first().evaluate((e) => Number(getComputedStyle(e).opacity)); const isi = () => p.locator('.hari-judul h1').evaluate((e) => e.getBoundingClientRect().x);
    const IKON = 72; const LEBAR = 208; await p.mouse.move(700, 300); await tunggu(lebar, IKON); await tunggu(kata, 0); const x = await isi(); for (const n of ['Hari ini', 'Rencana', 'Panduan', 'Pengaturan']) assert.equal(await p.locator('.nav').getByRole('link', { name: n, exact: true }).count(), 1, n);
    // Di tempat kata yang belum terlihat, kursor tidak membuka apa-apa. Yang hanya lewat juga tidak.
    await p.mouse.move(130, 175); await p.waitForTimeout(300); assert.equal(await lebar(), IKON); await p.evaluate(() => { window.puncak = -Infinity; const n = document.querySelector('.nav'); const t0 = performance.now(); const f = () => { window.puncak = Math.max(window.puncak, parseFloat(getComputedStyle(n, '::before').width)); if (performance.now() - t0 < 500) requestAnimationFrame(f); }; f(); });
    await p.mouse.move(40, 300); await p.mouse.move(400, 300); await p.waitForTimeout(550); assert.equal(Math.round(await p.evaluate(() => window.puncak)), IKON, 'terbuka padahal kursor hanya lewat');
    await p.mouse.move(40, 300); await tunggu(lebar, LEBAR); await tunggu(kata, 1); assert.equal(await isi(), x, 'isi halaman bergeser'); await p.mouse.move(180, 300); await p.waitForTimeout(250); assert.equal(await lebar(), LEBAR);
    await p.keyboard.press('Escape'); await tunggu(lebar, IKON); await p.mouse.move(500, 300); await p.mouse.move(40, 300); await tunggu(lebar, LEBAR);
    await p.mouse.click(110, 174); await p.waitForURL(/#\/rencana$/); await p.mouse.move(700, 300); await tunggu(lebar, IKON);
    // Keyboard: terbuka seketika saat fokusnya masuk, tertutup saat keluar.
    await p.evaluate(() => document.querySelector('.nav a').focus()); await p.keyboard.press('Tab'); assert.equal(await lebar(), LEBAR); assert.equal(await kata(), 1); assert.equal(await fokus(p), 'Rencana'); await p.keyboard.press('Escape'); await tunggu(lebar, IKON); await p.keyboard.press('Tab'); await tunggu(lebar, LEBAR); await p.keyboard.press('Enter'); await p.waitForURL(/#\/gym$/); await tunggu(lebar, IKON);
    // Yang bermasalah ditulis juga di kepala halaman, karena di rel katanya tersembunyi.
    const di = p.locator('.kepala .sinkron'); assert.equal(await di.isVisible(), false); await p.evaluate(async () => { const g = await import('/road-to-marathon/src/data/gudang.ts'); g.atur({ sinkron: { jenis: 'offline', menunggu: 3 } }); }); await di.waitFor(); assert.equal(await di.textContent(), 'Offline, 3 perubahan menunggu'); assert.ok(await p.locator('.nav .sinkron svg').isVisible());
    // Tanpa kursor, relnya tetap lebar dengan katanya.
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true }); await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }] }); if (await p.evaluate(() => matchMedia('(hover: none)').matches)) { assert.equal(await p.locator('.nav').evaluate((e) => e.offsetWidth), LEBAR); assert.equal(await kata(), 1); } else assert.fail('tidak bisa meniru layar tanpa kursor');
  }],
  'kaca: yang difokuskan tidak tertutup bilah, menu di atas bilah, padat kalau transparansi dikurangi': ['?hari=2027-07-04&isi=uji#/', async (p) => {
    // Turun lalu naik dengan Tab. Yang sedang difokuskan harus terlihat utuh di antara kapsul kepala dan bilah bawah.
    const tertutup = () => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || e.closest('.nav, .kepala')) return null; const r = (e.closest('label') ?? e).getBoundingClientRect(); const atas = document.querySelector('.kepala').getBoundingClientRect().bottom; const bawah = document.querySelector('.nav').getBoundingClientRect().top; return r.height < bawah - atas && (r.top < atas - 1 || r.bottom > bawah + 1) ? `${(e.ariaLabel ?? e.textContent).trim().slice(0, 20)} ${Math.round(r.top)}–${Math.round(r.bottom)}, ruangnya ${Math.round(atas)}–${Math.round(bawah)}` : ''; });
    await p.locator('.hari-judul h1').evaluate((e) => e.focus()); let dilihat = 0; for (const arah of ['Tab', 'Shift+Tab']) for (let i = 0; i < 26; i++) { await p.keyboard.press(arah); const r = await tertutup(); if (r === null) continue; dilihat++; assert.equal(r, '', arah); } assert.ok(dilihat > 30, `hanya ${dilihat} yang terlihat`);
    await p.evaluate(() => scrollTo(0, 500)); await p.waitForFunction(() => Math.round(document.querySelector('.kepala').getBoundingClientRect().top) === 12);
    // Layar rendah: menunya sampai ke bilah bawah dan harus di atasnya.
    const asal = p.viewportSize(); await p.setViewportSize({ width: 390, height: 300 }); await p.evaluate(() => scrollTo(0, 0)); await p.getByRole('button', { name: 'Menu' }).click(); assert.equal(await p.evaluate(() => { const r = document.querySelector('.menu-isi').getBoundingClientRect(); const n = document.querySelector('.nav').getBoundingClientRect(); return r.bottom > n.top && !!document.elementFromPoint(r.left + r.width / 2, Math.min(r.bottom, innerHeight) - 6).closest('.menu-isi'); }), true); await p.keyboard.press('Escape'); await p.setViewportSize(asal);
    const bahan = () => p.evaluate(() => { const n = getComputedStyle(document.querySelector('.nav')); const k = document.createElement('canvas').getContext('2d'); k.fillStyle = n.backgroundColor; k.fillRect(0, 0, 1, 1); return [n.backdropFilter !== 'none', k.getImageData(0, 0, 1, 1).data[3] === 255]; });
    assert.deepEqual(await bahan(), [true, false]); const c = await p.context().newCDPSession(p); await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] }); assert.deepEqual(await bahan(), [false, true]);
  }],
  'menu dan navigasi lewat keyboard': ['?hari=2027-01-02#/', async (p) => {
    await p.getByRole('button', { name: 'Menu' }).focus(); await p.keyboard.press('Enter'); await p.locator('.menu-isi').waitFor(); await p.keyboard.press('Escape'); assert.equal(await jum(p, '.menu-isi'), 0);
    assert.equal(await p.evaluate(() => document.activeElement?.ariaLabel), 'Menu');
    await p.getByRole('link', { name: 'Race' }).focus(); await p.keyboard.press('Enter'); await p.locator('.race-kepala').waitFor(); assert.match(await fokus(p), /Marathon/); assert.match(await p.title(), /^Race/);
    for (const r of ['#/apa', '#/rencana/2026-01-01', '#/gym/kamus/tidak-ada', '#/progres/%']) { await p.evaluate((x) => { location.hash = x; }, r); await p.locator('h1').waitFor(); }
  }],
};

const pilih = process.argv[2] && new RegExp(process.argv[2]);
const antre = Object.entries(ALUR).filter(([n]) => !pilih || pilih.test(n)); const hasil = [];
// Halaman pertama dibuka sendiri dulu, supaya Vite selesai menyiapkan modul sebelum yang lain berebut.
const pemanas = await browser.newPage(); await pemanas.goto(`${dasar}?hari=2027-01-02#/`); await pemanas.locator('.hari').waitFor(); await pemanas.close();
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let a; (a = antre.shift()); ) {
    const [nama, [url, f]] = a; const ctx = await browser.newContext({ viewport: HP, locale: 'id-ID', timezoneId: 'Asia/Jakarta', hasTouch: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(6000); const galat = []; p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => m.type() === 'error' && galat.push(m.text()));
    try { await p.goto(dasar + url); await p.locator('h1').first().waitFor(); await dimuat(p); await f(p); assert.deepEqual(galat.filter((g) => !p.abaikan?.test(g)), []); hasil.push([true, nama]); } catch (e) { hasil.push([false, nama, String(e.stack).split('\n').filter((b) => !b.includes('node_modules')).slice(0, 9).join('\n     ')]); }
    await ctx.close();
  }
}));
await browser.close(); await server.close();
for (const [ok, n, g] of hasil) console.log(ok ? '  lolos ' : '  GAGAL ', n, g ? `\n     ${g}` : '');
console.log(`${hasil.filter((h) => h[0]).length} dari ${hasil.length} alur lolos`);
process.exit(hasil.every((h) => h[0]) ? 0 : 1);
