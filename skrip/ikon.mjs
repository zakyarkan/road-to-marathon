// Ikon aplikasi: bukit lari dengan puncak dan satu titik. Warnanya dibaca dari token.css, bukan ditulis di sini.
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const css = readFileSync(new URL('../src/gaya/token.css', import.meta.url), 'utf8');
const gelap = (n) => css.match(new RegExp(`--${n}:\\s*light-dark\\([^,]+,([^)]+)\\)`))[1].trim();
const terang = (n) => css.match(new RegExp(`--${n}:\\s*light-dark\\(([^,]+),`))[1].trim();
const tujuan = fileURLToPath(new URL('../public/', import.meta.url));
mkdirSync(tujuan, { recursive: true });
// `muat` mengecilkan gambar supaya aman dipotong lingkaran di Android.
const svg = (muat) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${terang('biru')}"/>
<g transform="translate(50 50) scale(${muat}) translate(-50 -50)" fill="${terang('di-atas-biru')}"><path d="M8 78C16 70 20 58 27 56S36 64 41 60 50 42 56 42s6 10 11 6S74 22 79 22s8 56 13 56Z"/></g>
<rect x="0" y="${50 + 27.4 * muat}" width="100" height="${2.2 * muat}" fill="${terang('di-atas-biru')}"/></svg>`;
const browser = await chromium.launch({ channel: 'msedge' });
await Promise.all([['ikon-192', 192, 0.86], ['ikon-512', 512, 0.86], ['ikon-maskable-512', 512, 0.64], ['apple-touch-icon', 180, 0.8], ['favicon', 48, 0.96]].map(async ([nama, u, muat]) => {
  const p = await browser.newPage({ viewport: { width: u, height: u } });
  await p.setContent(`<style>body{margin:0;background:${gelap('latar')}}svg{display:block;width:100vw}</style>${svg(muat)}`);
  await p.screenshot({ path: `${tujuan}${nama}.png` });
}));
await browser.close();
console.log('Ikon selesai.');
