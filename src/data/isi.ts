// Seed dipecah menjadi dokumen kecil dan dirakit lagi. Tiap dokumen berisi JSON, jadi hasilnya sama persis sampai urutannya.
import type { Seed } from '../inti/jenis.ts';

export interface MetaIsi { versi: string; bagian: string[]; json: string }

const kelompok = <T>(data: T[], awalan: string, kunci: (x: T) => string) => {
  const hasil: Record<string, T[]> = {};
  for (const x of data) (hasil[`${awalan}-${kunci(x)}`] ??= []).push(x);
  return hasil;
};

export function pecahSeed(s: Seed): { meta: MetaIsi; bagian: Record<string, string> } {
  const isi: Record<string, unknown> = {
    ...kelompok(s.rencana, 'rencana', (h) => h.tanggal.slice(0, 7)),
    ...kelompok(s.logGym, 'loggym', (b) => b.tanggal.slice(0, 7)),
    program: s.program, kamus: s.kamus, makan: s.makan, mingguan: { mingguan: s.mingguan, fokusBulan: s.fokusBulan },
    pace: s.pace, race: s.race, panduan: s.panduan, analisis: s.analisis,
    ...kelompok(s.strava, 'strava', (a) => a.waktu.slice(0, 4)),
  };
  const bagian = Object.fromEntries(Object.entries(isi).map(([id, x]) => [id, JSON.stringify(x)]));
  return { meta: { versi: s.versi, bagian: Object.keys(bagian), json: JSON.stringify({ kontrol: s.kontrol, awal: s.awal }) }, bagian };
}

/** `null` kalau ada bagian yang belum lengkap, misalnya baru sebagian yang sempat tersimpan di perangkat. */
export function rakitSeed(meta: MetaIsi, bagian: Record<string, { versi: string; json: string } | undefined>): Seed | null {
  if (!meta.bagian.every((id) => bagian[id]?.versi === meta.versi)) return null;
  const baca = (id: string) => JSON.parse(bagian[id]!.json);
  const gabung = (awalan: string) => meta.bagian.filter((id) => id.startsWith(`${awalan}-`)).flatMap(baca);
  return {
    versi: meta.versi, ...JSON.parse(meta.json), rencana: gabung('rencana'), logGym: gabung('loggym'), program: baca('program'), kamus: baca('kamus'),
    makan: baca('makan'), ...baca('mingguan'), pace: baca('pace'), race: baca('race'), panduan: baca('panduan'), analisis: baca('analisis'), strava: gabung('strava'),
  } as Seed;
}
