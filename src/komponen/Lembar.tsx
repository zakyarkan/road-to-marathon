import { useId, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { Ikon } from './Ikon.tsx';

/** Jentikan dihitung mulai kecepatan ini, px per milidetik. */
const JENTIK = 0.11;

/**
 * Lembar detail: naik dari bawah di HP, panel kanan di layar lebar. Memakai <dialog>, jadi fokus dan Esc ditangani browser.
 * `kunci` menandai isinya. Kalau berganti (misalnya ke hari berikutnya), lembarnya tetap dan hanya isinya yang baru.
 */
export function Lembar({ judul, atas, kunci, tutup, children }: { judul: string; atas?: ReactNode; kunci?: string | number; tutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Harus sebelum lembar dilepas dari halaman, kalau tidak fokusnya tidak kembali ke tautan yang membukanya.
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  useLayoutEffect(() => {
    const d = ref.current!;
    delete d.dataset.tutup; d.scrollTop = 0;
    d.querySelector('h2')?.focus({ preventScroll: true });
  }, [kunci]);

  /** Lembar dilepas setelah geraknya selesai. Tanpa gerak berarti langsung. */
  const pergi = () => {
    const d = ref.current!;
    if (d.dataset.tutup !== undefined) return;
    d.dataset.tutup = '';
    void Promise.allSettled(d.getAnimations().map((a) => a.finished)).then(() => { if (ref.current?.dataset.tutup !== undefined) tutup(); });
  };

  // Tarik kepala lembar ke bawah untuk menutup, khusus sentuhan di HP.
  const tarik = useRef<{ jari: number; awal: number; y: number; waktu: number; laju: number; jalan: boolean } | null>(null);
  const mulai = (e: PointerEvent<HTMLElement>) => {
    if (tarik.current || e.pointerType !== 'touch' || (e.target as Element).closest('button') || !matchMedia('(max-width: 47.99rem)').matches) return;
    tarik.current = { jari: e.pointerId, awal: e.clientY, y: e.clientY, waktu: performance.now(), laju: 0, jalan: false };
  };
  const ikut = (e: PointerEvent<HTMLElement>) => {
    const a = tarik.current; const d = ref.current!;
    if (!a || a.jari !== e.pointerId) return;
    const kini = performance.now();
    a.laju = (e.clientY - a.y) / Math.max(kini - a.waktu, 8); a.y = e.clientY; a.waktu = kini;
    if (!a.jalan) {
      if (e.clientY - a.awal < 6) return;
      a.jalan = true; a.awal = e.clientY; e.currentTarget.setPointerCapture(a.jari); d.style.transition = 'none';
    }
    d.style.transform = `translateY(${Math.max(0, e.clientY - a.awal)}px)`;
  };
  const lepas = (e: PointerEvent<HTMLElement>) => {
    const a = tarik.current; const d = ref.current!;
    if (!a || a.jari !== e.pointerId) return;
    tarik.current = null;
    if (!a.jalan) return;
    const laju = performance.now() - a.waktu < 50 ? a.laju : 0;
    d.style.transition = ''; d.style.transform = '';
    if (e.type !== 'pointercancel' && laju > -JENTIK && (laju > JENTIK || a.y - a.awal > d.offsetHeight / 4)) pergi();
  };

  return (
    <dialog ref={ref} className="lembar" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); pergi(); }} onClose={() => { if (ref.current && !ref.current.open) tutup(); }} onClick={(e) => { if (e.target === ref.current) pergi(); }}>
      <div className="lembar-isi">
        <header className="lembar-kepala" onPointerDown={mulai} onPointerMove={ikut} onPointerUp={lepas} onPointerCancel={lepas}>
          <div>{atas && <p className="redup kecil">{atas}</p>}<h2 id={id} tabIndex={-1}>{judul}</h2></div>
          <button type="button" onClick={pergi} aria-label="Tutup"><Ikon nama="tutup" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
