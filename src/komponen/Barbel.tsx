import { useEffect, useRef, useState } from 'react';
import { angka } from '../inti/angka.ts';
import { isiBarbel } from '../inti/gym.ts';

/** Piring di tiap sisi. Teksnya selalu ada; gambarnya hanya kalau layarnya cukup tinggi dan perangkatnya bisa 3D. */
export function Barbel({ beban }: { beban: number }) {
  const { piring, jadi } = isiBarbel(beban);
  const wadah = useRef<HTMLDivElement>(null);
  const piringKini = useRef(piring);
  const isi = useRef<((p: number[]) => void) | null>(null);
  const [gambar, setGambar] = useState(true);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    let lepas: (() => void) | undefined; let selesai = false;
    // Di layar pendek kotaknya tidak ditampilkan, jadi Three.js juga tidak pernah dimuat.
    const tunggu = new ResizeObserver(() => {
      if (!el.clientHeight) return;
      tunggu.disconnect();
      import('./barbel3d.ts').then(({ barbel3d }) => {
        if (selesai) return;
        const b = barbel3d();
        if (!b) { setGambar(false); return; }
        lepas = b.pasang(el); isi.current = b.isi; b.isi(piringKini.current);
      }).catch(() => { if (!selesai) setGambar(false); });
    });
    tunggu.observe(el);
    return () => { selesai = true; tunggu.disconnect(); isi.current = null; lepas?.(); };
  }, []);

  const teks = piring.length ? `${piring.map((p) => angka(p, 2)).join(' + ')}\u00a0kg` : 'Tanpa piring';
  useEffect(() => { piringKini.current = piring; isi.current?.(piring); }, [teks]);

  return (
    <div className="barbel">
      {gambar && <div ref={wadah} className="barbel-kanvas" aria-hidden="true" />}
      <p><span>{jadi === beban ? 'Tiap sisi' : `Terdekat ${angka(jadi, 2)} kg, tiap sisi`}</span> <strong>{teks}</strong></p>
    </div>
  );
}
