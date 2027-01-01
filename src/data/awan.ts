// Firebase: login Google dan Firestore. Nilai di CONFIG memang boleh terlihat umum; yang menjaga data adalah login dan aturan Firestore.
import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CACHE_SIZE_UNLIMITED, clearIndexedDbPersistence, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, type Firestore } from 'firebase/firestore';
import { hapusSemuaAntre } from './antre.ts';
import { atur, lihat, pakaiBelakang } from './gudang.ts';
import { ingat, lupakan } from './ingatan.ts';
import { belakangAwal } from './mulai.ts';
import { AKUN, akunTersimpan, hapusSalinan } from './salinan.ts';
import { mulaiSinkron } from './sinkron.ts';

const CONFIG = { apiKey: 'AIzaSyDhBWamVyb09mN3xOH6o0BgM4plzGIUtyY', authDomain: 'kasir-usaha-92940.firebaseapp.com', projectId: 'kasir-usaha-92940', appId: '1:625136089977:web:a3aa47dc70674ca4d00da8' };

export const bukaFirestore = (app: ReturnType<typeof initializeApp>) =>
  initializeFirestore(app, { localCache: persistentLocalCache({ cacheSizeBytes: CACHE_SIZE_UNLIMITED, tabManager: persistentMultipleTabManager() }) });

const pesanMasuk = (kode = '') =>
  /popup-closed|cancelled-popup/.test(kode) ? 'Jendela Google tertutup sebelum selesai. Coba masuk lagi.'
  : /popup-blocked/.test(kode) ? 'Browser memblokir jendela Google. Izinkan pop-up untuk situs ini, lalu coba lagi.'
  : /network/.test(kode) ? 'Tidak ada sambungan. Masuk pertama kali butuh internet.'
  : 'Belum bisa masuk. Tunggu sebentar, lalu coba lagi.';

export async function mulaiAwan() {
  // Nama sendiri, supaya login ini tidak bercampur dengan aplikasi lain di alamat yang sama.
  const app = initializeApp(CONFIG, 'marathon');
  // Jendela Google hanya disiapkan di perangkat yang belum pernah masuk. Yang sudah masuk tidak perlu memuatnya.
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], ...(akunTersimpan() ? {} : { popupRedirectResolver: browserPopupRedirectResolver }) });
  let db: Firestore | null = null; let jalan: Awaited<ReturnType<typeof mulaiSinkron>> | null = null; let uidJalan = '';

  const masuk = async () => {
    atur({ pesan: '' });
    try {
      const google = new GoogleAuthProvider(); google.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, google, browserPopupRedirectResolver);
      void navigator.storage?.persist?.();
    } catch (e) { atur({ pesan: pesanMasuk((e as { code?: string }).code) }); }
  };
  const keluar = async () => {
    const uid = uidJalan; jalan?.henti(); jalan = null; uidJalan = '';
    await signOut(auth);
    if (uid) hapusSemuaAntre(uid);
    for (const k of Object.keys(localStorage)) if (k.startsWith('marathon-') && k !== 'marathon-tema') localStorage.removeItem(k);
    await hapusSalinan();
    if (db) { await terminate(db); await clearIndexedDbPersistence(db).catch(() => undefined); }
    location.hash = '#/'; location.reload();
  };
  const sambungkan = async (user: User) => {
    if (uidJalan === user.uid) return;
    uidJalan = user.uid;
    ingat(AKUN, user.uid);
    atur({ akun: user.email, pesan: '', ...(lihat().isi ? {} : { tahap: 'memuat' as const }) });
    jalan = await mulaiSinkron(db ??= bukaFirestore(app), user.uid);
    pakaiBelakang({ ...jalan, masuk, keluar });
  };
  pakaiBelakang({ ...belakangAwal(), masuk, keluar });
  await auth.authStateReady();
  onAuthStateChanged(auth, (user) => {
    if (user) { void sambungkan(user); return; }
    jalan?.henti(); jalan = null; uidJalan = '';
    lupakan(AKUN); void hapusSalinan();
    atur({ tahap: 'keluar', isi: null, dok: {}, akun: null });
  });
}
