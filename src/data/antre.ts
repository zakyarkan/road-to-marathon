// Perubahan yang belum diakui server. Ditulis ke localStorage seketika, jadi selamat walau aplikasi ditutup,
// Firebase belum sempat siap, atau server sedang menolak. Dihapus hanya setelah server mengakui.
import { terapkanPerubahan, type KumpulanDok, type Nilai, type Perubahan } from './bentuk.ts';

/** n = nilai (tidak ada berarti dikosongkan), w = kapan diubah, t = sudah dititipkan ke Firestore, x = pernah ditolak. */
export interface Butir { n?: Nilai; w: number; t?: 1; x?: 1 }
type IsiAntre = Record<string, Record<string, Butir>>;

const nama = (uid: string) => `marathon-antre:${uid}`;
const cadangan = new Map<string, string>();
// Selalu dibaca ulang, karena tab lain juga menulis ke sini.
function baca(uid: string): IsiAntre {
  try { return JSON.parse(localStorage.getItem(nama(uid)) ?? cadangan.get(uid) ?? '{}') as IsiAntre; } catch { return JSON.parse(cadangan.get(uid) ?? '{}') as IsiAntre; }
}
function tulis(uid: string, a: IsiAntre) {
  const s = JSON.stringify(a);
  try { localStorage.setItem(nama(uid), s); cadangan.delete(uid); } catch { cadangan.set(uid, s); }
}
const kunci = (jalur: string[]) => JSON.stringify(jalur);
const diDalam = (anak: string[], induk: string[]) => induk.length < anak.length && induk.every((k, i) => k === anak[i]);

let jamTerakhir = 0;
/** Mengembalikan stempelnya, dipakai untuk mengenali butir yang sama saat server mengakui. */
export function tambahAntre(uid: string, id: string, perubahan: Perubahan[], dititipkan: boolean): number {
  const w = (jamTerakhir = Math.max(Date.now(), jamTerakhir + 1));
  const a = baca(uid); const d = a[id] ?? {};
  for (const [jalur, n] of perubahan) {
    // Yang terbaru ditaruh paling akhir, dan mengosongkan satu kelompok membatalkan isi kelompok itu.
    for (const k of Object.keys(d)) if (k === kunci(jalur) || diDalam(JSON.parse(k) as string[], jalur)) delete d[k];
    d[kunci(jalur)] = { ...(n === undefined ? {} : { n }), w, ...(dititipkan ? { t: 1 as const } : {}) };
  }
  a[id] = d; tulis(uid, a);
  return w;
}
export function ubahAntre(uid: string, id: string, cocok: (jalur: string[], b: Butir) => boolean, jadi: (b: Butir) => Butir | null) {
  const a = baca(uid); const d = a[id];
  if (!d) return;
  for (const [k, b] of Object.entries(d)) if (cocok(JSON.parse(k) as string[], b)) { const c = jadi(b); if (c) d[k] = c; else delete d[k]; }
  if (!Object.keys(d).length) delete a[id];
  tulis(uid, a);
}
export const isiAntre = (uid: string) => Object.entries(baca(uid)).map(([id, d]) => ({ id, butir: Object.entries(d).map(([k, b]) => ({ jalur: JSON.parse(k) as string[], b })) }));
export const jumlahAntre = (uid: string) => Object.values(baca(uid)).reduce((n, d) => n + Object.keys(d).length, 0);
export const hapusSemuaAntre = (uid: string) => { cadangan.delete(uid); localStorage.removeItem(nama(uid)); };

/** Yang kamu ketik selalu menang di layar ini sampai server mengakuinya. */
export function denganAntre(uid: string, dok: KumpulanDok): KumpulanDok {
  const hasil = { ...dok };
  for (const { id, butir } of isiAntre(uid)) hasil[id] = terapkanPerubahan(hasil[id], butir.map(({ jalur, b }): Perubahan => [jalur, b.n]));
  return hasil;
}
