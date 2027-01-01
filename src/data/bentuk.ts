// Satu dokumen per hari, per minggu, dan tiga dokumen tunggal. Bentuknya sama di Firestore, di cadangan, dan di memori.
import type { CatatanHari, CatatanMinggu, CatatanRace, CatatanTes, Pengaturan } from '../inti/jenis.ts';
import type { Catatan } from '../inti/turunan.ts';

export type Nilai = string | number | boolean | null | undefined | Nilai[] | { [k: string]: Nilai };
export type Dok = { [k: string]: Nilai };
export type KumpulanDok = Record<string, Dok | undefined>;
/** Satu kolom yang berubah. `undefined` berarti dikosongkan. */
export type Perubahan = [jalur: string[], nilai: Nilai];

const dua = (n: number) => String(n).padStart(2, '0');
export const idHari = (tanggal: string) => `hari-${tanggal}`;
export const idMinggu = (minggu: number) => `minggu-${dua(minggu)}`;
export const POLA_ID = /^(?:hari-2027-\d{2}-\d{2}|minggu-\d{2}|tes|race|pengaturan)$/;

export function keCatatan(dok: KumpulanDok): Catatan {
  const hari: Record<string, CatatanHari> = {};
  const minggu: Record<number, CatatanMinggu> = {};
  for (const [id, d] of Object.entries(dok)) {
    if (!d) continue;
    if (id.startsWith('hari-')) hari[id.slice(5)] = d as CatatanHari;
    else if (id.startsWith('minggu-')) minggu[Number(id.slice(7))] = d as CatatanMinggu;
  }
  const tes = (dok.tes ?? {}) as Partial<CatatanTes>;
  const race = (dok.race ?? {}) as Partial<CatatanRace>;
  return {
    hari, minggu, tes: { lari: tes.lari ?? {}, aerobik: tes.aerobik ?? {} },
    race: { ...race, event: race.event ?? {}, checklist: race.checklist ?? {} }, pengaturan: (dok.pengaturan ?? {}) as Partial<Pengaturan>,
  };
}

/** Mengubah satu kolom tanpa menyentuh kolom lain, sama seperti setDoc dengan merge. */
export function terapkanPerubahan(dok: Dok | undefined, perubahan: Perubahan[]): Dok {
  let hasil: Dok = { ...dok };
  for (const [jalur, nilai] of perubahan) hasil = pasang(hasil, jalur, nilai);
  return hasil;
}
function pasang(d: Dok, [k, ...sisa]: string[], nilai: Nilai): Dok {
  const baru = { ...d };
  if (sisa.length) {
    const anak = baru[k!];
    baru[k!] = pasang(anak && typeof anak === 'object' && !Array.isArray(anak) ? anak : {}, sisa, nilai);
  } else if (nilai === undefined) delete baru[k!];
  else baru[k!] = nilai;
  return baru;
}
