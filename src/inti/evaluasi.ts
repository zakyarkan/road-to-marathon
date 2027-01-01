import type { CatatanHari, HariRencana } from './jenis.ts';
import type { ZonaHR } from './pace.ts';

export const KALIMAT = {
  nyeri: 'Nyeri 4+: stop lari 2–3 hari, cek Panduan.',
  isiHR: 'Isi HR supaya bisa dinilai.',
  terkendali: 'HR terkendali. Ini kuncinya.',
  cepat: 'Sedikit terlalu cepat. Tambah jeda jalan.',
  keras: 'Terlalu keras untuk hari mudah. Pelankan.',
  gymBerat: 'Gym terlalu berat. Turunkan beban 5–10%.',
  gymTercatat: 'Gym tercatat. Isi beban di Log Gym.',
  kunci: 'Sesi kunci selesai. Besok wajib mudah.',
  ringan: 'Gerak ringan tercatat.',
  terlewat: 'Terlewat. Lanjut plan, jangan dirapel.',
} as const;

export type NadaEvaluasi = 'baik' | 'waspada' | 'bahaya' | 'netral';
const NADA: Record<string, NadaEvaluasi> = {
  [KALIMAT.nyeri]: 'bahaya', [KALIMAT.keras]: 'bahaya', [KALIMAT.cepat]: 'waspada', [KALIMAT.gymBerat]: 'waspada',
  [KALIMAT.isiHR]: 'waspada', [KALIMAT.terkendali]: 'baik', [KALIMAT.gymTercatat]: 'baik', [KALIMAT.kunci]: 'baik', [KALIMAT.ringan]: 'baik',
};
export const nadaEvaluasi = (kalimat: string): NadaEvaluasi => NADA[kalimat] ?? 'netral';

/** Evaluasi coach, dicek dari atas ke bawah persis seperti rumus spreadsheet. */
export function evaluasi(h: Pick<HariRencana, 'jenis' | 'zonaPace' | 'tanggal'>, c: CatatanHari, zona: ZonaHR, hariIni: string): string {
  const nyeri = (c.nyeri ?? 0) >= 4;
  const gym = (c.rpe ?? 0) >= 9 ? KALIMAT.gymBerat : KALIMAT.gymTercatat;
  const lewat = h.tanggal < hariIni ? KALIMAT.terlewat : '';
  // Dua tes aerobik dinilai seperti easy run; tes lain adalah sesi kunci.
  const mudah = h.jenis === 'Easy' || h.jenis === 'Long run' || (h.jenis === 'Tes' && h.zonaPace === 'easy');

  if (mudah) {
    if (!c.lari) return c.gym ? gym : lewat;
    if (nyeri) return KALIMAT.nyeri;
    if (!c.hr) return KALIMAT.isiHR;
    const batas = zona[h.jenis === 'Long run' ? 'long' : 'easy'][1];
    return c.hr <= batas ? KALIMAT.terkendali : c.hr <= batas + 8 ? KALIMAT.cepat : KALIMAT.keras;
  }
  switch (h.jenis) {
    case 'Gym': case 'Rumah': return c.gym ? (nyeri ? KALIMAT.nyeri : gym) : lewat;
    case 'Kualitas': case 'Race': case 'Tes': return c.lari ? (nyeri ? KALIMAT.nyeri : KALIMAT.kunci) : lewat;
    case 'Jalan': return c.lari ? (nyeri ? KALIMAT.nyeri : KALIMAT.ringan) : '';
    default: return '';
  }
}
