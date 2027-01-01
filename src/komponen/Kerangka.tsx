import type { ReactNode } from 'react';
import { Ikon, type NamaIkon } from './Ikon.tsx';
import { StatusSinkron } from './Kepala.tsx';

const TUJUAN: [string, string, NamaIkon][] = [
  ['#/', 'Hari ini', 'hari'], ['#/rencana', 'Rencana', 'rencana'], ['#/gym', 'Gym', 'gym'], ['#/progres', 'Progres', 'progres'], ['#/race', 'Race', 'race'],
];
export function Kerangka({ aktif, children }: { aktif: string; children: ReactNode }) {
  return (
    <div className="kerangka">
      <main className="isi">{children}</main>
      <nav className="nav" aria-label="Utama">
        <p className="nav-judul">Road to Marathon 2027</p>
        <ul>
          {TUJUAN.map(([ke, nama, ikon]) => (
            <li key={ke}><a href={ke} aria-current={ke === aktif ? 'page' : undefined}><Ikon nama={ikon} />{nama}</a></li>
          ))}
        </ul>
        <p className="nav-bawah"><a href="#/panduan" aria-current={aktif === '#/panduan' ? 'page' : undefined}>Panduan</a><a href="#/pengaturan" aria-current={aktif === '#/pengaturan' ? 'page' : undefined}>Pengaturan</a><StatusSinkron /></p>
      </nav>
    </div>
  );
}
