// Tangkapan layar dengan data asli, disimpan di data-pribadi/layar/ (tidak pernah di repo), plus ukuran yang bisa diperiksa mesin.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const akar = fileURLToPath(new URL('..', import.meta.url));
const tujuan = fileURLToPath(new URL(`../data-pribadi/layar/${process.argv[2] ?? 'terbaru'}/`, import.meta.url));
mkdirSync(tujuan, { recursive: true });
const server = await createServer({ root: akar, logLevel: 'silent', server: { port: 5199, strictPort: false } });
await server.listen();
const dasar = server.resolvedUrls.local[0];

const ASLI = '?hari=2027-01-02', UJI = '?hari=2027-07-04&isi=uji';
const mulaiSet = (p) => p.getByRole('button', { name: /^Set 1 selesai$/ }).click();
const UKURAN = { 360: { width: 360, height: 640 }, 390: { width: 390, height: 844 }, 768: { width: 768, height: 1024 }, 1440: { width: 1440, height: 900 } };
const LAYAR = [
  ['hari-ini', '#/'], ['rencana', '#/rencana'], ['hari', '#/rencana/2027-07-04'], ['mingguan', '#/rencana/mingguan'], ['minggu', '#/rencana/mingguan/20'],
  ['gym', '#/gym'], ['program', '#/gym/program'], ['kamus', '#/gym/kamus'], ['gerakan', '#/gym/gerakan/leg-press'], ['sesi', '#/gym/sesi'],
  ['berat', '#/progres'], ['lari', '#/progres/lari'], ['strava', '#/progres/strava'], ['race', '#/race'], ['panduan', '#/panduan'], ['pengaturan', '#/pengaturan'],
];
// Tiap layar di keempat ukuran; temanya berselang-seling, jadi terang dan gelap sama-sama kebagian semua layar.
const ADEGAN = [
  ...LAYAR.flatMap(([nama, url], i) => Object.entries(UKURAN).map(([u, ukuran], j) => ({ nama: `${nama}-${u}-${(i + j) % 2 ? 'gelap' : 'terang'}`, ukuran, tema: (i + j) % 2 ? 'dark' : 'light', url: `${UJI}${url}`, penuh: nama !== 'sesi' && !['hari', 'minggu', 'gerakan'].includes(nama) }))),
  ...Object.values(UKURAN).slice(0, 2).flatMap((ukuran) => [
    { nama: `hari-ini-asli-${ukuran.width}`, ukuran, tema: 'light', url: `${ASLI}#/`, penuh: true },
    { nama: `istirahat-${ukuran.width}`, ukuran, tema: 'dark', url: `${ASLI}#/gym/sesi`, aksi: mulaiSet },
    { nama: `barbel-${ukuran.width}`, ukuran, tema: 'light', url: `?hari=2027-07-09#/gym/sesi`, aksi: async (p) => { for (let i = 0; i < 9; i++) await p.getByRole('button', { name: 'Tambah beban' }).click(); await p.waitForTimeout(500); } },
    { nama: `masuk-${ukuran.width}`, ukuran, tema: 'light', url: `?isi=keluar#/` },
    { nama: `kosong-${ukuran.width}`, ukuran, tema: 'dark', url: `?isi=kosong#/` },
    { nama: `ditolak-${ukuran.width}`, ukuran, tema: 'light', url: `?isi=ditolak#/` },
    { nama: `versi-baru-${ukuran.width}`, ukuran, tema: 'dark', url: `${UJI}&versi=baru#/` },
  ]),
  { nama: 'versi-baru-1440', ukuran: UKURAN[1440], tema: 'light', url: `${UJI}&versi=baru#/` },
];

const browser = await chromium.launch({ channel: 'msedge' });
const ukur = () => {
  const terlihat = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('.sr'); };
  const teks = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && terlihat(e));
  const sentuh = [...document.querySelectorAll('a,button,select,summary,label.centang,input:not([type=range]):not([type=checkbox]):not([type=radio])')].filter(terlihat).map((e) => [e, e.getBoundingClientRect()]);
  const batas = location.hash.includes('gym/sesi') && innerWidth < 1120 ? 56 : 44;
  const s = document.createElement('span'); s.style.cssText = 'position:absolute;font-weight:600;font-size:100px'; document.body.append(s);
  const lebar = [...'0123456789'].map((d) => { s.textContent = d; return s.getBoundingClientRect().width.toFixed(2); }); s.remove();
  const tumpah = teks.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).map((e) => e.textContent.slice(0, 30));
  return {
    geserHorizontal: document.documentElement.scrollWidth - document.documentElement.clientWidth, hurufTerkecil: Math.min(...teks.map((e) => parseFloat(getComputedStyle(e).fontSize))),
    sentuhKecil: sentuh.filter(([e, r]) => !e.closest('p, td, th, h2') && r.height < batas - 0.5 || r.width < Math.min(batas, 44) - 0.5).map(([e, r]) => `${(e.ariaLabel ?? e.textContent).trim().slice(0, 24)} ${r.width.toFixed(0)}×${r.height.toFixed(0)}`),
    angkaTabular: new Set(lebar).size === 1, huruf: document.fonts.check('600 16px Archivo'), tumpah,
  };
};
const potret = async (a) => {
  const ctx = await browser.newContext({ viewport: a.ukuran, colorScheme: a.tema, deviceScaleFactor: a.ukuran.width < 800 ? 2 : 1, locale: 'id-ID', timezoneId: 'Asia/Jakarta', hasTouch: a.ukuran.width < 800 });
  const p = await ctx.newPage(); const galat = [];
  p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => m.type() === 'error' && galat.push(m.text()));
  await p.goto(dasar + a.url); await p.locator('h1').first().waitFor(); await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => document.querySelector('.kepala, .gym, .pintu .tombol') && !document.querySelector('[role=status]')?.textContent.startsWith('Membuka'), null, { timeout: 8000 });
  if (a.aksi) await a.aksi(p);
  // Ukur dan potret setelah lembar atau gerak lain berhenti di tempatnya.
  await p.evaluate(() => Promise.allSettled(document.getAnimations().map((x) => x.finished)));
  const u = await p.evaluate(ukur);
  await p.screenshot({ path: `${tujuan}${a.nama}.png` });
  if (a.penuh) {
    await p.setViewportSize({ width: a.ukuran.width, height: await p.evaluate(() => document.documentElement.scrollHeight) });
    await p.screenshot({ path: `${tujuan}${a.nama}-penuh.png` });
  }
  await ctx.close();
  return { adegan: a.nama, ...u, galat };
};
// Enam halaman sekaligus: cukup cepat tanpa membuat komputer tersendat.
const pilih = process.argv[3] && new RegExp(process.argv[3]);
await potret(ADEGAN[0]);
const antre = [...ADEGAN.filter((a) => !pilih || pilih.test(a.nama)).entries()]; const hasil = [];
await Promise.all(Array.from({ length: 6 }, async () => { for (let x; (x = antre.shift()); ) hasil[x[0]] = await potret(x[1]).catch((e) => ({ adegan: x[1].nama, sentuhKecil: [], tumpah: [], galat: [String(e.message).slice(0, 200)] })); }));
await browser.close(); await server.close();
const bersih = (h) => h.geserHorizontal <= 0 && h.hurufTerkecil >= 13 && h.angkaTabular && h.huruf && !h.sentuhKecil.length && !h.tumpah.length && !h.galat.length;
console.log(`${hasil.filter(bersih).length} adegan bersih`);
for (const h of hasil.filter((h) => !bersih(h))) console.log(h.adegan.padEnd(26), `geser ${h.geserHorizontal}px, huruf min ${h.hurufTerkecil}px, tabular ${h.angkaTabular}, font ${h.huruf}`, h.sentuhKecil.length ? `\n   sentuh kecil: ${h.sentuhKecil.join('; ')}` : '', h.tumpah.length ? `\n   tumpah: ${h.tumpah.join('; ')}` : '', h.galat.length ? `\n   galat: ${h.galat.join('; ')}` : '');
console.log(`\n${hasil.length} tangkapan layar di ${tujuan}`);
