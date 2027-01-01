import type { ReactNode } from 'react';

const BENTUK = {
  hari: <><path d="M3 18h18" /><path d="M7 18a5 5 0 0 1 10 0" /><path d="M12 5v4M4.5 9.5l2 2M19.5 9.5l-2 2" /></>,
  rencana: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
  gym: <><path d="M8 12h8" /><path d="M5.5 7v10M8 5.5v13M16 5.5v13M18.5 7v10M3 10.5v3M21 10.5v3" /></>,
  progres: <><path d="M4 4v16h16" /><path d="m7.5 15 4-5 3 2.5L20 6" /></>,
  race: <><path d="M6 21V4" /><path d="M6 5h12l-2.5 4L18 13H6" /></>,
  menu: <><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" /></>,
  tutup: <path d="m6 6 12 12M18 6 6 18" />,
  kurang: <path d="M5 12h14" />,
  tambah: <path d="M5 12h14M12 5v14" />,
  cek: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  cari: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  jeda: <path d="M9 6v12M15 6v12" />,
  main: <path d="m8.5 5.5 10 6.5-10 6.5z" />,
  putar: <><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" /><path d="M19.5 3.5v4h-4" /></>,
  lanjut: <path d="m9 5 7 7-7 7" />,
} satisfies Record<string, ReactNode>;

export type NamaIkon = keyof typeof BENTUK;
export function Ikon({ nama, ukuran = 24 }: { nama: NamaIkon; ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {BENTUK[nama]}
    </svg>
  );
}
