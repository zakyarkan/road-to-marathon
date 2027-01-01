import { useEffect, useState } from 'react';

const baca = () => location.hash.replace(/^#/, '') || '/';
export const pergi = (ke: string) => { location.hash = ke; };
/** Mengganti alamat tanpa menambah langkah "kembali". */
export const gantiRute = (ke: string) => { history.replaceState(null, '', `#${ke}`); dispatchEvent(new HashChangeEvent('hashchange')); };

export function useRute(): string[] {
  const [rute, setRute] = useState(baca);
  useEffect(() => {
    const ganti = () => setRute(baca());
    addEventListener('hashchange', ganti);
    return () => removeEventListener('hashchange', ganti);
  }, []);
  return rute.split('/').filter(Boolean);
}
