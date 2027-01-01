import { useEffect, useRef, useState } from 'react';
import { Ikon } from './Ikon.tsx';
import { namaPeraga, OTOT_GERAKAN } from './peraga/daftar.ts';

interface Kendali { jalan(ya: boolean): void; putar(derajat: number): void; lepas(): void }
const tanpaGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Memuat Three.js dan tubuhnya setelah tempatnya terlihat, lalu memainkan gerakannya. */
function usePeraga<T extends HTMLElement>(nama: string, sekilas: boolean) {
  const wadah = useRef<T>(null); const kendali = useRef<Kendali | null>(null);
  const [diam] = useState(tanpaGerak); const [siap, setSiap] = useState(false); const [bisa, setBisa] = useState(true);
  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    let selesai = false;
    const tunggu = new ResizeObserver(() => {
      if (!el.clientHeight) return;
      tunggu.disconnect();
      // Berkasnya dimuat saat lembar masih naik, tetapi digambarnya sesudah itu, supaya lembarnya tidak tersendat.
      const naik = Promise.allSettled(el.closest('dialog')?.getAnimations().map((a) => a.finished) ?? []);
      Promise.all([import('./peraga/adegan.ts').then((m) => m.peraga3d()), naik]).then(([p]) => {
        if (selesai) return;
        const k = p?.pasang(el, nama, { diam, sekilas });
        if (!k) { setBisa(false); return; }
        kendali.current = k; k.jalan(!diam); setSiap(true);
      }).catch(() => { if (!selesai) setBisa(false); });
    });
    tunggu.observe(el);
    return () => { selesai = true; tunggu.disconnect(); kendali.current?.lepas(); kendali.current = null; };
  }, []);
  return { wadah, kendali, diam, siap, bisa };
}

function Lengkap({ nama }: { nama: string }) {
  const { wadah, kendali, diam, siap, bisa } = usePeraga<HTMLDivElement>(nama, false);
  const [main, setMain] = useState(true);
  const [utama, bantu] = OTOT_GERAKAN[nama]!;
  if (!bisa) return null;
  return (
    <figure className="peraga">
      <div ref={wadah} className="peraga-kanvas" aria-hidden="true" />
      <div className="peraga-kaki">
        <figcaption>
          <p><i />Bekerja: {utama.join(', ')}</p>
          {bantu.length > 0 && <p><i data-bantu="" />Membantu: {bantu.join(', ')}</p>}
        </figcaption>
        <div>
          {!diam && <button type="button" disabled={!siap} aria-label={main ? 'Jeda gerakan' : 'Jalankan gerakan'} onClick={() => { kendali.current?.jalan(!main); setMain(!main); }}><Ikon nama={main ? 'jeda' : 'main'} /></button>}
          <button type="button" disabled={!siap} aria-label="Putar badan seperempat lingkaran" onClick={() => kendali.current?.putar(90)}><Ikon nama="putar" /></button>
        </div>
      </div>
    </figure>
  );
}

function Sekilas({ nama, buka }: { nama: string; buka: () => void }) {
  const { wadah, bisa } = usePeraga<HTMLButtonElement>(nama, true);
  return <div className="peraga-sekilas">{bisa && <button ref={wadah} type="button" className="peraga-kanvas" aria-label={`Lihat gerakan ${nama}`} onClick={buka} />}</div>;
}

/** Peraga gerakan: badan berotot yang melakukan gerakannya, dengan otot yang bekerja berwarna merah. Di mode gym (`buka`) hanya sekilas, lalu diam. */
export function Peraga({ nama, buka }: { nama: string; buka?: () => void }) {
  const n = namaPeraga(nama);
  if (!n) return null;
  return buka ? <Sekilas key={n} nama={n} buka={buka} /> : <Lengkap key={n} nama={n} />;
}
