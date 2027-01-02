import { jumlah, rataRata } from './angka.ts';
import type { CatatanHari, CatatanMinggu, HariRencana, MingguRencana } from './jenis.ts';
import { selisihHari, tambahHari } from './waktu.ts';

export const TANGGAL_RACE = '2027-11-14';
type PerHari = Record<string, CatatanHari | undefined>;
/** Sesi tambahan (bukan dari rencana asli) dihitung kalau dikerjakan, tapi tidak pernah menambah jadwal. */
type Hari = HariRencana & { lariTambahan?: boolean; gymTambahan?: boolean };
type PerMinggu = Record<number, CatatanMinggu | undefined>;

const gymTerjadwal = (h: Hari) => h.gym && !h.gymTambahan;
const sesi = (h: Hari) => Number(h.lari && !h.lariTambahan) + Number(gymTerjadwal(h));
const bagian = (selesai: number, jadwal: number) => Math.min(1, selesai / jadwal);
const centang = (h: Hari, c: PerHari) =>
  Number(h.lari && !!c[h.tanggal]?.lari) + Number(h.gym && !!c[h.tanggal]?.gym);
const maks = (x: number[]) => x.reduce((a, b) => Math.max(a, b), 0);

export interface RingkasanMinggu {
  minggu: number; kmTarget: number; kmAktual: number; gymTarget: number; gymSelesai: number; kepatuhan: number | null;
  longRunTarget: number; longRunAktual: number; hrEasy: number | null; streak: number | null;
}
export function ringkasMinggu(rencana: Hari[], minggu: MingguRencana[], c: PerHari, hariIni: string): RingkasanMinggu[] {
  const per = new Map<number, Hari[]>();
  for (const h of rencana) per.set(h.minggu, [...(per.get(h.minggu) ?? []), h]);
  let streak = 0;
  return minggu.map((m) => {
    const hari = per.get(m.minggu) ?? [];
    const target = jumlah(hari.map(sesi));
    const kepatuhan = m.mulai > hariIni || !target ? null : bagian(jumlah(hari.map((h) => centang(h, c))), target);
    const selesai = tambahHari(m.mulai, 6) < hariIni;
    if (selesai) streak = (kepatuhan ?? 0) >= 0.8 ? streak + 1 : 0;
    return {
      minggu: m.minggu,
      kmTarget: jumlah(hari.map((h) => h.km ?? 0)), kmAktual: jumlah(hari.map((h) => c[h.tanggal]?.km ?? 0)),
      gymTarget: hari.filter(gymTerjadwal).length, gymSelesai: hari.filter((h) => h.gym && c[h.tanggal]?.gym).length,
      kepatuhan,
      longRunTarget: maks(hari.map((h) => h.km ?? 0)), longRunAktual: maks(hari.map((h) => c[h.tanggal]?.km ?? 0)),
      hrEasy: rataRata(hari.filter((h) => h.jenis === 'Easy').map((h) => c[h.tanggal]?.hr ?? 0).filter((x) => x > 0)),
      streak: selesai ? streak : null,
    };
  });
}

export interface RingkasanBulan { bulan: number; kmAktual: number; kmTarget: number; gymSelesai: number; gymTarget: number; kepatuhan: number | null }
export function ringkasBulan(rencana: Hari[], c: PerHari, hariIni: string): RingkasanBulan[] {
  return Array.from({ length: 12 }, (_, i) => {
    const hari = rencana.filter((h) => Number(h.tanggal.slice(5, 7)) === i + 1);
    const sampai = hari.filter((h) => h.tanggal <= hariIni);
    const jadwal = jumlah(sampai.map(sesi));
    return {
      bulan: i + 1,
      kmAktual: jumlah(hari.map((h) => c[h.tanggal]?.km ?? 0)), kmTarget: jumlah(hari.map((h) => h.km ?? 0)),
      gymSelesai: hari.filter((h) => h.gym && c[h.tanggal]?.gym).length, gymTarget: hari.filter(gymTerjadwal).length,
      kepatuhan: jadwal ? bagian(jumlah(sampai.map((h) => centang(h, c))), jadwal) : null,
    };
  });
}

export type StatusHari = 'selesai' | 'sebagian' | 'istirahat' | 'terlewat' | 'belum';
/** Keadaan satu hari di kalender. Rest day yang ditambahi sesi tetap rest day sampai sesinya dikerjakan. */
export function statusHari(h: Hari, c: PerHari, hariIni: string): StatusHari {
  const jadwal = sesi(h);
  const beres = centang(h, c);
  if (beres && beres >= jadwal) return 'selesai';
  if (beres) return 'sebagian';
  if (!jadwal) return 'istirahat';
  return h.tanggal < hariIni ? 'terlewat' : 'belum';
}
/** Hari berturut-turut sampai hari ini tanpa ada latihan yang terlewat. Rest day ikut dihitung. Hari ini yang belum dikerjakan belum menambah, tetapi juga belum memutus. */
export function streakHarian(rencana: Hari[], c: PerHari, hariIni: string): number {
  let n = 0;
  for (const h of rencana) {
    if (h.tanggal > hariIni) break;
    const s = statusHari(h, c, hariIni);
    if (s === 'terlewat') n = 0; else if (s !== 'belum') n++;
  }
  return n;
}

export const mingguBerjalan = (minggu: MingguRencana[], tanggal: string) => minggu.findLast((m) => m.mulai <= tanggal) ?? null;
export function beratTerakhir(minggu: MingguRencana[], c: PerMinggu): number | null {
  for (const m of minggu.toReversed()) { const b = c[m.minggu]?.berat; if (b) return b; }
  return null;
}

export interface Dasbor {
  hariMenujuRace: number; beratTerakhir: number | null; targetBeratMingguIni: number | null; fase: string;
  kepatuhan: number | null; kmTahunIni: number; kmRencana: number; sesiGymSelesai: number; sesiGymTotal: number;
}
export function dasbor(rencana: Hari[], minggu: MingguRencana[], c: PerHari, cm: PerMinggu, hariIni: string): Dasbor {
  const jadwal = jumlah(rencana.filter((h) => h.tanggal < hariIni).map(sesi));
  const selesai = jumlah(rencana.filter((h) => h.tanggal <= hariIni).map((h) => centang(h, c)));
  return {
    hariMenujuRace: Math.max(0, selisihHari(hariIni, TANGGAL_RACE)),
    beratTerakhir: beratTerakhir(minggu, cm),
    targetBeratMingguIni: mingguBerjalan(minggu, hariIni)?.targetBerat ?? null,
    fase: rencana.find((h) => h.tanggal === hariIni)?.fase ?? 'Selesai',
    kepatuhan: jadwal ? bagian(selesai, jadwal) : null,
    kmTahunIni: jumlah(rencana.map((h) => c[h.tanggal]?.km ?? 0)), kmRencana: jumlah(rencana.map((h) => h.km ?? 0)),
    sesiGymSelesai: rencana.filter((h) => h.gym && c[h.tanggal]?.gym).length, sesiGymTotal: rencana.filter(gymTerjadwal).length,
  };
}
