import { useEffect, useMemo, useState } from 'react';
import { keCatatan } from './data/bentuk.ts';
import { useKeadaan } from './data/gudang.ts';
import { useRute } from './data/rute.ts';
import { pasangTema, temaTersimpan } from './data/tema.ts';
import { Kerangka } from './komponen/Kerangka.tsx';
import { Penjaga } from './komponen/Penjaga.tsx';
import { VersiBaru } from './komponen/VersiBaru.tsx';
import { denganIstilah } from './inti/istilah.ts';
import type { Tema } from './inti/jenis.ts';
import { hitung } from './inti/turunan.ts';
import { hariIniJakarta } from './inti/waktu.ts';
import { Gym } from './layar/Gym.tsx';
import { HariIni } from './layar/HariIni.tsx';
import { Ditolak, Masuk, MulaiKosong } from './layar/Masuk.tsx';
import { PintuModeGym } from './layar/ModeGym.tsx';
import { Panduan } from './layar/Panduan.tsx';
import { Pengaturan } from './layar/Pengaturan.tsx';
import { Progres } from './layar/Progres.tsx';
import { Race } from './layar/Race.tsx';
import { Rencana } from './layar/Rencana.tsx';

const JUDUL: Record<string, string> = { rencana: 'Rencana', gym: 'Gym', progres: 'Progres', race: 'Race', panduan: 'Panduan', pengaturan: 'Pengaturan' };
const tanggalKini = () => (import.meta.env.DEV && new URLSearchParams(location.search).get('hari')) || hariIniJakarta();

/** Tanggal ikut berganti kalau aplikasi dibiarkan terbuka melewati tengah malam. */
function useHariIni() {
  const [hari, setHari] = useState(tanggalKini);
  useEffect(() => {
    const cek = () => setHari(tanggalKini());
    const jam = setInterval(cek, 30000);
    document.addEventListener('visibilitychange', cek);
    return () => { clearInterval(jam); document.removeEventListener('visibilitychange', cek); };
  }, []);
  return hari;
}

export const App = () => <><Penjaga utuh><Isi /></Penjaga><VersiBaru /></>;

function Isi() {
  const k = useKeadaan();
  const rute = useRute();
  const hariIni = useHariIni();
  const catatan = useMemo(() => keCatatan(k.dok), [k.dok]);
  const isi = useMemo(() => k.isi && denganIstilah(k.isi), [k.isi]);
  const t = useMemo(() => isi && hitung(isi, catatan, hariIni), [isi, catatan, hariIni]);
  const halaman = rute[0] === 'gym' && rute[1] === 'sesi' ? 'sesi' : rute[0] ?? '';

  const tema = k.dok.pengaturan?.tema as Tema | undefined;
  useEffect(() => { if (tema && tema !== temaTersimpan()) pasangTema(tema); }, [tema]);

  const [lalu, setLalu] = useState<string | null>(null);
  useEffect(() => {
    document.title = JUDUL[halaman] ? `${JUDUL[halaman]} · Road to Marathon 2027` : 'Road to Marathon 2027';
    // Pindah halaman mulai dari atas dan memberi tahu pembaca layar lewat judulnya. Buka lembar tidak ikut menggulir.
    if (lalu !== null && lalu !== halaman) { scrollTo(0, 0); document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }
    setLalu(halaman);
  }, [halaman, lalu]);

  if (k.tahap === 'keluar') return <Masuk />;
  if (k.tahap === 'ditolak') return <Ditolak />;
  if (k.tahap === 'kosong') return <MulaiKosong />;
  if (!isi || !t) return <main className="pintu"><h1 className="judul-halaman">Road to Marathon 2027</h1><p className={k.pesan ? 'nada-bahaya' : 'redup'} role="status">{k.pesan || 'Membuka catatan…'}</p></main>;

  const p = { seed: isi, t, catatan };
  if (halaman === 'sesi') return <Penjaga key="sesi" tempat={rute.join('/')} utuh><PintuModeGym {...p} rute={rute} /></Penjaga>;
  const layar = halaman === 'rencana' ? <Rencana {...p} rute={rute} /> : halaman === 'gym' ? <Gym {...p} rute={rute} /> : halaman === 'progres' ? <Progres {...p} rute={rute} />
    : halaman === 'race' ? <Race {...p} /> : halaman === 'panduan' ? <Panduan {...p} rute={rute} /> : halaman === 'pengaturan' ? <Pengaturan {...p} /> : <HariIni {...p} />;
  return <Kerangka aktif={JUDUL[halaman] ? `#/${halaman}` : '#/'}><Penjaga tempat={rute.join('/')}>{layar}</Penjaga></Kerangka>;
}
