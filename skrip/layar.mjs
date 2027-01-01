// Tangkapan layar dengan data asli, disimpan di data-pribadi/layar/ (tidak pernah di repo), plus ukuran yang bisa diperiksa mesin.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const akar = fileURLToPath(new URL('..', import.meta.url));
const tujuan = fileURLToPath(new URL(`../data-pribadi/layar/${process.argv[2] ?? 'tahap-2'}/`, import.meta.url));
mkdirSync(tujuan, { recursive: true });
const server = await createServer({ root: akar, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const dasar = server.resolvedUrls.local[0];

const HP = { width: 390, height: 844 }, DESKTOP = { width: 1440, height: 900 };
const ASLI = '?hari=2027-01-02', UJI = '?hari=2027-07-04&isi=uji';
const mulaiSet = (p) => p.getByRole('button', { name: /^Set 1 selesai$/ }).click();
const ADEGAN = [
  ...[['390', HP], ['1440', DESKTOP]].flatMap(([u, ukuran]) => ['light', 'dark'].flatMap((tema) => {
    const t = tema === 'light' ? 'terang' : 'gelap';
    return [
      { nama: `hari-ini-${u}-${t}`, ukuran, tema, url: `${ASLI}#/`, penuh: true },
      { nama: `gym-${u}-${t}`, ukuran, tema, url: `${ASLI}#/gym/sesi` },
    ];
  })),
  { nama: 'contoh-juli-390-terang', ukuran: HP, tema: 'light', url: `${UJI}#/`, penuh: true },
  { nama: 'contoh-juli-1440-gelap', ukuran: DESKTOP, tema: 'dark', url: `${UJI}#/`, penuh: true },
  { nama: 'gym-istirahat-390-gelap', ukuran: HP, tema: 'dark', url: `${ASLI}#/gym/sesi`, aksi: mulaiSet },
  { nama: 'gym-juli-390-terang', ukuran: HP, tema: 'light', url: `${UJI}#/gym/sesi` },
  { nama: 'cek-360-hari-ini', ukuran: { width: 360, height: 640 }, tema: 'light', url: `${UJI}#/`, penuh: true },
  { nama: 'cek-360-gym', ukuran: { width: 360, height: 640 }, tema: 'light', url: `${ASLI}#/gym/sesi` },
  { nama: 'cek-768-hari-ini', ukuran: { width: 768, height: 1024 }, tema: 'light', url: `${ASLI}#/`, penuh: true },
];

const browser = await chromium.launch({ channel: 'msedge' });
const ukur = () => {
  const terlihat = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('.sr'); };
  const teks = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && terlihat(e));
  const sentuh = [...document.querySelectorAll('a,button,label.centang,input:not([type=range]):not([type=checkbox])')].filter(terlihat).map((e) => [e, e.getBoundingClientRect()]);
  const batas = location.hash.includes('gym/sesi') && innerWidth < 1120 ? 56 : 44;
  const s = document.createElement('span'); s.style.cssText = 'position:absolute;font-weight:600;font-size:100px'; document.body.append(s);
  const lebar = [...'0123456789'].map((d) => { s.textContent = d; return s.getBoundingClientRect().width.toFixed(2); }); s.remove();
  const tumpah = teks.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).map((e) => e.textContent.slice(0, 30));
  return {
    geserHorizontal: document.documentElement.scrollWidth - innerWidth, hurufTerkecil: Math.min(...teks.map((e) => parseFloat(getComputedStyle(e).fontSize))),
    sentuhKecil: sentuh.filter(([, r]) => r.height < batas - 0.5 || r.width < Math.min(batas, 44) - 0.5).map(([e, r]) => `${(e.ariaLabel ?? e.textContent).trim().slice(0, 24)} ${r.width.toFixed(0)}×${r.height.toFixed(0)}`),
    angkaTabular: new Set(lebar).size === 1, huruf: document.fonts.check('600 16px Archivo'), tumpah,
  };
};
const hasil = await Promise.all(ADEGAN.map(async (a) => {
  const ctx = await browser.newContext({ viewport: a.ukuran, colorScheme: a.tema, deviceScaleFactor: a.ukuran.width < 800 ? 2 : 1, locale: 'id-ID', timezoneId: 'Asia/Jakarta', hasTouch: a.ukuran.width < 800 });
  const p = await ctx.newPage(); const galat = [];
  p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => m.type() === 'error' && galat.push(m.text()));
  await p.goto(dasar + a.url); await p.locator('h1').first().waitFor(); await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => document.querySelector('.hari, .gym'), null, { timeout: 15000 });
  if (a.aksi) await a.aksi(p);
  const u = await p.evaluate(ukur);
  await p.screenshot({ path: `${tujuan}${a.nama}.png` });
  if (a.penuh) {
    await p.setViewportSize({ width: a.ukuran.width, height: await p.evaluate(() => document.documentElement.scrollHeight) });
    await p.screenshot({ path: `${tujuan}${a.nama}-penuh.png` });
  }
  await ctx.close();
  return { adegan: a.nama, ...u, galat };
}));
await browser.close(); await server.close();
for (const h of hasil) console.log(h.adegan.padEnd(26), `geser ${h.geserHorizontal}px, huruf min ${h.hurufTerkecil}px, tabular ${h.angkaTabular}, font ${h.huruf}`, h.sentuhKecil.length ? `\n   sentuh kecil: ${h.sentuhKecil.join('; ')}` : '', h.tumpah.length ? `\n   tumpah: ${h.tumpah.join('; ')}` : '', h.galat.length ? `\n   galat: ${h.galat.join('; ')}` : '');
console.log(`\n${hasil.length} tangkapan layar di ${tujuan}`);
