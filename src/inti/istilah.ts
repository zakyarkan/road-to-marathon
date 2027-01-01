// Istilah gym dan lari yang aslinya bahasa Inggris ditulis dalam bahasa Inggris. Diminta pemilik 2 Januari 2027.
// Hanya untuk tampilan. Nama gerakan dan nama sesi yang lama tetap menjadi kunci catatan, jadi jangan disimpan hasil terjemahannya.
import type { JenisHari, Seed } from './jenis.ts';

/** Ditulis huruf kecil. Huruf besar di awal mengikuti teks aslinya. */
const PADANAN: Record<string, string> = {
  // Sesi
  'gym kaki': 'leg day', 'gym dorong': 'push day', 'gym tarik': 'pull day', 'sesi kaki': 'leg day', 'minggu ringan': 'deload week', 'jalan pemulihan': 'recovery walk',
  'lari kualitas/easy': 'quality/easy run', 'tanjakan pendek': 'short hill repeats', 'pace half marathon': 'half marathon pace', 'pace marathon': 'marathon pace',
  // Gerakan di Kamus
  'romanian deadlift dumbbell': 'dumbbell Romanian deadlift', 'romanian deadlift barbel': 'barbell Romanian deadlift', 'romanian deadlift 1 kaki': 'single-leg Romanian deadlift',
  'bulgarian split squat dumbbell': 'dumbbell Bulgarian split squat', 'bulgarian split squat ransel': 'backpack Bulgarian split squat', 'split squat tanpa beban': 'bodyweight split squat',
  'step-up dumbbell': 'dumbbell step-up', 'squat ransel': 'backpack squat', 'row ransel': 'backpack row', 'row ransel 1 tangan': 'single-arm backpack row', 'row dumbbell 1 tangan': 'single-arm dumbbell row',
  'calf raise berdiri': 'standing calf raise', 'calf raise mesin': 'machine calf raise', 'calf raise 1 kaki': 'single-leg calf raise', 'glute bridge 1 kaki': 'single-leg glute bridge',
  'chest press mesin': 'machine chest press', 'shoulder press mesin': 'machine shoulder press', 'shoulder press duduk': 'seated shoulder press', 'pull-up dibantu': 'assisted pull-up', 'push-up kaki di kursi': 'feet-elevated push-up',
  // Gerakan pengganti
  'rdl dumbbell': 'dumbbell RDL', 'rdl 1 kaki': 'single-leg RDL', 'lunge di tempat': 'stationary lunge', 'glute bridge mesin': 'machine glute bridge', 'incline chest press mesin': 'machine incline chest press',
  'triceps mesin': 'machine triceps extension', 'row mesin': 'machine row', 'curl kabel': 'cable curl', 'curl kabel tali': 'rope cable curl', 'bicep curl dumbbell': 'dumbbell bicep curl', 'shoulder press dumbbell': 'dumbbell shoulder press',
  'calf raise di leg press': 'leg press calf raise', 'calf raise di smith machine': 'Smith machine calf raise', 'push-up tangan lebar': 'wide push-up', 'lompat tali': 'jump rope',
  // Alat
  'barbel': 'barbell', 'rak squat': 'squat rack', 'pin pengaman': 'safety pins', 'penjaga': 'spotter', 'bangku': 'bench', 'bangku bench': 'bench', 'bangku datar': 'flat bench', 'bangku miring': 'incline bench', 'bangku tegak': 'upright bench',
  'mesin kabel': 'cable machine', 'mesin kabel + tali': 'cable machine + rope', 'mesin kabel row + gagang v': 'cable row machine + V-bar', 'palang pull-up': 'pull-up bar', 'karet + palang': 'resistance band + bar', 'karet': 'resistance band',
  ...Object.fromEntries(['leg press', 'leg curl', 'calf raise', 'chest press', 'pec deck', 'lat pulldown', 'assisted pull-up', 'shoulder press'].map((n) => [`mesin ${n}`, `${n} machine`])),
  // Ukuran
  'repetisi': 'rep',
};
const FRASA = new RegExp(`\\b(?:${Object.keys(PADANAN).sort((a, b) => b.length - a.length).map((k) => k.replace(/[+/]/g, '\\$&')).join('|')})\\b`, 'gi');
const SESI: Record<string, string> = { Kaki: 'Leg day', Dorong: 'Push day', Tarik: 'Pull day' };
const besar = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** Yang bergantung pada tempatnya di kalimat: "Jumat · Kaki" adalah sesi, tetapi "Tarik napas" perintah biasa. */
export const istilah = (teks: string): string => teks
  .replace(/^Istirahat total$/, 'Full rest day').replace(/^Istirahat(?= \+ |$)/, 'Rest day').replace(/^Berat badan$/, 'Bodyweight')
  .replace(/(?<=^|[.!?] )HR istirahat\b/g, 'Resting HR').replace(/\bHR istirahat\b/g, 'resting HR')
  .replace(/\b([Tt])anjakan(?= (?:\d|pertama))/g, (_, t: string) => (t === 'T' ? 'Hill repeats' : 'hill repeats'))
  .replace(FRASA, (x) => { const p = PADANAN[x.toLowerCase()]!; return x[0] === x[0]!.toLowerCase() ? p : besar(p); })
  .replace(/(?<=[a-z:+·] )(Kaki|Dorong|Tarik)\b/g, (x) => SESI[x]!);

const JENIS: Partial<Record<JenisHari, string>> = { Istirahat: 'Rest day', Kualitas: 'Quality run' };
export const namaJenis = (j: JenisHari): string => JENIS[j] ?? j;

/** Semua teks di dalamnya, kecuali isian yang dipakai sebagai kunci atau dicocokkan dengan bagian lain. */
const KUNCI = new Set(['gerakan', 'pengganti', 'tugas', 'fase', 'tanggal', 'mulai', 'zona']);
function dalam<T>(x: T, kunci = ''): T {
  if (typeof x === 'string') return (KUNCI.has(kunci) ? x : istilah(x)) as T;
  if (Array.isArray(x)) return x.map((y) => dalam(y, kunci)) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, dalam(y, k)])) as T;
  return x;
}

/** Rencana untuk ditampilkan. Yang tersimpan tidak disentuh, jadi tidak perlu impor ulang. */
export function denganIstilah(s: Seed): Seed {
  const ingat = new Map<string, string>();
  const sekali = (t: string) => { let h = ingat.get(t); if (h === undefined) ingat.set(t, h = istilah(t)); return h; };
  return {
    ...s,
    rencana: s.rencana.map((h) => ({ ...h, sesi: sekali(h.sesi), detail: sekali(h.detail), info: sekali(h.info), gerakan: sekali(h.gerakan) })),
    logGym: s.logGym.map((b) => ({ ...b, alat: sekali(b.alat) })),
    program: dalam<Seed['program']>(s.program), kamus: dalam(s.kamus), makan: dalam(s.makan), mingguan: dalam(s.mingguan), fokusBulan: dalam(s.fokusBulan),
    pace: dalam(s.pace), race: dalam(s.race), panduan: dalam(s.panduan), analisis: dalam(s.analisis),
  };
}
