import { useEffect, useRef, useState } from 'react';
import { simpan, useKeadaan, type Sinkron } from '../data/gudang.ts';
import { pasangTema, temaTersimpan } from '../data/tema.ts';
import type { Tema } from '../inti/jenis.ts';
import type { Turunan } from '../inti/turunan.ts';
import { tanggalPendek } from '../inti/waktu.ts';
import { Ikon, type NamaIkon } from './Ikon.tsx';
import { Pilihan } from './Umum.tsx';

const teksSinkron = (s: Sinkron): string => {
  switch (s.jenis) {
    case 'tersinkron': return `Tersinkron ${s.jam}`;
    case 'menyimpan': return 'Menyimpan…';
    case 'menyambung': return 'Menyambung…';
    case 'offline': return s.menunggu ? `Offline, ${s.menunggu} perubahan menunggu` : 'Offline';
    case 'ditolak': return 'Server menolak akun ini';
    case 'galat': return s.pesan;
    case 'contoh': return 'Data contoh, tidak disimpan';
  }
};
const IKON_SINKRON: Record<Sinkron['jenis'], NamaIkon> = {
  tersinkron: 'awan-beres', menyimpan: 'awan-jalan', menyambung: 'awan-jalan', offline: 'awan-putus', contoh: 'awan-putus', ditolak: 'awan-galat', galat: 'awan-galat',
};
export function StatusSinkron({ ikon = false }: { ikon?: boolean }) {
  const { sinkron } = useKeadaan();
  const nada = sinkron.jenis === 'ditolak' || sinkron.jenis === 'galat' ? 'nada-bahaya' : sinkron.jenis === 'offline' ? 'nada-waspada' : 'redup';
  return <span className={`sinkron ${nada}`} role="status">{ikon ? <><Ikon nama={IKON_SINKRON[sinkron.jenis]} /><span>{teksSinkron(sinkron)}</span></> : teksSinkron(sinkron)}</span>;
}

export function PilihTema() {
  const { dok } = useKeadaan();
  const tema = (dok.pengaturan?.tema as Tema | undefined) ?? temaTersimpan();
  return <Pilihan nama="Tema" nilai={tema} pilihan={[['sistem', 'Sistem'], ['terang', 'Terang'], ['gelap', 'Gelap']]} ubah={(t) => { pasangTema(t); simpan('pengaturan', ['tema'], t); }} />;
}

export function Kepala({ t }: { t: Turunan }) {
  const [buka, setBuka] = useState(false);
  const wadah = useRef<HTMLDivElement>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!buka) return;
    const luar = (e: Event) => { if (!wadah.current?.contains(e.target as Node)) setBuka(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setBuka(false); tombol.current?.focus(); } };
    document.addEventListener('pointerdown', luar); document.addEventListener('focusin', luar); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', luar); document.removeEventListener('focusin', luar); document.removeEventListener('keydown', esc); };
  }, [buka]);
  return (
    <header className="kepala">
      <p className="kepala-tanggal"><time dateTime={t.hariIni}>{tanggalPendek(t.hariIni)}</time><StatusSinkron /></p>
      <span className="sisa redup">{t.dasbor.hariMenujuRace} hari lagi</span>
      <div className="menu" ref={wadah}>
        <button ref={tombol} type="button" aria-label="Menu" aria-expanded={buka} aria-controls={buka ? 'menu-utama' : undefined} onClick={() => setBuka(!buka)}><Ikon nama="menu" /></button>
        {buka && (
          <div className="menu-isi" id="menu-utama">
            <a href="#/panduan" onClick={() => setBuka(false)}>Panduan</a>
            <a href="#/pengaturan" onClick={() => setBuka(false)}>Pengaturan</a>
            <PilihTema />
          </div>
        )}
      </div>
    </header>
  );
}
