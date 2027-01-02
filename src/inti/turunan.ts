// Menggabungkan isi rencana dan catatan menjadi semua angka yang ditampilkan layar.
import { evaluasi } from './evaluasi.ts';
import { hitungGym, repTerisi, tahapGym, type HasilGym, type Tahap } from './gym.ts';
import { terapkan, type BarisEfektif, type HariEfektif } from './jadwal.ts';
import type { CatatanGerakan, CatatanHari, CatatanMinggu, CatatanRace, CatatanTes, Pengaturan, Seed } from './jenis.ts';
import { makanPerFase, timbanganBulanan } from './makan.ts';
import { paceAktual, tabelPace, targetHR, targetPace, zonaHR } from './pace.ts';
import { checkpoint, splitMarathon } from './race.ts';
import { dasbor, ringkasBulan, ringkasMinggu, streakHarian, TANGGAL_RACE } from './ringkasan.ts';

export interface Catatan {
  hari: Record<string, CatatanHari | undefined>;
  minggu: Record<number, CatatanMinggu | undefined>;
  tes: CatatanTes;
  race: CatatanRace;
  pengaturan: Partial<Pengaturan>;
}
export type HariLengkap = HariEfektif & { targetPace: string | null; targetHR: string | null; paceAktual: number | null; evaluasi: string };
export type GerakanLengkap = BarisEfektif & HasilGym & { tahap: Tahap; catatan?: CatatanGerakan; terakhir: { tanggal: string; catatan: CatatanGerakan } | null };

const terisi = (c: CatatanGerakan | undefined): c is CatatanGerakan => !!c?.beban || repTerisi(c).length > 0;

export function hitung(seed: Seed, c: Catatan, hariIni: string) {
  const pengaturan: Pengaturan = { ...seed.makan.bawaan, ...seed.pace.bawaan, ...c.pengaturan };
  const zona = zonaHR(pengaturan.hrMaks);
  const pace = tabelPace(seed.pace.tes, c.tes.lari, pengaturan.targetMarathonDetik);
  const { hari: efektif, log } = terapkan(seed, c.hari);
  const hari: HariLengkap[] = efektif.map((h) => {
    const isi = c.hari[h.tanggal] ?? {};
    return { ...h, targetPace: targetPace(h.zonaPace, h.tanggal, pace), targetHR: targetHR(h.zonaHR, zona), paceAktual: paceAktual(isi.km, isi.durasiDetik), evaluasi: evaluasi(h, isi, zona, hariIni) };
  });

  const mingguDari = new Map(hari.map((h) => [h.tanggal, h.minggu]));
  const entri = log.map((b) => ({ ...b, tahap: tahapGym(mingguDari.get(b.tanggal) ?? 0, b.sesi), catatan: c.hari[b.tanggal]?.gerakan?.[b.kunci] }));
  const hasil = hitungGym(entri);
  const gym = new Map<string, GerakanLengkap[]>();
  const riwayat = new Map<string, GerakanLengkap[]>();
  const terakhir = new Map<string, GerakanLengkap['terakhir']>();
  entri.forEach((e, i) => {
    const g: GerakanLengkap = { ...e, ...hasil[i]!, terakhir: terakhir.get(e.gerakan) ?? null };
    gym.set(e.tanggal, [...(gym.get(e.tanggal) ?? []), g]);
    riwayat.set(e.gerakan, [...(riwayat.get(e.gerakan) ?? []), g]);
    if (terisi(e.catatan)) terakhir.set(e.gerakan, { tanggal: e.tanggal, catatan: e.catatan });
  });

  const minggu = ringkasMinggu(hari, seed.mingguan, c.hari, hariIni).map((r, i) => ({ ...seed.mingguan[i]!, ...r }));
  return {
    hariIni, pengaturan, zona, pace, hari, gym, riwayat, minggu,
    bulan: ringkasBulan(hari, c.hari, hariIni),
    streak: streakHarian(hari, c.hari, hariIni),
    dasbor: dasbor(hari, seed.mingguan, c.hari, c.minggu, hariIni),
    makan: makanPerFase(seed.makan.fase, seed.mingguan, ringkasMinggu(seed.rencana, seed.mingguan, {}, hariIni), pengaturan),
    timbangan: timbanganBulanan(seed.mingguan, c.minggu, hariIni),
    checkpoint: checkpoint(seed.race.checkpoint, seed.pace, c.tes, c.race.hasilMarathonDetik ?? null, TANGGAL_RACE, hariIni),
    split: splitMarathon(seed.race.split, pengaturan.targetMarathonDetik),
  };
}
export type Turunan = ReturnType<typeof hitung>;
export { terisi as catatanTerisi };
