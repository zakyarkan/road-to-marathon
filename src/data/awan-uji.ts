// Hanya untuk `vite build --mode uji`: Firestore diarahkan ke server tiruan di laptop, loginnya diganti akun karangan.
import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator } from 'firebase/firestore';
import { bukaFirestore } from './awan.ts';
import { belakangAwal } from './mulai.ts';
import { atur, pakaiBelakang } from './gudang.ts';
import { AKUN, akunTersimpan } from './salinan.ts';
import { mulaiSinkron } from './sinkron.ts';

export async function mulaiAwan() {
  const { port, uid } = JSON.parse(localStorage.getItem('uji')!) as { port: number; uid: string };
  const jalankan = async () => {
    localStorage.setItem(AKUN, uid);
    const db = bukaFirestore(initializeApp({ projectId: 'tiruan', apiKey: 'tiruan', appId: 'tiruan' }, 'marathon'));
    connectFirestoreEmulator(db, '127.0.0.1', port, { mockUserToken: { sub: uid, email: `${uid}@contoh.test`, email_verified: true } });
    pakaiBelakang({ ...(await mulaiSinkron(db, uid)), masuk: async () => undefined, keluar: async () => atur({ tahap: 'keluar' }) });
  };
  if (akunTersimpan()) return jalankan();
  pakaiBelakang({ ...belakangAwal(), masuk: async () => { atur({ tahap: 'memuat', akun: `${uid}@contoh.test` }); await jalankan(); }, keluar: async () => undefined });
}
