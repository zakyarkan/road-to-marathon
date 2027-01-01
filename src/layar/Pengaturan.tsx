import { useState } from 'react';
import { ambilBelakang, simpan, useKeadaan } from '../data/gudang.ts';
import { Isian } from '../komponen/Isian.tsx';
import { Kepala, PilihTema, StatusSinkron } from '../komponen/Kepala.tsx';
import { Bagian } from '../komponen/Umum.tsx';
import type { Pengaturan as IsiPengaturan } from '../inti/jenis.ts';
import { Cadangan } from './Cadangan.tsx';
import type { PropsLayar } from './HariIni.tsx';
import { Impor } from './Impor.tsx';

export function Pengaturan({ seed, t }: PropsLayar) {
  const { akun } = useKeadaan();
  const [impor, setImpor] = useState(false);
  const p = t.pengaturan; const k = seed.makan.keterangan; const c = seed.pace.catatan;
  const s = (n: keyof IsiPengaturan) => (v: number | undefined) => simpan('pengaturan', [n], v);
  return (
    <>
      <Kepala t={t} />
      <h1 className="judul-halaman" tabIndex={-1}>Pengaturan</h1>
      <Bagian judul="Lari">
        <div className="isian isian-dua">
          <Isian label="HR maksimal" jenis="angka" min={120} maks={230} nilai={p.hrMaks} simpan={s('hrMaks')} keterangan={c.hrMaks} />
          <Isian label="Target marathon" jenis="durasi" contoh="4:59:00" nilai={p.targetMarathonDetik} simpan={s('targetMarathonDetik')} keterangan={c.target} />
        </div>
      </Bagian>
      <Bagian judul="Badan dan makan">
        <div className="isian isian-tiga">
          <Isian label="Tinggi, cm" jenis="angka" desimal={1} min={120} maks={220} nilai={p.tinggi} simpan={s('tinggi')} />
          <Isian label="Umur" jenis="angka" min={10} maks={100} nilai={p.umur} simpan={s('umur')} keterangan={k.umur} />
          <Isian label="Faktor aktivitas" jenis="angka" desimal={2} min={1} maks={2.5} nilai={p.faktorAktivitas} simpan={s('faktorAktivitas')} keterangan={k.faktorAktivitas} />
        </div>
      </Bagian>
      <Bagian judul="Surplus kalori per fase" samping="kkal per hari">
        <div className="isian isian-tiga">{seed.makan.fase.map((f) => <Isian key={f.fase} label={f.fase} jenis="angka" min={0} maks={1500} nilai={p.surplus?.[f.fase] ?? f.surplus} simpan={(v) => simpan('pengaturan', ['surplus', f.fase], v)} />)}</div>
        <p className="redup kecil di-bawah">Isian yang dikosongkan kembali ke angka awal.</p>
      </Bagian>
      <Bagian judul="Tampilan"><PilihTema /></Bagian>
      <Bagian judul="Cadangan catatan"><Cadangan /></Bagian>
      <Bagian judul="Isi rencana">
        {impor ? <Impor selesai={() => setImpor(false)} /> : <div className="tumpuk"><p className="redup">Impor ulang hanya mengganti isi rencana. Catatanmu tidak disentuh.</p><button type="button" className="tombol tombol-garis" onClick={() => setImpor(true)}>Impor ulang</button></div>}
      </Bagian>
      <Bagian judul="Akun">
        <div className="tumpuk"><p>{akun ?? 'Belum masuk'}</p><p><StatusSinkron /></p><button type="button" className="tombol tombol-garis" onClick={() => void ambilBelakang()?.keluar()}>Keluar</button></div>
      </Bagian>
    </>
  );
}
