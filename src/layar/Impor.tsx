import { useRef, useState } from 'react';
import { ambilBelakang } from '../data/gudang.ts';
import type { Seed } from '../inti/jenis.ts';
import { periksaSeed, type HasilKontrol } from '../inti/kontrol.ts';
import { angka, jumlah } from '../inti/angka.ts';

type Langkah = { tahap: 'pilih'; galat?: string } | { tahap: 'periksa'; seed: Seed; kontrol: HasilKontrol[] } | { tahap: 'tulis'; selesai: number; total: number };

/** Pilih berkas, ulangi semua angka kontrol, tunjukkan ringkasannya, baru menulis. */
export function Impor({ selesai }: { selesai?: () => void }) {
  const berkas = useRef<HTMLInputElement>(null);
  const [l, setL] = useState<Langkah>({ tahap: 'pilih' });
  const pilih = async (f: File | undefined) => {
    if (!f) return;
    try { const seed = JSON.parse(await f.text()) as Seed; setL({ tahap: 'periksa', seed, kontrol: periksaSeed(seed) }); }
    catch { setL({ tahap: 'pilih', galat: 'Berkas ini bukan seed.json yang utuh. Buat ulang dengan npm run ekstrak, lalu pilih lagi.' }); }
  };
  const tulis = async (seed: Seed) => {
    setL({ tahap: 'tulis', selesai: 0, total: 1 });
    try { await ambilBelakang()!.impor(seed, (s, total) => setL({ tahap: 'tulis', selesai: s, total })); selesai?.(); setL({ tahap: 'pilih' }); }
    catch (e) { setL({ tahap: 'pilih', galat: (e as { code?: string }).code === 'permission-denied' ? 'Server menolak menulis. Cek blok aturan marathon di Firebase Console.' : 'Impor terputus. Cek sambungan, lalu ulangi. Mengulang itu aman.' }); }
  };
  if (l.tahap === 'tulis') return <div className="tumpuk" role="status"><p>Menulis isi rencana, {l.selesai} dari {l.total} dokumen</p><progress max={l.total} value={l.selesai} aria-label="Kemajuan impor" /></div>;
  if (l.tahap === 'periksa') {
    const gagal = l.kontrol.filter((k) => !k.cocok); const s = l.seed;
    return (
      <div className="tumpuk">
        {gagal.length ? <>
          <p className="nada-bahaya" role="alert">{gagal.length} dari {l.kontrol.length} angka kontrol tidak cocok, jadi berkas ini tidak diimpor.</p>
          <ul className="butir">{gagal.map((k) => <li key={k.nama}>{k.nama}: harus {k.harus}, dapat {k.dapat}</li>)}</ul>
        </> : <>
          <p role="status"><strong>{l.kontrol.length} angka kontrol cocok.</strong></p>
          <dl className="fakta">{([['Hari', s.rencana.length], ['Total lari', `${angka(jumlah(s.rencana.map((h) => h.km ?? 0)))} km`], ['Baris gym', s.logGym.length], ['Gerakan di Kamus', s.kamus.length], ['Butir panduan', jumlah(s.panduan.bagian.map((b) => b.butir.length))], ['Aktivitas Strava', s.strava.length]] as const).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{typeof v === 'number' ? angka(v) : v}</dd></div>)}</dl>
        </>}
        <div className="berjajar">
          {!gagal.length && <button type="button" className="tombol" onClick={() => void tulis(s)}>Impor isi rencana</button>}
          <button type="button" className="tombol tombol-garis" onClick={() => setL({ tahap: 'pilih' })}>Pilih berkas lain</button>
        </div>
      </div>
    );
  }
  return (
    <div className="tumpuk">
      {l.galat && <p className="nada-bahaya" role="alert">{l.galat}</p>}
      <button type="button" className="tombol" onClick={() => berkas.current?.click()}>Pilih seed.json</button>
      <input ref={berkas} type="file" accept="application/json,.json" hidden onChange={(e) => { void pilih(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}
