// Urutan buka: salinan di perangkat dulu, Firebase menyusul. Perubahan sebelum Firebase siap masuk antrean.
import { denganAntre, isiAntre, jumlahAntre, tambahAntre } from './antre.ts';
import { ambilBelakang, atur, pakaiBelakang, type Belakang } from './gudang.ts';
import { akunTersimpan, bacaSalinan } from './salinan.ts';

export function belakangAwal(): Omit<Belakang, 'masuk' | 'keluar'> {
  const belum = () => Promise.reject(Object.assign(new Error('belum siap'), { code: 'unavailable' }));
  return { tulis: (id, p) => { const uid = akunTersimpan(); if (uid) tambahAntre(uid, id, p, false); }, cobaLagi: () => location.reload(), impor: belum, pulihkan: belum };
}

export async function mulai() {
  const uid = akunTersimpan();
  let sambung: Promise<{ mulaiAwan(): Promise<void> }>;
  // Cabang uji hanya ada di build `--mode uji`. Build biasa membuangnya.
  if (import.meta.env.MODE === 'uji') sambung = import('./awan-uji.ts'); else sambung = import('./awan.ts');
  // Sekali saja. Tombol yang ditekan sebelum Firebase siap menunggu yang ini, lalu diteruskan.
  const siap = sambung.then((m) => m.mulaiAwan());
  const teruskan = (apa: 'masuk' | 'keluar') => async () => { try { await siap; } catch { location.reload(); return; } await ambilBelakang()?.[apa](); };
  pakaiBelakang({ ...belakangAwal(), masuk: teruskan('masuk'), keluar: teruskan('keluar') });
  if (!uid) atur({ tahap: 'keluar' });
  else {
    const s = await bacaSalinan(uid);
    if (s) atur({ tahap: 'siap', isi: s.isi, dok: denganAntre(uid, s.dok), sinkron: navigator.onLine ? { jenis: 'menyambung' } : { jenis: 'offline', menunggu: jumlahAntre(uid) } });
  }
  try { await siap; } catch (e) {
    console.error(e);
    atur({ sinkron: { jenis: 'offline', menunggu: uid ? isiAntre(uid).length : 0 }, ...(uid ? {} : { pesan: 'Bagian login belum bisa dimuat. Cek internet, lalu muat ulang.' }) });
  }
}
