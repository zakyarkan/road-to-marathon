// Versi baru diunduh di belakang, tetapi baru dipakai setelah kamu menekan "Muat ulang". Jadi berkas lama dan baru tidak pernah bercampur.
import { registerSW } from 'virtual:pwa-register';
import { atur } from './gudang.ts';

const SEJAM = 3_600_000;
export function pantauVersi() {
  const perbarui = registerSW({
    onNeedRefresh: () => atur({ versiBaru: () => void perbarui(true) }),
    onRegisteredSW(_, r) {
      if (!r) return;
      // Aplikasi yang dipasang bisa terbuka berhari-hari, jadi versinya dicek sendiri.
      let cek = Date.now();
      const lihat = () => { if (document.visibilityState === 'visible' && navigator.onLine && Date.now() - cek > SEJAM) { cek = Date.now(); void r.update().catch(() => undefined); } };
      document.addEventListener('visibilitychange', lihat); setInterval(lihat, SEJAM / 4);
    },
  });
}
