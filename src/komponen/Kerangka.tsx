import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Ikon, type NamaIkon } from './Ikon.tsx';
import { StatusSinkron } from './Kepala.tsx';

type Tujuan = [ke: string, nama: string, ikon: NamaIkon];
const TUJUAN: Tujuan[] = [
  ['#/', 'Hari ini', 'hari'], ['#/rencana', 'Rencana', 'rencana'], ['#/gym', 'Gym', 'gym'], ['#/progres', 'Progres', 'progres'], ['#/race', 'Race', 'race'],
];
const LAIN: Tujuan[] = [['#/panduan', 'Panduan', 'panduan'], ['#/pengaturan', 'Pengaturan', 'pengaturan']];

/** Di HP bilah bawah. Di layar lebar dengan tetikus: rel ikon yang melebar saat kursor atau fokus keyboard ke sana (kerangka.css). */
export function Kerangka({ aktif, children }: { aktif: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  // Esc menutup menu yang sedang melebar tanpa harus menggeser kursor. Terbuka lagi setelah kursor atau fokusnya datang lagi.
  const [tutup, setTutup] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && nav.current?.matches(':hover, :focus-within')) setTutup(true); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);
  const tautan = ([ke, nama, ikon]: Tujuan) => <li key={ke}><a href={ke} aria-current={ke === aktif ? 'page' : undefined}><Ikon nama={ikon} /><span>{nama}</span></a></li>;
  return (
    <div className="kerangka">
      <main className="isi">{children}</main>
      <nav className="nav" aria-label="Utama" ref={nav} data-tutup={tutup || undefined} onPointerLeave={() => setTutup(false)} onFocus={() => setTutup(false)}>
        <p className="nav-judul">Road to Marathon 2027</p>
        <ul>{TUJUAN.map(tautan)}</ul>
        <ul className="nav-bawah">{LAIN.map(tautan)}</ul>
        <p className="nav-sinkron"><StatusSinkron ikon /></p>
      </nav>
    </div>
  );
}
