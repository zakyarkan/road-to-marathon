/** Setengah selalu ke atas, sama dengan spreadsheet untuk angka positif. */
export const bulat = (x: number) => Math.floor(x + 0.5);
export const bulatKe = (x: number, kelipatan: number) => bulat(x / kelipatan) * kelipatan;
export const jumlah = (x: number[]) => x.reduce((a, b) => a + b, 0);
export const rataRata = (x: number[]) => (x.length ? jumlah(x) / x.length : null);

const pemformat = new Map<number, Intl.NumberFormat>();
/** Angka gaya id-ID, maksimal `desimal` angka di belakang koma. */
export function angka(x: number, desimal = 1): string {
  let f = pemformat.get(desimal);
  if (!f) pemformat.set(desimal, (f = new Intl.NumberFormat('id-ID', { maximumFractionDigits: desimal })));
  return f.format(x);
}
/** Selalu menampilkan `desimal` angka, supaya lebar angka tidak berubah-ubah. */
export const angkaTetap = (x: number, desimal = 1) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: desimal, maximumFractionDigits: desimal }).format(x);
