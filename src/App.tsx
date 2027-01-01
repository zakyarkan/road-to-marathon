import { useEffect, useMemo, useState } from 'react';
import { Kerangka } from './komponen/Kerangka.tsx';
import { HariIni } from './layar/HariIni.tsx';
import { ModeGym } from './layar/ModeGym.tsx';
import { hitung, type Catatan } from './inti/turunan.ts';
import type { Seed } from './inti/jenis.ts';

const bacaRute = () => location.hash.replace(/^#/, '') || '/';

export function App() {
  const [rute, setRute] = useState(bacaRute);
  const [data, setData] = useState<{ seed: Seed; catatan: Catatan; hariIni: string } | null>(null);
  const [galat, setGalat] = useState('');
  useEffect(() => {
    const ganti = () => setRute(bacaRute());
    addEventListener('hashchange', ganti);
    return () => removeEventListener('hashchange', ganti);
  }, []);
  useEffect(() => {
    if (import.meta.env.DEV) import('./data/lokal.ts').then((m) => m.muatLokal()).then(setData, (e: Error) => setGalat(e.message));
  }, []);
  const t = useMemo(() => data && hitung(data.seed, data.catatan, data.hariIni), [data]);

  if (!data || !t) return <main className="isi"><h1 className="subjudul" style={{ paddingTop: 'var(--j7)' }}>Road to Marathon 2027</h1>{galat && <p>{galat}</p>}</main>;
  if (rute === '/gym/sesi') return <ModeGym t={t} />;
  return <Kerangka aktif="#/"><HariIni seed={data.seed} t={t} catatan={data.catatan} /></Kerangka>;
}
