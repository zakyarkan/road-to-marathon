// Menggabungkan isi rencana dan catatan menjadi semua angka yang ditampilkan layar.
import { hitungGym, slug, tahapGym, type EntriGym, type HasilGym, type Tahap } from './gym.ts';
import { evaluasi } from './evaluasi.ts';
import type { BarisLog, CatatanGerakan, CatatanHari, CatatanMinggu, CatatanTes, HariRencana, Pengaturan, Seed } from './jenis.ts';
import { paceAktual, tabelPace, targetHR, targetPace, zonaHR } from './pace.ts';
import { dasbor, ringkasBulan, ringkasMinggu } from './ringkasan.ts';

export interface Catatan {
  hari: Record<string, (CatatanHari & { gerakan?: Record<string, CatatanGerakan> }) | undefined>;
  minggu: Record<number, CatatanMinggu | undefined>;
  tes: CatatanTes;
  pengaturan: Partial<Pengaturan>;
}
export type HariLengkap = HariRencana & { targetPace: string | null; targetHR: string | null; paceAktual: number | null; evaluasi: string };
export type GerakanLengkap = BarisLog & HasilGym & { tahap: Tahap; catatan?: CatatanGerakan; terakhir: { tanggal: string; catatan: CatatanGerakan } | null };

export function hitung(seed: Seed, c: Catatan, hariIni: string) {
  const pengaturan: Pengaturan = { ...seed.makan.bawaan, ...seed.pace.bawaan, ...c.pengaturan };
  const zona = zonaHR(pengaturan.hrMaks);
  const pace = tabelPace(seed.pace.tes, c.tes.lari, pengaturan.targetMarathonDetik);
  const hari: HariLengkap[] = seed.rencana.map((h) => {
    const isi = c.hari[h.tanggal] ?? {};
    return { ...h, targetPace: targetPace(h.zonaPace, h.tanggal, pace), targetHR: targetHR(h.zonaHR, zona), paceAktual: paceAktual(isi.km, isi.durasiDetik), evaluasi: evaluasi(h, isi, zona, hariIni) };
  });

  const mingguDari = new Map(seed.rencana.map((h) => [h.tanggal, h.minggu]));
  const entri: (EntriGym & BarisLog)[] = seed.logGym.map((b) => ({ ...b, tahap: tahapGym(mingguDari.get(b.tanggal) ?? 0, b.sesi), catatan: c.hari[b.tanggal]?.gerakan?.[slug(b.gerakan)] }));
  const hasil = hitungGym(entri);
  const gym = new Map<string, GerakanLengkap[]>();
  const terakhir = new Map<string, { tanggal: string; catatan: CatatanGerakan }>();
  entri.forEach((e, i) => {
    gym.set(e.tanggal, [...(gym.get(e.tanggal) ?? []), { ...e, ...hasil[i]!, terakhir: terakhir.get(e.gerakan) ?? null }]);
    if (e.catatan?.beban || e.catatan?.rep?.length) terakhir.set(e.gerakan, { tanggal: e.tanggal, catatan: e.catatan });
  });

  return {
    hariIni, pengaturan, zona, pace, hari, gym,
    minggu: ringkasMinggu(seed.rencana, seed.mingguan, c.hari, hariIni).map((r, i) => ({ ...seed.mingguan[i]!, ...r })),
    bulan: ringkasBulan(seed.rencana, c.hari, hariIni),
    dasbor: dasbor(seed.rencana, seed.mingguan, c.hari, c.minggu, hariIni),
  };
}
export type Turunan = ReturnType<typeof hitung>;
