import { bulat } from './angka.ts';
import type { CatatanGerakan, SesiGym } from './jenis.ts';

/** Beban awal dan kenaikan (kg). Pull-up dibantu dibalik: angkanya bantuan, jadi makin kecil makin baik. */
export const BEBAN: Record<string, [awal: number, naik: number]> = {
  'Goblet squat': [8, 2], 'Leg press': [30, 5], 'Romanian deadlift dumbbell': [6, 1], 'Leg curl': [10, 2.5],
  'Calf raise berdiri': [8, 2], 'Hip thrust': [20, 2.5], 'Barbell back squat': [20, 2.5], 'Romanian deadlift barbel': [25, 2.5],
  'Bulgarian split squat dumbbell': [4, 1], 'Calf raise mesin': [20, 5], 'Step-up dumbbell': [5, 1],
  'Dumbbell bench press': [6, 1], 'Chest press mesin': [15, 2.5], 'Shoulder press duduk': [4, 1], 'Lateral raise': [2, 1],
  'Triceps pushdown': [8, 2.5], 'Incline dumbbell press': [6, 1], 'Pec deck': [10, 2.5], 'Barbell bench press': [20, 2.5],
  'Triceps overhead extension': [7.5, 2.5], 'Lat pulldown': [20, 2.5], 'Seated cable row': [20, 2.5], 'Row dumbbell 1 tangan': [8, 1],
  'Face pull': [7.5, 2.5], 'Bicep curl': [5, 1], 'Hammer curl': [5, 1], 'Pull-up dibantu': [30, -2.5], 'Chest-supported row': [7, 1],
  'EZ bar curl': [10, 1], 'Squat ransel': [5, 1], 'Row ransel': [5, 1], 'Bulgarian split squat ransel': [5, 1],
  'Romanian deadlift 1 kaki': [5, 1], 'Shoulder press mesin': [10, 2.5],
};
export const PULL_UP = 'Pull-up dibantu';

/** Gerakan yang memakai barbel lurus. EZ bar tidak termasuk, karena berat batangnya berbeda-beda. */
export const BARBEL = new Set(['Hip thrust', 'Barbell back squat', 'Romanian deadlift barbel', 'Barbell bench press']);
export const BATANG = 20;
/** Berat piring yang umum di gym (kg), terbesar dulu. Semuanya kelipatan yang terkecil. */
export const PIRING = [20, 15, 10, 5, 2.5, 1.25];
const TERKECIL = 1.25;
/** Piring di tiap sisi, urut seperti cara memasangnya. `jadi` adalah beban terdekat yang bisa dipasang; kalau seri, yang lebih ringan. */
export function isiBarbel(beban: number): { piring: number[]; jadi: number } {
  const jumlah = Math.max(0, Math.ceil((beban - BATANG) / (2 * TERKECIL) - 0.5));
  const piring: number[] = [];
  let sisa = jumlah;
  for (const p of PIRING) for (const n = p / TERKECIL; sisa >= n; sisa -= n) piring.push(p);
  return { piring, jadi: BATANG + jumlah * 2 * TERKECIL };
}

export type Tahap = 1 | 2 | 3 | 4 | 5 | 6;
export function tahapGym(minggu: number, sesi: SesiGym | 'Gym'): Tahap {
  if (sesi === 'Rumah' && (minggu === 16 || minggu === 24 || minggu === 38)) return 5;
  return minggu <= 4 ? 1 : minggu <= 12 ? 2 : minggu <= 27 ? 3 : minggu <= 42 ? 4 : minggu <= 47 ? 5 : 6;
}
/** "3×8–12" -> 3 set, 12 rep. "3×30 dtk" -> 3 set, 30 detik. */
export function bacaTarget(target: string): { set: number; rep: number; satuan: 'rep' | 'dtk'; perSisi: boolean } {
  const [set = '', sisa = ''] = target.split('×');
  return {
    set: Number(set), rep: Math.max(0, ...(sisa.match(/\d+/g) ?? []).map(Number)),
    satuan: sisa.includes('dtk') ? 'dtk' : 'rep', perSisi: sisa.includes('/sisi'),
  };
}
export const repTerisi = (c: CatatanGerakan | undefined) => (c?.rep ?? []).filter((r): r is number => typeof r === 'number');
/** Semua set sudah terisi, berapa pun rep-nya. */
export const setLengkap = (target: string, c: CatatanGerakan | undefined) => repTerisi(c).length >= bacaTarget(target).set;
export function tercapai(target: string, c: CatatanGerakan | undefined): boolean {
  const t = bacaTarget(target);
  return repTerisi(c).filter((r) => r >= t.rep).length >= t.set;
}

export interface EntriGym { tanggal: string; gerakan: string; target: string; badan: boolean; tahap: Tahap; catatan?: CatatanGerakan }
export interface HasilGym { saran: number | 'badan'; hasil: string }

/** Rantai saran beban. `entri` harus urut waktu. */
export function hitungGym(entri: EntriGym[]): HasilGym[] {
  const acuan = new Map<string, { entri: EntriGym; saran: number }>();
  const pernahTahap6 = new Set<string>();
  return entri.map((e) => {
    const sukses = tercapai(e.target, e.catatan);
    const adaRep = repTerisi(e.catatan).length > 0;
    if (e.badan) return { saran: 'badan', hasil: adaRep ? (sukses ? 'Target tercapai' : 'Ulangi target ini') : '' };

    const [awal, naik] = BEBAN[e.gerakan] ?? [0, 0];
    const lalu = acuan.get(e.gerakan);
    let saran: number;
    if (!lalu) saran = awal;
    else if (e.tahap === 5) saran = Math.max(1, bulat(0.65 * lalu.saran));
    else {
      const beban = lalu.entri.catatan?.beban;
      saran = beban ? beban + (tercapai(lalu.entri.target, lalu.entri.catatan) ? naik : 0) : lalu.saran;
      saran = Math.max(0, saran);
      if (e.tahap === 6 && !pernahTahap6.has(e.gerakan))
        saran = e.gerakan === PULL_UP ? saran + 5 : Math.max(awal, bulat(1.7 * saran) / 2);
    }
    if (e.tahap === 6) pernahTahap6.add(e.gerakan);
    // Sesi pemulihan tidak pernah menjadi acuan sesi berikutnya.
    if (e.tahap !== 5) acuan.set(e.gerakan, { entri: e, saran });
    const bagus = e.gerakan === PULL_UP ? 'Kurangi bantuan berikutnya' : 'Naik beban berikutnya';
    return { saran, hasil: adaRep ? (sukses ? bagus : 'Ulangi beban ini') : '' };
  });
}

/** Jeda bawaan antar set dalam detik. */
export const jedaBawaan = (tahap: Tahap, alat: string) =>
  tahap === 3 ? (/barbel|ez bar/i.test(alat) ? 150 : 90) : { 1: 75, 2: 90, 4: 120, 5: 60, 6: 120 }[tahap];
export const slug = (gerakan: string) => gerakan.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
