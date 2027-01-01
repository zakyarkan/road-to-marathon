// Uji sinkron di browser sungguhan (npm run uji:sinkron): SDK Firestore asli, server tiruan, beberapa perangkat sekaligus.
// Memakai data-pribadi/seed.json, jadi hanya jalan di laptop.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { rakitSeed } from '../src/data/isi.ts';
import { bukaTiruan } from './tiruan/firestore.mjs';

const akar = fileURLToPath(new URL('..', import.meta.url));
const fSeed = join(akar, 'data-pribadi', 'seed.json'); const seed = JSON.parse(readFileSync(fSeed, 'utf8'));
const tempat = mkdtempSync(join(tmpdir(), 'marathon-uji-')); const dist = join(tempat, 'a');
await build({ root: akar, mode: 'uji', logLevel: 'error', build: { outDir: dist, emptyOutDir: true } });

const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
/** GitHub Pages kecil: satu folder di bawah /road-to-marathon/. */
async function situs(folder) {
  const s = { folder, server: createServer((q, r) => {
    const f = join(s.folder, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace('/road-to-marathon/', '') || 'index.html');
    if (!existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': JENIS[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(readFileSync(f));
  }) };
  await new Promise((f) => s.server.listen(0, '127.0.0.1', f));
  s.url = `http://localhost:${s.server.address().port}/road-to-marathon/`; return s;
}
const browser = await chromium.launch({ channel: 'msedge' });
const HARI = '2027-01-05'; const UID = 'pelari'; const DOK = `marathon/${UID}/catatan/hari-${HARI}`;
const tunggu = async (f, pesan, batas = 15000) => { const akhir = Date.now() + batas; let t; for (;;) { try { t = await f(); if (t) return t; } catch (e) { t = e.message; } if (Date.now() > akhir) throw new Error(`${pesan} (terakhir: ${JSON.stringify(t)?.slice(0, 300)})`); await new Promise((r) => setTimeout(r, 60)); } };

/** Satu perangkat: konteks browser sendiri dengan penyimpanan sendiri. */
async function perangkat(s, tiruan, { uid = UID, sw = 'allow' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', serviceWorkers: sw });
  await ctx.addInitScript(([port, u]) => { if (location.hostname === 'localhost') localStorage.setItem('uji', JSON.stringify({ port, uid: u })); }, [tiruan.port, uid]);
  const p = await ctx.newPage(); p.setDefaultTimeout(12000); const galat = []; p.on('pageerror', (e) => galat.push(e.message));
  const d = {
    ctx, p, galat,
    masuk: async () => { await p.goto(s.url); await p.getByRole('button', { name: 'Masuk dengan Google' }).click(); },
    hari: async (t = HARI) => { await p.evaluate((x) => { location.hash = `#/rencana/${x}`; }, t); await p.locator('dialog[open]').waitFor(); },
    isi: async (label, n) => { const e = p.locator('dialog').getByLabel(label, { exact: true }); await e.fill(n); await e.press('Tab'); },
    nilai: (label) => p.locator('dialog').getByLabel(label, { exact: true }).inputValue(),
    status: () => p.evaluate(() => document.querySelector('.kepala .sinkron, .gym .sinkron, .pintu .sinkron')?.textContent ?? ''),
    tersinkron: () => tunggu(async () => /^Tersinkron \d\d[.:]\d\d$/.test(await d.status()) || d.status(), 'belum tersinkron').then(async () => tunggu(async () => /^Tersinkron/.test(await d.status()), 'belum tersinkron', 20000)),
    swSiap: () => p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise((f) => setTimeout(f, 300)))),
    antre: () => p.evaluate((u) => localStorage.getItem(`marathon-antre:${u}`) ?? '{}', uid),
  };
  return d;
}
const impor = async (d) => { await d.p.getByText('Rencanamu belum ada').waitFor(); await d.p.locator('input[type=file]').setInputFiles(fSeed); await d.p.getByRole('button', { name: 'Impor isi rencana' }).click(); await d.p.locator('.hari').waitFor(); };
/** Server yang sudah berisi rencana, tanpa lewat layar impor. */
let isiSiap = null;
const berisi = async (s) => {
  const t = await bukaTiruan(); const d = await perangkat(s, t);
  if (!isiSiap) { await d.masuk(); await impor(d); await d.tersinkron(); isiSiap = t.semua(); } else for (const [j, o] of Object.entries(isiSiap)) { const { diubah: _, ...x } = o; t.tulis(j, x); }
  if (!(await d.p.locator('.hari').count())) { await d.masuk(); await d.p.locator('.hari').waitFor(); await d.tersinkron(); }
  return [t, d];
};

const SKENARIO = {
  async 'impor utuh, perangkat kedua langsung ikut, berat awal sekali saja'(s) {
    const t = await bukaTiruan(); const a = await perangkat(s, t); await a.masuk(); await impor(a); await a.tersinkron();
    const semua = t.semua(); const isi = Object.fromEntries(Object.entries(semua).filter(([j]) => j.includes('/isi/')).map(([j, d]) => [j.split('/').at(-1), d]));
    assert.deepEqual(rakitSeed(isi.meta, isi), seed); assert.equal(Object.keys(isi).length, isi.meta.bagian.length + 1);
    await tunggu(() => t.isi(`marathon/${UID}/catatan/minggu-00`)?.berat === seed.awal.mingguan['00'].berat, 'berat awal tidak tertulis');
    const b = await perangkat(s, t); await b.masuk(); await b.p.locator('.hari').waitFor(); await b.tersinkron();
    // Impor ulang dengan isi baru: catatan tidak disentuh, perangkat lain memperbarui dirinya.
    t.tulis(`marathon/${UID}/catatan/minggu-00`, { berat: 60 }); const baru = structuredClone(seed); baru.versi = 'baru'; baru.rencana[4].sesi = 'Sesi versi baru';
    await a.p.evaluate(() => { location.hash = '#/pengaturan'; }); await a.p.getByRole('button', { name: 'Impor ulang' }).click();
    await a.p.locator('input[type=file]').last().setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(baru)) }); await a.p.getByRole('button', { name: 'Impor isi rencana' }).click(); await a.p.getByRole('button', { name: 'Impor ulang' }).waitFor();
    await b.hari(); await b.p.getByRole('heading', { name: 'Sesi versi baru' }).waitFor(); assert.equal(t.isi(`marathon/${UID}/catatan/minggu-00`).berat, 60);
    return [t, a, b];
  },
  async 'dua perangkat, kolom berbeda, hari yang sama: online, lalu satu offline dan dimuat ulang'(s) {
    const [t, a] = await berisi(s); const b = await perangkat(s, t); await b.masuk(); await b.p.locator('.hari').waitFor(); await b.tersinkron(); await a.swSiap();
    await a.hari(); await b.hari(); await Promise.all([a.isi('Km', '4,2'), b.isi('HR rata-rata', '149')]);
    await tunggu(async () => (await b.nilai('Km')) === '4,2' && (await a.nilai('HR rata-rata')) === '149', 'perubahan online tidak saling sampai');
    await a.ctx.setOffline(true); await a.isi('Durasi', '36:30'); await a.isi('RPE, 1–10', '3'); await a.p.locator('dialog').getByLabel('Lari selesai').check();
    await tunggu(async () => (await a.status()) === 'Offline, 3 perubahan menunggu', 'hitungan offline salah');
    await b.isi('Nyeri, 0–10', '2'); await tunggu(() => t.isi(DOK)?.nyeri === 2, 'B tidak sampai'); assert.equal(t.isi(DOK).durasiDetik, undefined);
    await a.p.reload(); await a.p.locator('dialog[open]').waitFor(); // Antreannya sendiri langsung ada. Yang sudah sampai server dibaca dari simpanan lokal, jadi boleh menyusul sebentar.
    assert.deepEqual([await a.nilai('Durasi'), await a.nilai('RPE, 1–10')], ['36:30', '3']); await tunggu(async () => (await a.nilai('Km')) === '4,2', 'Km hilang setelah dimuat ulang tanpa sinyal');
    await tunggu(async () => (await a.status()) === 'Offline, 3 perubahan menunggu', 'hitungan hilang setelah muat ulang');
    await a.ctx.setOffline(false); await tunggu(() => t.isi(DOK)?.durasiDetik === 2190, 'tulisan offline tidak sampai', 25000); await a.tersinkron();
    const { diubah: _, ...d } = t.isi(DOK); assert.deepEqual(d, { km: 4.2, hr: 149, durasiDetik: 2190, rpe: 3, lari: true, nyeri: 2 });
    await tunggu(async () => (await b.nilai('Durasi')) === '36:30' && (await a.nilai('Nyeri, 0–10')) === '2', 'layar tidak sama'); assert.equal(await a.antre(), '{}');
    return [t, a, b];
  },
  async 'dua-duanya offline, kolom bersarang di gerakan yang sama, mengosongkan isian, kolom sama yang terakhir menang'(s) {
    const [t, a] = await berisi(s); const b = await perangkat(s, t); await b.masuk(); await b.p.locator('.hari').waitFor(); await b.tersinkron();
    const sesi = '2027-01-02'; const dok = `marathon/${UID}/catatan/hari-${sesi}`;
    for (const d of [a, b]) { await d.p.evaluate((x) => { location.hash = `#/gym/sesi/${x}/1`; }, sesi); await d.p.locator('.gym h1').waitFor(); await d.ctx.setOffline(true); }
    await a.p.getByRole('button', { name: 'Set 1 selesai' }).click(); await b.p.getByRole('button', { name: 'Cara' }).click(); await b.p.getByLabel('Catatan untuk gerakan ini').fill('uji'); await b.p.keyboard.press('Tab');
    await a.ctx.setOffline(false); await b.ctx.setOffline(false);
    const g = await tunggu(() => { const x = Object.values(t.isi(dok)?.gerakan ?? {})[0]; return x?.rep && x?.catatan && x; }, 'salah satu hilang', 30000); assert.equal(g.catatan, 'uji'); assert.equal(typeof g.rep[0], 'number'); assert.equal(g.rep[1], null);
    await Promise.all([a.tersinkron(), b.tersinkron()]); await a.hari(); await b.hari();
    await a.isi('Km', '5'); await tunggu(async () => (await b.nilai('Km')) === '5', 'Km tidak sampai'); await b.isi('Km', '6'); await tunggu(async () => (await a.nilai('Km')) === '6', 'yang terakhir tidak menang');
    await a.isi('Km', ''); await tunggu(() => t.isi(DOK) && !('km' in t.isi(DOK)), 'kolom tidak terhapus'); await tunggu(async () => (await b.nilai('Km')) === '', 'kosong tidak sampai');
    return [t, a, b];
  },
  async 'server menolak: ketikan tetap ada, lalu terkirim setelah aturan benar'(s) {
    const [t, a] = await berisi(s); await a.hari(); t.aturan(() => false);
    await a.isi('Km', '7'); await tunggu(async () => (await a.status()) === 'Server menolak akun ini', 'status tidak jujur'); await a.p.waitForTimeout(500); assert.equal(await a.nilai('Km'), '7');
    await a.p.reload(); await a.p.locator('dialog[open]').waitFor(); await tunggu(async () => (await a.status()) === 'Server menolak akun ini', 'status setelah muat ulang'); assert.equal(await a.nilai('Km'), '7'); assert.equal(t.isi(DOK), undefined);
    t.aturan(() => true); await a.p.evaluate(() => { location.hash = '#/pengaturan'; }); await a.p.getByRole('button', { name: 'Coba lagi' }).click(); await tunggu(() => t.isi(DOK)?.km === 7, 'tidak dikirim ulang'); await a.tersinkron(); assert.equal(await a.antre(), '{}');
    return [t, a];
  },
  async 'tombol masuk ditekan sebelum Firebase termuat'(s) {
    const t = await bukaTiruan(); const a = await perangkat(s, t, { sw: 'block' }); await a.ctx.route('**/awan-uji*.js', async (r) => { await new Promise((f) => setTimeout(f, 900)); await r.continue(); });
    await a.masuk(); await a.p.getByRole('button', { name: 'Menunggu Google…' }).waitFor(); await a.p.getByText('Rencanamu belum ada').waitFor(); return [t, a];
  },
  async 'akun lain ditolak sejak awal dan tidak melihat apa pun'(s) {
    const t = await bukaTiruan({ boleh: () => false }); const a = await perangkat(s, t, { uid: 'orang-lain' }); await a.masuk();
    await a.p.getByRole('heading', { name: 'Server menolak akun ini' }).waitFor(); assert.equal(await a.p.locator('.nav, .hari, input').count(), 0);
    t.aturan(() => true); await a.p.getByRole('button', { name: 'Coba lagi' }).click(); await a.p.getByText('Rencanamu belum ada').waitFor(); return [t, a];
  },
  async 'sinyal ada tapi mati: terbuka cepat, diisi sebelum Firebase siap, tidak kalah dari perangkat lain'(s) {
    const [t, a0] = await berisi(s); await a0.ctx.close(); const a = await perangkat(s, t, { sw: 'block' }); await a.masuk(); await a.p.locator('.hari').waitFor(); await a.tersinkron(); await a.p.waitForTimeout(1200);
    let lepas; const tahan = new Promise((f) => { lepas = f; }); await a.ctx.route('**/awan-uji*.js', async (r) => { await tahan; await r.continue(); }); t.hidup(null);
    const mulai = Date.now(); await a.p.goto('about:blank'); await a.p.goto(`${s.url}#/rencana/${HARI}`); await a.p.locator('dialog[open]').waitFor(); const buka = Date.now() - mulai; assert.ok(buka < 3000, `terbuka ${buka} ms`);
    await a.isi('Km', '8'); await a.p.waitForTimeout(50); t.hidup(true); t.tulis(DOK, { hr: 140 }); lepas();
    await tunggu(() => t.isi(DOK)?.km === 8, 'isian sebelum Firebase siap hilang'); assert.equal(t.isi(DOK).hr, 140); await a.tersinkron();
    t.hidup(null); await a.isi('RPE, 1–10', '4'); await tunggu(async () => (await a.status()) === 'Offline, 1 perubahan menunggu', 'sinyal mati tidak ketahuan', 20000);
    return [t, a];
  },
  async 'hemat kuota dan dua tab'(s) {
    const [t, a] = await berisi(s); await a.swSiap(); await a.hari(); await a.isi('Km', '4'); await a.tersinkron(); await a.p.waitForTimeout(1000);
    for (let i = 1; i <= 60; i++) t.tulis(`marathon/${UID}/catatan/hari-2027-0${3 + (i % 5)}-${String((i % 28) + 1).padStart(2, '0')}`, { km: i });
    await a.tersinkron(); await a.p.waitForTimeout(1000); const sebelum = t.hitung.baca; const tulis = t.hitung.tulis;
    await a.p.reload(); await a.p.locator('dialog[open]').waitFor(); await a.tersinkron(); const buka = t.hitung.baca - sebelum;
    // Yang berubah 10 menit terakhir ikut lagi (60-an), isi rencana tidak: 39 dokumen itu akan kelihatan di sini.
    assert.ok(buka <= 65, `sekali buka membaca ${buka} dokumen`); assert.equal(t.hitung.tulis, tulis);
    const p2 = await a.ctx.newPage(); await p2.goto(`${s.url}#/rencana/${HARI}`); const hr = p2.locator('dialog').getByLabel('HR rata-rata', { exact: true }); await hr.fill('151'); await hr.press('Tab');
    await tunggu(async () => (await a.nilai('HR rata-rata')) === '151', 'tab lain tidak ikut'); await tunggu(() => t.isi(DOK)?.hr === 151 && t.isi(DOK)?.km === 4, 'tulisan tab kedua'); await a.tersinkron(); await tunggu(async () => (await a.antre()) === '{}', 'antrean tidak kosong');
    return [t, a];
  },
  async 'versi baru: diberi tahu, ketikan selamat, lalu dipakai'(s0) {
    const s = await situs(join(tempat, 'b')); cpSync(dist, s.folder, { recursive: true });
    const [t, a] = await berisi(s); await a.swSiap(); await a.p.reload(); await a.p.locator('.hari').waitFor(); assert.equal(await a.p.getByText('Versi baru tersedia').count(), 0);
    const html = readFileSync(join(s.folder, 'index.html'), 'utf8').replace('<div id="akar">', '<div id="akar" data-versi="2">'); writeFileSync(join(s.folder, 'index.html'), html);
    const sw = readFileSync(join(s.folder, 'sw.js'), 'utf8'); const lama = /\{url:"index\.html",revision:"(\w+)"\}|\{revision:"(\w+)",url:"index\.html"\}/.exec(sw); assert.ok(lama, 'index.html tidak ada di daftar simpan'); writeFileSync(join(s.folder, 'sw.js'), sw.replace(lama[1] ?? lama[2], '0'.repeat(32)));
    await a.p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update())); await a.p.getByText('Versi baru tersedia').waitFor(); assert.equal(await a.p.locator('[data-versi]').count(), 0);
    await a.hari(); await a.p.locator('dialog').getByLabel('Km', { exact: true }).fill('9'); await a.p.evaluate(() => { [...document.querySelectorAll('button')].find((b) => b.textContent === 'Muat ulang').click(); });
    await a.p.locator('[data-versi="2"]').waitFor({ state: 'attached' }); await a.p.locator('dialog[open]').waitFor(); await tunggu(async () => (await a.nilai('Km')) === '9', 'ketikan terakhir tidak tampil'); await tunggu(() => t.isi(DOK)?.km === 9, 'ketikan terakhir hilang'); void s0; s.server.close();
    return [t, a];
  },
};

const pilih = process.argv[2] && new RegExp(process.argv[2]); const utama = await situs(dist); const hasil = [];
const antre = Object.entries(SKENARIO).filter(([n]) => !pilih || pilih.test(n));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let x; (x = antre.shift()); ) {
    const mulai = Date.now();
    try { const [t, ...d] = await x[1](utama); assert.deepEqual(d.flatMap((a) => a.galat), []); assert.deepEqual([...t.diluar], [], 'ada permintaan di luar marathon'); await Promise.all(d.map((a) => a.ctx.close())); await t.tutup(); hasil.push([true, x[0], Date.now() - mulai]); }
    catch (e) { hasil.push([false, x[0], Date.now() - mulai, String(e.stack).split('\n').filter((b) => !b.includes('node_modules')).slice(0, 10).join('\n     ')]); }
  }
}));
await browser.close(); utama.server.close(); rmSync(tempat, { recursive: true, force: true }); void readdirSync;
for (const [ok, n, ms, g] of hasil) console.log(ok ? '  lolos ' : '  GAGAL ', n, `(${(ms / 1000).toFixed(1)} dtk)`, g ? `\n     ${g}` : '');
console.log(`${hasil.filter((h) => h[0]).length} dari ${hasil.length} skenario lolos`);
process.exit(hasil.every((h) => h[0]) ? 0 : 1);
