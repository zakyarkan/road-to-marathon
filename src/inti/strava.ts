// Angka perbandingan dan tabel bulanan dihitung dari Data Strava, sama seperti rumus spreadsheet.
import { jumlah, rataRata } from './angka.ts';
import type { AktivitasStrava } from './jenis.ts';

export const lariBersih = (a: AktivitasStrava[]) => a.filter((x) => x.jenis === 'Lari' && x.dihitung);
const adaHR = (a: AktivitasStrava[]) => a.map((x) => x.hr ?? 0).filter((x) => x > 0);

export interface RingkasanLari { km: number; jumlah: number; pace: number | null; hr: number | null; terjauh: number }
function ringkas(lari: AktivitasStrava[]): RingkasanLari {
  const km = jumlah(lari.map((x) => x.km ?? 0));
  return { km, jumlah: lari.length, pace: km ? jumlah(lari.map((x) => x.detik ?? 0)) / km : null, hr: rataRata(adaHR(lari)), terjauh: lari.reduce((m, x) => Math.max(m, x.km ?? 0), 0) };
}
/** Urutannya mengikuti `analisis.ukuran`: jumlah, km, pace, terjauh, 15 km ke atas, HR, bagian HR >= 162. */
export function ukuranTahun(a: AktivitasStrava[], tahun: number): (number | null)[] {
  const lari = lariBersih(a).filter((x) => x.waktu.startsWith(String(tahun)));
  const r = ringkas(lari); const hr = adaHR(lari);
  return [r.jumlah, r.km, r.pace, r.terjauh, lari.filter((x) => (x.km ?? 0) >= 15).length, r.hr, hr.length ? hr.filter((x) => x >= 162).length / hr.length : null];
}
export const lariPerBulan = (a: AktivitasStrava[], tahun: number): RingkasanLari[] =>
  Array.from({ length: 12 }, (_, i) => ringkas(lariBersih(a).filter((x) => x.waktu.startsWith(`${tahun}-${String(i + 1).padStart(2, '0')}`))));
