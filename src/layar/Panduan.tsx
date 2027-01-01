import { useEffect, useState } from 'react';
import { Kepala } from '../komponen/Kepala.tsx';
import { Bagian, Cari, cocok, Kosong } from '../komponen/Umum.tsx';
import { slug } from '../inti/gym.ts';
import type { PropsLayar } from './HariIni.tsx';

export function Panduan({ seed, t, rute }: PropsLayar & { rute: string[] }) {
  const [cari, setCari] = useState('');
  const p = seed.panduan;
  const tujuan = rute[1];
  useEffect(() => {
    if (!tujuan) return;
    const e = document.getElementById(`p-${tujuan}`);
    e?.scrollIntoView({ block: 'start' }); e?.focus({ preventScroll: true });
  }, [tujuan]);
  const ada = p.bagian.map((b) => ({ ...b, butir: b.butir.filter((x) => !cari || cocok(cari, b.judul, x.judul, x.isi)) })).filter((b) => b.butir.length);
  return (
    <>
      <Kepala t={t} />
      <h1 className="judul-halaman" tabIndex={-1}>{p.judul}</h1>
      <div className="saringan"><Cari label="Cari di panduan" nilai={cari} ubah={setCari} /></div>
      {!cari && <nav className="isi-panduan" aria-label="Isi panduan"><ol>{p.bagian.map((b) => <li key={b.judul}><a className="tautan" href={`#/panduan/${slug(b.judul)}`}>{b.judul}</a></li>)}</ol></nav>}
      {!ada.length && <Kosong>Tidak ada yang cocok dengan “{cari}”.</Kosong>}
      {ada.map((b) => (
        <Bagian key={b.judul} judul={b.judul} id={`p-${slug(b.judul)}`}>
          <dl className="temuan">{b.butir.map((x) => <div key={x.judul}><dt>{x.judul}</dt><dd>{x.isi}</dd></div>)}</dl>
        </Bagian>
      ))}
    </>
  );
}
