// Membentuk tubuh peraga dari otot-ototnya, lalu menyimpannya ke src/aset/tubuh.bin (npm run tubuh).
// Tiap otot adalah kumparan di sepanjang garis lengkung. Semuanya dilebur, dijadikan jaring, disederhanakan, dan diberi bobot tulang.
import { mkdirSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { OTOT, SENDI, SISI, TENGAH, type Otot, type Titik } from '../src/komponen/peraga/otot.ts';

type Kelompok = 'badan' | 'kepala' | 'lengan' | 'kaki';
interface Bentuk { otot: number; kelompok: Kelompok; k: number; jarak: (x: number, y: number, z: number) => number; kurang?: boolean; pusat: Titik; luas: number }
const bentuk: Bentuk[] = [];

/** Kumparan lewat titik awal, tengah, dan akhir. `pipih` memipihkannya ke arah `n`. */
function kumparan(otot: Otot, kelompok: Kelompok, titik: Titik[], jari: number[], { pipih = 1, n = [0, 0, 1] as Titik, k = 0.01, kurang = false } = {}) {
  const pn = Math.hypot(...n); const [nx, ny, nz] = n.map((v) => v / pn) as Titik;
  // Otot yang lebar dan pipih butuh ruas lebih rapat, supaya permukaannya tidak berundak.
  const ruas = titik.length === 2 ? 1 : pipih < 0.63 ? 48 : 16; const p: number[][] = []; const r: number[] = [];
  const [a, b] = [titik[0]!, titik.at(-1)!]; const t3 = titik.length === 3 ? titik[1]! : null;
  for (let i = 0; i <= ruas; i++) {
    const t = i / ruas; const u = 1 - t;
    const lewat = (s: number, m: number, e: number) => u * u * s + 2 * u * t * (2 * m - (s + e) / 2) + t * t * e;
    p.push([0, 1, 2].map((j) => (t3 ? lewat(a[j]!, t3[j]!, b[j]!) : a[j]! * u + b[j]! * t)));
    r.push(t3 ? lewat(jari[0]!, jari[1]!, jari[2]!) : jari[0]! * u + jari[1]! * t);
  }
  const data = p.slice(1).map((q, i) => { const s = p[i]!; const d = [q[0]! - s[0]!, q[1]! - s[1]!, q[2]! - s[2]!]; return [s[0]!, s[1]!, s[2]!, d[0]!, d[1]!, d[2]!, 1 / Math.max(1e-9, d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2), r[i]!, r[i + 1]! - r[i]!]; });
  const pusat = [0, 1, 2].map((j) => p.reduce((t, v) => t + v[j]!, 0) / p.length) as Titik;
  bentuk.push({
    otot: OTOT.indexOf(otot), kelompok, k, kurang, pusat, luas: Math.max(...p.map((v, i) => Math.hypot(v[0]! - pusat[0], v[1]! - pusat[1], v[2]! - pusat[2]) + r[i]!)),
    jarak(x, y, z) {
      let min = 9;
      for (const s of data) {
        let [dx, dy, dz] = [x - s[0]!, y - s[1]!, z - s[2]!];
        let t = (dx * s[3]! + dy * s[4]! + dz * s[5]!) * s[6]!; const landai1 = s[8]! * Math.sqrt(s[6]!);
        // Yang dicari titik terdekat ke kerucut, bukan ke sumbunya. Tanpa ini ujung ototnya bergerigi.
        t += landai1 * Math.sqrt(s[6]!) * Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - (t * t) / s[6]!) / Math.max(0.2, 1 - landai1 * landai1));
        t = Math.min(1, Math.max(0, t));
        dx -= s[3]! * t; dy -= s[4]! * t; dz -= s[5]! * t;
        const e = dx * nx + dy * ny + dz * nz; const q = dx * dx + dy * dy + dz * dz - e * e;
        const pj = Math.sqrt(q + (e / pipih) ** 2); const landai = pj > 1e-6 ? Math.sqrt(q + (e / pipih ** 2) ** 2) / pj : 1;
        min = Math.min(min, (pj - s[7]! - s[8]! * t) / landai);
      }
      return min;
    },
  });
}
const bola = (otot: Otot, kelompok: Kelompok, c: Titik, r: Titik, { k = 0.01, kurang = false } = {}) => bentuk.push({
  otot: OTOT.indexOf(otot), kelompok, k, kurang, pusat: c, luas: Math.max(...r),
  jarak(x, y, z) { const [a, b, d] = [x - c[0], y - c[1], z - c[2]]; const k0 = Math.hypot(a / r[0], b / r[1], d / r[2]); const k1 = Math.hypot(a / r[0] ** 2, b / r[1] ** 2, d / r[2] ** 2); return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; },
});

// ── Badan ────────────────────────────────────────────────
bola('dasar', 'badan', [0, 1.28, -0.008], [0.146, 0.2, 0.1], { k: 0.03 });
bola('dasar', 'badan', [0, 1.08, 0], [0.122, 0.17, 0.083], { k: 0.04 });
bola('dasar', 'badan', [0, 0.965, -0.004], [0.147, 0.1, 0.092], { k: 0.04 });
kumparan('dasar', 'badan', [[0, 1.42, -0.025], [0.17, 1.45, -0.02]], [0.056, 0.045], { k: 0.03 });
kumparan('dasar', 'badan', [[0.012, 1.445, 0.045], [0.165, 1.487, 0.005]], [0.011, 0.01], { k: 0.014 });
bola('dasar', 'badan', [0, 0.9, 0.035], [0.05, 0.05, 0.052], { k: 0.03 });
kumparan('dada', 'badan', [[0.03, 1.292, 0.082], [0.1, 1.318, 0.088], [0.208, 1.395, 0.03]], [0.05, 0.064, 0.026], { pipih: 0.52, n: [0.35, 0.05, 1], k: 0.008 });
kumparan('dada atas', 'badan', [[0.022, 1.385, 0.068], [0.095, 1.395, 0.07], [0.2, 1.425, 0.028]], [0.034, 0.042, 0.022], { pipih: 0.55, n: [0.35, 0.3, 1], k: 0.008 });
for (const [y, z, ry] of [[1.214, 0.072, 0.036], [1.148, 0.072, 0.037], [1.08, 0.069, 0.037]] as const) bola('perut', 'badan', [0.034, y, z], [0.039, ry, 0.0265], { k: 0.009 });
kumparan('perut', 'badan', [[0.034, 1.03, 0.07], [0.031, 0.975, 0.07], [0.018, 0.915, 0.064]], [0.034, 0.034, 0.016], { pipih: 0.68, k: 0.012 });
kumparan('perut samping', 'badan', [[0.122, 1.19, 0.022], [0.118, 1.095, 0.024], [0.112, 1.0, 0.04]], [0.03, 0.05, 0.03], { pipih: 0.6, n: [1, 0, 0.5], k: 0.01 });
for (const [y, z] of [[1.262, 0.05], [1.226, 0.052], [1.19, 0.055]] as const) kumparan('perut samping', 'badan', [[0.14, y + 0.016, z - 0.05], [0.127, y - 0.01, z]], [0.0165, 0.013], { k: 0.012 });
kumparan('punggung lebar', 'badan', [[0.19, 1.395, -0.048], [0.15, 1.27, -0.062], [0.05, 1.07, -0.07]], [0.03, 0.062, 0.022], { pipih: 0.62, n: [0.6, 0, -1], k: 0.01 });
kumparan('punggung tengah', 'badan', [[0.05, 1.335, -0.098], [0.115, 1.352, -0.094], [0.19, 1.408, -0.05]], [0.026, 0.037, 0.02], { pipih: 0.6, n: [0.3, 0, -1], k: 0.007 });
kumparan('punggung tengah', 'badan', [[0.018, 1.435, -0.088], [0.075, 1.425, -0.096], [0.15, 1.45, -0.07]], [0.032, 0.038, 0.018], { pipih: 0.55, n: [0.15, 0, -1], k: 0.007 });
kumparan('punggung tengah', 'badan', [[0.03, 1.375, -0.1], [0.026, 1.27, -0.103], [0.012, 1.17, -0.088]], [0.03, 0.026, 0.01], { pipih: 0.6, k: 0.007 });
kumparan('pundak', 'badan', [[0.028, 1.575, -0.042], [0.072, 1.506, -0.036], [0.168, 1.484, -0.026]], [0.022, 0.041, 0.017], { k: 0.014 });
kumparan('punggung bawah', 'badan', [[0.034, 1.2, -0.09], [0.035, 1.08, -0.076], [0.03, 0.99, -0.082]], [0.022, 0.031, 0.02], { pipih: 0.8, k: 0.008 });
kumparan('bokong', 'badan', [[0.045, 1.01, -0.07], [0.086, 0.94, -0.082], [0.138, 0.865, -0.042]], [0.038, 0.071, 0.03], { pipih: 0.88, n: [0.2, 0, -1], k: 0.01 });
kumparan('pinggul', 'badan', [[0.1, 1.035, -0.028], [0.129, 0.985, -0.026], [0.148, 0.905, -0.012]], [0.026, 0.041, 0.022], { pipih: 0.75, n: [1, 0, 0], k: 0.01 });
kumparan('pinggul', 'badan', [[0.112, 1.015, 0.035], [0.134, 0.955, 0.04], [0.155, 0.86, 0.022]], [0.014, 0.025, 0.012], { k: 0.014 });
// ── Kepala ───────────────────────────────────────────────
kumparan('dasar', 'kepala', [[0, 1.45, -0.03], [0, 1.61, -0.002]], [0.058, 0.05], { k: 0.02 });
kumparan('leher', 'kepala', [[0.05, 1.628, -0.018], [0.036, 1.55, 0.016], [0.012, 1.462, 0.043]], [0.012, 0.0165, 0.009], { k: 0.008 });
bola('dasar', 'kepala', [0, 1.713, -0.008], [0.073, 0.088, 0.092], { k: 0.02 });
kumparan('dasar', 'kepala', [[0, 1.672, 0.036], [0, 1.603, 0.063]], [0.05, 0.022], { k: 0.022 });
kumparan('dasar', 'kepala', [[0.052, 1.652, 0.002], [0.014, 1.597, 0.062]], [0.018, 0.016], { k: 0.03 });
bola('dasar', 'kepala', [0.042, 1.672, 0.05], [0.019, 0.014, 0.019], { k: 0.02 });
bola('dasar', 'kepala', [0.036, 1.642, 0.032], [0.027, 0.034, 0.034], { k: 0.02 });
kumparan('dasar', 'kepala', [[0.008, 1.712, 0.082], [0.045, 1.714, 0.064]], [0.0085, 0.007], { k: 0.014 });
bola('dasar', 'kepala', [0.029, 1.697, 0.089], [0.016, 0.0095, 0.016], { k: 0.01, kurang: true });
bola('dasar', 'kepala', [0.029, 1.696, 0.07], [0.0125, 0.0085, 0.0125], { k: 0.003 });
kumparan('dasar', 'kepala', [[0, 1.704, 0.086], [0, 1.668, 0.106]], [0.0065, 0.0095], { k: 0.009 });
bola('dasar', 'kepala', [0.01, 1.664, 0.094], [0.008, 0.006, 0.01], { k: 0.006 });
kumparan('dasar', 'kepala', [[0, 1.642, 0.086], [0.019, 1.64, 0.077]], [0.006, 0.0035], { k: 0.005 });
kumparan('dasar', 'kepala', [[0, 1.632, 0.085], [0.016, 1.633, 0.077]], [0.0065, 0.004], { k: 0.005 });
kumparan('dasar', 'kepala', [[0.073, 1.7, -0.01], [0.078, 1.688, -0.018], [0.07, 1.662, -0.006]], [0.008, 0.013, 0.007], { pipih: 0.55, n: [1, 0, 0.35], k: 0.005 });
bola('dasar', 'kepala', [0, 1.727, -0.018], [0.0765, 0.082, 0.09], { k: 0.012 });
for (const b of bentuk) if (b.kelompok === 'kepala' && b.pusat[1] > 1.58) { const asli = b.jarak; b.jarak = (x, y, z) => asli(x, y + 0.02, z); b.pusat = [b.pusat[0], b.pusat[1] - 0.02, b.pusat[2]]; }
// ── Lengan: t sepanjang lengan dari bahu, l ke arah luar, z ke depan ──
const q = Math.SQRT1_2; const L = (t: number, l: number, z: number): Titik => [0.19 + q * (t + l), 1.455 + q * (l - t), -0.015 + z];
kumparan('dasar', 'lengan', [SENDI.bahu, SENDI.siku], [0.042, 0.034], { k: 0.015 });
kumparan('dasar', 'lengan', [SENDI.siku, SENDI.pergelangan], [0.033, 0.0235], { k: 0.015 });
kumparan('bahu depan', 'lengan', [[0.145, 1.474, 0.022], [0.206, 1.447, 0.03], [0.294, 1.35, 0.004]], [0.018, 0.0385, 0.012], { k: 0.011 });
kumparan('bahu samping', 'lengan', [[0.176, 1.492, -0.014], [0.236, 1.459, -0.015], [0.308, 1.346, -0.014]], [0.019, 0.041, 0.012], { k: 0.011 });
kumparan('bahu belakang', 'lengan', [[0.14, 1.472, -0.054], [0.206, 1.438, -0.057], [0.294, 1.348, -0.03]], [0.016, 0.0375, 0.012], { k: 0.011 });
kumparan('biceps', 'lengan', [L(0.07, -0.006, 0.02), L(0.178, -0.002, 0.031), L(0.272, 0, 0.018)], [0.016, 0.0345, 0.011], { k: 0.007 });
kumparan('biceps', 'lengan', [L(0.15, 0.022, 0.006), L(0.215, 0.025, 0.008), L(0.275, 0.014, 0.01)], [0.012, 0.0185, 0.01], { k: 0.007 });
kumparan('triceps', 'lengan', [L(0.05, -0.016, -0.026), L(0.155, -0.014, -0.034), L(0.26, -0.002, -0.022)], [0.02, 0.035, 0.014], { k: 0.007 });
kumparan('triceps', 'lengan', [L(0.07, 0.02, -0.022), L(0.15, 0.022, -0.028), L(0.245, 0.008, -0.024)], [0.014, 0.029, 0.012], { k: 0.007 });
bola('dasar', 'lengan', L(0.288, 0, -0.03), [0.017, 0.017, 0.016], { k: 0.012 });
kumparan('lengan bawah', 'lengan', [L(0.24, 0.02, 0.01), L(0.345, 0.018, 0.016), L(0.5, 0.004, 0.01)], [0.013, 0.0285, 0.011], { k: 0.007 });
kumparan('lengan bawah', 'lengan', [L(0.285, -0.02, 0.008), L(0.365, -0.018, 0.01), L(0.505, -0.006, 0.004)], [0.015, 0.0285, 0.012], { k: 0.007 });
kumparan('lengan bawah', 'lengan', [L(0.285, 0.008, -0.022), L(0.375, 0.006, -0.018), L(0.51, 0.002, -0.004)], [0.013, 0.0235, 0.012], { k: 0.007 });
kumparan('dasar', 'lengan', [L(0.535, 0.002, 0.003), L(0.592, 0.01, 0.003)], [0.024, 0.029], { pipih: 0.62, n: [q, q, 0], k: 0.012 });
for (const [z, r, m] of [[0.033, 0.0098, 0], [0.0125, 0.0102, 0.004], [-0.008, 0.01, 0.002], [-0.027, 0.0088, -0.004]] as const) {
  kumparan('dasar', 'lengan', [L(0.6, 0.012, z), L(0.628 + m, 0.0, z), L(0.618 + m, -0.031, z)], [r, r * 1.06, r], { k: 0.004 });
  kumparan('dasar', 'lengan', [L(0.618 + m, -0.031, z), L(0.594, -0.039, z)], [r, r * 0.9], { k: 0.004 });
}
kumparan('dasar', 'lengan', [L(0.55, -0.004, 0.026), L(0.583, -0.018, 0.041), L(0.607, -0.045, 0.026)], [0.0135, 0.0115, 0.009], { k: 0.006 });
// ── Kaki ─────────────────────────────────────────────────
kumparan('dasar', 'kaki', [[0.092, 0.935, 0], [0.122, 0.53, 0]], [0.062, 0.041], { k: 0.02 });
kumparan('dasar', 'kaki', [[0.126, 0.515, -0.004], [0.15, 0.09, -0.025]], [0.041, 0.027], { k: 0.015 });
kumparan('paha depan', 'kaki', [[0.112, 0.925, 0.05], [0.115, 0.745, 0.064], [0.126, 0.572, 0.04]], [0.018, 0.042, 0.014], { k: 0.01 });
kumparan('paha depan', 'kaki', [[0.15, 0.885, 0.008], [0.165, 0.72, 0.028], [0.155, 0.563, 0.032]], [0.02, 0.045, 0.016], { k: 0.01 });
kumparan('paha depan', 'kaki', [[0.088, 0.78, 0.04], [0.08, 0.64, 0.042], [0.098, 0.552, 0.036]], [0.014, 0.0365, 0.02], { k: 0.01 });
kumparan('paha dalam', 'kaki', [[0.034, 0.91, 0.012], [0.052, 0.8, 0.008], [0.088, 0.63, 0.0]], [0.026, 0.045, 0.018], { k: 0.009 });
kumparan('hamstring', 'kaki', [[0.108, 0.865, -0.052], [0.136, 0.71, -0.05], [0.157, 0.535, -0.032]], [0.02, 0.0415, 0.011], { k: 0.01 });
kumparan('hamstring', 'kaki', [[0.068, 0.865, -0.05], [0.084, 0.71, -0.053], [0.092, 0.528, -0.032]], [0.02, 0.0395, 0.011], { k: 0.01 });
bola('dasar', 'kaki', [0.127, 0.515, 0.04], [0.024, 0.03, 0.016], { k: 0.012 });
kumparan('dasar', 'kaki', [[0.128, 0.49, 0.034], [0.15, 0.13, -0.003]], [0.015, 0.012], { k: 0.014 });
kumparan('betis', 'kaki', [[0.104, 0.505, -0.03], [0.112, 0.395, -0.05], [0.14, 0.26, -0.038]], [0.016, 0.0385, 0.01], { k: 0.01 });
kumparan('betis', 'kaki', [[0.15, 0.505, -0.03], [0.167, 0.405, -0.044], [0.155, 0.28, -0.037]], [0.016, 0.0355, 0.01], { k: 0.01 });
kumparan('betis', 'kaki', [[0.14, 0.38, -0.03], [0.147, 0.24, -0.036], [0.15, 0.085, -0.058]], [0.032, 0.029, 0.011], { k: 0.01 });
kumparan('tulang kering', 'kaki', [[0.15, 0.46, 0.014], [0.163, 0.35, 0.014], [0.152, 0.14, -0.002]], [0.014, 0.0245, 0.01], { k: 0.01 });
bola('dasar', 'kaki', [0.176, 0.085, -0.027], [0.012, 0.015, 0.014], { k: 0.012 }); bola('dasar', 'kaki', [0.126, 0.095, -0.022], [0.012, 0.015, 0.014], { k: 0.012 });
bola('dasar', 'kaki', [0.15, 0.033, -0.047], [0.027, 0.035, 0.034], { k: 0.03 });
kumparan('dasar', 'kaki', [[0.15, 0.068, -0.01], [0.155, 0.044, 0.05], [0.161, 0.02, 0.108]], [0.034, 0.031, 0.024], { k: 0.02 });
bola('dasar', 'kaki', [0.16, 0.016, 0.098], [0.046, 0.021, 0.034], { k: 0.015 });
for (const [x, z, r] of [[0.136, 0.157, 0.0125], [0.156, 0.158, 0.0095], [0.172, 0.15, 0.009], [0.186, 0.139, 0.0085], [0.199, 0.125, 0.008]] as const) kumparan('dasar', 'kaki', [[x + 0.003, 0.014, z - 0.045], [x, 0.011, z]], [r * 1.05, r], { k: 0.006 });

const lebur = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
function medan(x: number, y: number, z: number) {
  const ax = Math.abs(x); let d = 9;
  for (const b of bentuk) { if (Math.hypot(ax - b.pusat[0], y - b.pusat[1], z - b.pusat[2]) - b.luas > (b.kurang ? 0.03 : d + b.k)) continue; const e = b.jarak(ax, y, z); if (b.kurang) d = -lebur(-d, e, b.k); else if (e < d + b.k) d = lebur(d, e, b.k); }
  return Math.max(d, -y);
}

// ── Jaring (surface nets) untuk separuh badan. Kolom pertama tepat di garis tengah supaya kedua sisi menyatu. ──
const h = 0.005; const [NX, NY, NZ] = [136, 366, 80]; const [Y0, Z0] = [-0.006, -0.17];
const px = (i: number) => (i - 0.5) * h; const py = (j: number) => Y0 + j * h; const pz = (k: number) => Z0 + k * h;
const nilai = new Float32Array(NX * NY * NZ).fill(9); const di = (i: number, j: number, k: number) => i + NX * (j + NY * k);
const B = 8;
for (let k = 0; k < NZ; k += B) for (let j = 0; j < NY; j += B) for (let i = 0; i < NX; i += B) {
  const jauh = medan(px(i + B / 2), py(j + B / 2), pz(k + B / 2));
  const hitung = Math.abs(jauh) < B * h * 1.35;
  for (let c = k; c < Math.min(NZ, k + B); c++) for (let b = j; b < Math.min(NY, j + B); b++) for (let a = i; a < Math.min(NX, i + B); a++) nilai[di(a, b, c)] = hitung ? medan(px(a), py(b), pz(c)) : jauh;
}
const nomor = new Int32Array(NX * NY * NZ).fill(-1); const P: number[] = []; const indeks: number[] = [];
for (let k = 0; k < NZ - 1; k++) for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
  let [n, sx, sy, sz] = [0, 0, 0, 0]; const v = (a: number, b: number, c: number) => nilai[di(i + a, j + b, k + c)]!;
  const sisi = (a: number, b: number, c: number, d: number, e: number, f: number) => { const [p, r] = [v(a, b, c), v(d, e, f)]; if (p < 0 === r < 0) return; const t = p / (p - r); n++; sx += a + (d - a) * t; sy += b + (e - b) * t; sz += c + (f - c) * t; };
  for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]] as const) { sisi(0, a, b, 1, a, b); sisi(a, 0, b, a, 1, b); sisi(a, b, 0, a, b, 1); }
  if (!n) continue;
  nomor[di(i, j, k)] = P.length / 3; P.push(i === 0 ? 0 : px(i + sx / n), py(j + sy / n), pz(k + sz / n));
}
for (let k = 1; k < NZ - 1; k++) for (let j = 1; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
  const a = nilai[di(i, j, k)]!; const c = (x: number, y: number, z: number) => nomor[di(i - x, j - y, k - z)]!;
  const petak = (balik: boolean, [p, q2, r, s]: number[]) => { if (balik) indeks.push(p!, r!, q2!, p!, s!, r!); else indeks.push(p!, q2!, r!, p!, r!, s!); };
  if (i > 0 && a < 0 !== nilai[di(i + 1, j, k)]! < 0) petak(a < 0, [c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1)].reverse());
  if (i > 0 && a < 0 !== nilai[di(i, j + 1, k)]! < 0) petak(a < 0, [c(0, 0, 0), c(0, 0, 1), c(1, 0, 1), c(1, 0, 0)].reverse());
  if (i > 0 && a < 0 !== nilai[di(i, j, k + 1)]! < 0) petak(a < 0, [c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0)].reverse());
}
const landaian = (x: number, y: number, z: number, e = 0.003): Titik => { const g: Titik = [medan(x + e, y, z) - medan(x - e, y, z), medan(x, y + e, z) - medan(x, y - e, z), medan(x, y, z + e) - medan(x, y, z - e)]; const n = Math.hypot(...g) || 1; return [g[0] / n, g[1] / n, g[2] / n]; };
// Titik ditarik tepat ke permukaan, supaya lekuk otot tajam walau kisinya kasar.
for (let i = 0; i < P.length; i += 3) for (let u = 0; u < 2; u++) { const [x, y, z] = [P[i]!, P[i + 1]!, P[i + 2]!]; if (y < 0.004) break; const d = medan(x, y, z); const g = landaian(x, y, z); if (x > 0) P[i] = Math.max(0.0005, x - g[0] * d * 0.9); P[i + 1] = y - g[1] * d * 0.9; P[i + 2] = z - g[2] * d * 0.9; }

// ── Sederhanakan ─────────────────────────────────────────
await MeshoptSimplifier.ready;
const jumlah = P.length / 3; const N = new Float32Array(P.length); const penting = new Uint8Array(jumlah);
for (let i = 0; i < jumlah; i++) { const g = landaian(P[3 * i]!, P[3 * i + 1]!, P[3 * i + 2]!); N.set(P[3 * i] === 0 ? [0, g[1], g[2]] : g, 3 * i); if (P[3 * i] === 0) penting[i] = 1; }
const [sisa, galat] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(indeks), new Float32Array(P), 3, N, 3, [0.35, 0.35, 0.35], null, 3 * Number(process.argv[2] ?? 11500), 0.02, ['LockBorder']);
const peta = new Map<number, number>(); const I = [...sisa].map((i) => { if (!peta.has(i)) peta.set(i, peta.size); return peta.get(i)!; }); const asal = [...peta.keys()];

// ── Otot, lekuk, dan bobot tulang tiap titik ─────────────
const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TULANG = new Map<string, number>([...TENGAH.map((t, i) => [t, i] as const), ...SISI.map((t, i) => [`${t}*`, TENGAH.length + i] as const)]);
/** Membagi bobot di sepanjang rantai tulang: `batas` adalah letak tiap tulang berkuasa penuh. */
function rantai(s: number, tulang: [string, number][]): [string, number][] {
  if (s <= tulang[0]![1]) return [[tulang[0]![0], 1]];
  for (let i = 1; i < tulang.length; i++) if (s <= tulang[i]![1]) { const t = halus(tulang[i - 1]![1], tulang[i]![1], s); return [[tulang[i - 1]![0], 1 - t], [tulang[i]![0], t]]; }
  return [[tulang.at(-1)![0], 1]];
}
const V = asal.length; const ototTitik = new Uint8Array(V); const lekuk = new Uint8Array(V); const tulang = new Uint8Array(4 * V); const bobot = new Uint8Array(4 * V);
asal.forEach((a, i) => {
  const [x, y, z] = [P[3 * a]!, P[3 * a + 1]!, P[3 * a + 2]!]; const n = [N[3 * a]!, N[3 * a + 1]!, N[3 * a + 2]!];
  let [terdekat, otot] = [9, 0]; const kel: Record<Kelompok, number> = { badan: 9, kepala: 9, lengan: 9, kaki: 9 };
  for (const b of bentuk) { if (b.kurang) continue; const d = b.jarak(x, y, z); kel[b.kelompok] = Math.min(kel[b.kelompok], d); const e = b.otot === 0 ? d + 0.0015 : d; if (e < terdekat) { terdekat = e; otot = b.otot; } }
  if (otot === 1) otot = 0;
  ototTitik[i] = otot;
  let gelap = 0; for (const [e, w] of [[0.005, 1], [0.01, 0.75], [0.018, 0.5]] as const) gelap += (w * Math.max(0, e - medan(x + n[0]! * e, y + n[1]! * e, z + n[2]! * e))) / e;
  lekuk[i] = Math.round(255 * Math.min(1, gelap / 1.3));
  const w = new Map<string, number>(); const beri = (r: [string, number][], kali: number) => { if (kali > 0) for (const [t, v] of r) w.set(t, (w.get(t) ?? 0) + v * kali); };
  const s = (x - 0.19) * q - (y - 1.455) * q; // sepanjang lengan
  const lengan = Math.max(halus(-0.012, 0.016, Math.min(kel.badan, kel.kepala, kel.kaki) - kel.lengan) * halus(-0.075, 0.03, s), x > 0.3 ? 1 : 0);
  const kepala = halus(1.455, 1.475, y) * (x < 0.085 ? 1 : 0) * halus(-0.012, 0.012, kel.badan - kel.kepala);
  const lg = Math.hypot(Math.max(0, 0.1 - x) * 0.9, 0); // sela paha lebih ikut panggul
  const sk = 0.945 - y + z * (z > 0 ? 0.55 : 0.75) - lg * 0.35;
  const kaki = y < 1.05 ? 1 : 0;
  beri(rantai(s, [['belikat*', -0.06], ['bahu*', 0.015], ['lenganAtas*', 0.1], ['lenganAtas*', 0.235], ['siku*', 0.285], ['lenganBawah*', 0.335], ['lenganBawah*', 0.4], ['pergelangan*', 0.49], ['tangan*', 0.555]]), lengan);
  beri(rantai(y, [['dada', 1.46], ['leher', 1.55], ['kepala', 1.63]]), (1 - lengan) * kepala);
  const sisa2 = (1 - lengan) * (1 - kepala);
  if (kaki && sk > -0.06) {
    const maju = y < 0.2 && z > -0.02;
    beri(maju && y < 0.12 ? rantai(z, [['kaki*', 0.085], ['jari*', 0.118]]) : rantai(0.945 - y < 0.2 ? sk : 0.945 - y, [['panggul', -0.06], ['pinggul*', 0.045], ['paha*', 0.15], ['paha*', 0.365], ['lutut*', 0.43], ['betis*', 0.495], ['betis*', 0.8], ['kaki*', 0.875]]), sisa2);
  } else {
    const bahu = halus(0.07, 0.17, x) * halus(1.36, 1.45, y) * 0.85;
    beri([['belikat*', 1]], sisa2 * bahu); beri(rantai(y, [['panggul', 0.985], ['pinggang', 1.09], ['dada', 1.22]]), sisa2 * (1 - bahu));
  }
  // Garis tengah milik kedua sisi, jadi tidak boleh ikut satu kaki atau satu bahu saja.
  const tepi = 1 - halus(0, 0.03, x);
  if (tepi > 0) for (const t of ['pinggul*', 'paha*', 'belikat*']) { const v = (w.get(t) ?? 0) * tepi; if (!v) continue; w.set(t, w.get(t)! - v); const ke = t === 'belikat*' ? 'dada' : 'panggul'; w.set(ke, (w.get(ke) ?? 0) + v); }
  const urut = [...w].filter(([, v]) => v > 0.004).sort((p, r) => r[1] - p[1]).slice(0, 4); const total = urut.reduce((p, r) => p + r[1], 0); let lebih = 255;
  urut.forEach(([t, v], j) => { const b = j === urut.length - 1 ? lebih : Math.min(lebih, Math.round((v / total) * 255)); lebih -= b; tulang[4 * i + j] = TULANG.get(t)!; bobot[4 * i + j] = b; });
});

// ── Simpan: kepala berkas, lalu kolom demi kolom supaya mudah dimampatkan ──
const kolom = (f: (i: number) => number, n: number, T: typeof Int16Array | typeof Uint16Array | typeof Int8Array) => new Uint8Array(T.from({ length: n }, (_, i) => f(i)).buffer);
const bagian = [new Uint8Array(new Uint32Array([V, I.length]).buffer)];
for (const s of [0, 1, 2]) bagian.push(kolom((i) => Math.round(P[3 * asal[i]! + s]! * 16000), V, Int16Array));
// Tiga sudut segitiga disimpan sebagai selisih dari yang sebelumnya.
bagian.push(kolom((i) => I[i]! - (i ? I[i - 1]! : 0), I.length, Int16Array));
for (const s of [0, 1, 2]) bagian.push(kolom((i) => Math.round(N[3 * asal[i]! + s]! * 127), V, Int8Array));
bagian.push(ototTitik, lekuk); for (const s of [0, 1, 2, 3]) bagian.push(tulang.filter((_, i) => i % 4 === s), bobot.filter((_, i) => i % 4 === s));
mkdirSync(new URL('../src/aset/', import.meta.url), { recursive: true });
const isi = Buffer.concat(bagian); writeFileSync(new URL('../src/aset/tubuh.bin', import.meta.url), isi);
const { gzipSync } = await import('node:zlib');
console.log(`${jumlah} titik jadi ${V}, ${I.length / 3} segitiga separuh badan, galat ${galat.toFixed(4)}, ${(isi.length / 1024).toFixed(0)} KB (${(gzipSync(isi).length / 1024).toFixed(0)} KB gzip)`);
