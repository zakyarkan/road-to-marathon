// Salinan terakhir di perangkat ini, supaya aplikasi terbuka seketika sebelum Firebase siap, juga saat sinyal ada tapi mati.
// Hanya ada setelah login, dan dihapus saat keluar.
import type { Seed } from '../inti/jenis.ts';
import type { KumpulanDok } from './bentuk.ts';

const NAMA = 'marathon-salinan';
const alamat = (uid: string, apa: 'isi' | 'dok') => `${import.meta.env.BASE_URL}__salinan/${uid}/${apa}`;
const gudang = () => ('caches' in globalThis ? caches.open(NAMA) : Promise.reject(new Error('tanpa caches')));

export async function bacaSalinan(uid: string): Promise<{ isi: Seed; dok: KumpulanDok } | null> {
  try {
    const g = await gudang();
    const [isi, dok] = await Promise.all((['isi', 'dok'] as const).map(async (x) => (await g.match(alamat(uid, x)))?.json()));
    return isi ? { isi: isi as Seed, dok: (dok ?? {}) as KumpulanDok } : null;
  } catch { return null; }
}
export async function tulisSalinan(uid: string, apa: 'isi' | 'dok', data: unknown) {
  try { await (await gudang()).put(alamat(uid, apa), new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } })); } catch { /* Tanpa salinan pun aplikasi tetap jalan dari Firestore. */ }
}
export const hapusSalinan = async () => { try { await caches.delete(NAMA); } catch { /* tidak ada yang perlu dihapus */ } };

/** Siapa yang terakhir masuk di perangkat ini. */
export const AKUN = 'marathon-uid';
export const akunTersimpan = () => { try { return localStorage.getItem(AKUN); } catch { return null; } };
