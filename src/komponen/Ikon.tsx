import type { ReactNode } from 'react';

const AWAN = <path d="M7 19a4.5 4.5 0 0 1-.7-8.95 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 19z" />;
const BENTUK = {
  hari: <><path d="M3 18h18" /><path d="M7 18a5 5 0 0 1 10 0" /><path d="M12 5v4M4.5 9.5l2 2M19.5 9.5l-2 2" /></>,
  rencana: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
  gym: <><path d="M8 12h8" /><path d="M5.5 7v10M8 5.5v13M16 5.5v13M18.5 7v10M3 10.5v3M21 10.5v3" /></>,
  progres: <><path d="M4 4v16h16" /><path d="m7.5 15 4-5 3 2.5L20 6" /></>,
  race: <><path d="M6 21V4" /><path d="M6 5h12l-2.5 4L18 13H6" /></>,
  panduan: <><path d="M12 6.5C10 5 7 4.5 3.5 4.5v13C7 17.5 10 18 12 19.5c2-1.5 5-2 8.5-2v-13C17 4.5 14 5 12 6.5z" /><path d="M12 6.5v13" /></>,
  pengaturan: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  'awan-beres': <>{AWAN}<path d="m9.5 14 2 2 3.5-3.5" /></>,
  'awan-jalan': <>{AWAN}<path d="M12 16.5v-4M10.25 14 12 12.25 13.75 14" /></>,
  'awan-putus': <>{AWAN}<path d="m4.5 4.5 15 17" /></>,
  'awan-galat': <>{AWAN}<path d="M12 11.5v2.5M12 16.5h.01" /></>,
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
  mundur: <path d="m15 5-7 7 7 7" />,
  api: <path stroke="none" fill="currentColor" fillRule="evenodd" d="M12 2c1 3.5 3.2 5 4.7 6.8 1.5 1.9 2.8 3.7 2.8 6.4a7.5 7.5 0 0 1-15 0c0-2.2.8-3.9 2-5.3.6 1.3 1.3 2 2.3 2.4C8.6 8.5 9.7 5 12 2zM12 20.5a2.9 2.9 0 0 0 2.9-2.9c0-1.7-1.4-2.5-2.3-4.1-.4 1.5-3.5 2.1-3.5 4.2A2.9 2.9 0 0 0 12 20.5z" />,
} satisfies Record<string, ReactNode>;

export type NamaIkon = keyof typeof BENTUK;
export function Ikon({ nama, ukuran = 24 }: { nama: NamaIkon; ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {BENTUK[nama]}
    </svg>
  );
}
