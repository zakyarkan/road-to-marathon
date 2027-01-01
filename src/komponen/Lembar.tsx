import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Ikon } from './Ikon.tsx';

/** Lembar detail: naik dari bawah di HP, panel kanan di layar lebar. Memakai <dialog>, jadi fokus dan Esc ditangani browser. */
export function Lembar({ judul, atas, tutup, children }: { judul: string; atas?: ReactNode; tutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Harus sebelum lembar dilepas dari halaman, kalau tidak fokusnya tidak kembali ke tautan yang membukanya.
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.querySelector('h2')?.focus({ preventScroll: true });
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className="lembar" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); tutup(); }} onClick={(e) => { if (e.target === ref.current) tutup(); }}>
      <div className="lembar-isi">
        <header className="lembar-kepala">
          <div>{atas && <p className="redup kecil">{atas}</p>}<h2 id={id} tabIndex={-1}>{judul}</h2></div>
          <button type="button" onClick={tutup} aria-label="Tutup"><Ikon nama="tutup" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
