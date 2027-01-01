// Menjaga wilayah skill: warna hanya di token.css, easing/durasi/keyframes hanya di gerak.css.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('..', import.meta.url));
const WARNA = [/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi, /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/gi];
const GERAK = [/cubic-bezier\(/gi, /@keyframes\b/gi];
const DURASI_CSS = /(?<![\w.#-])(?:\d+\.?\d*|\.\d+)m?s\b/gi;
const DURASI_KODE = /(?:transition|animation)[^;\n]*?(?<![\w.#-])(?:\d+\.?\d*|\.\d+)m?s\b/gi;

const berkas = [
  ...readdirSync(join(akar, 'src'), { recursive: true }).map((f) => join('src', f)),
  'index.html',
  'vite.config.ts',
].filter((f) => /\.(css|tsx?|jsx?|html|svg)$/.test(f));

const tanpaKomentar = (isi) => isi.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const temuan = [];

for (const f of berkas) {
  const nama = relative('.', f).split(sep).join('/');
  const isi = tanpaKomentar(readFileSync(join(akar, f), 'utf8'));
  const css = nama.endsWith('.css');
  const aturan = [];
  if (nama !== 'src/gaya/token.css') aturan.push(...WARNA.map((r) => ['warna di luar token.css', r]));
  if (nama !== 'src/gaya/gerak.css') {
    aturan.push(...GERAK.map((r) => ['gerak di luar gerak.css', r]));
    aturan.push(['durasi di luar gerak.css', css ? DURASI_CSS : DURASI_KODE]);
  }
  isi.split('\n').forEach((baris, i) => {
    for (const [sebab, pola] of aturan)
      for (const m of baris.matchAll(pola)) temuan.push(`${nama}:${i + 1}  ${sebab}: ${m[0].trim()}`);
  });
}

if (temuan.length) {
  console.error(`cek:batas GAGAL, ${temuan.length} temuan:\n` + temuan.join('\n'));
  process.exit(1);
}
console.log(`cek:batas lolos (${berkas.length} berkas).`);
