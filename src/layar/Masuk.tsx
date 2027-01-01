import { useState } from 'react';
import { ambilBelakang, useKeadaan } from '../data/gudang.ts';
import { StatusSinkron } from '../komponen/Kepala.tsx';
import { Impor } from './Impor.tsx';

/** Tanpa login tidak ada satu pun data yang tampil. */
export function Masuk() {
  const { pesan } = useKeadaan();
  const [sibuk, setSibuk] = useState(false);
  const masuk = async () => { setSibuk(true); await ambilBelakang()?.masuk(); setSibuk(false); };
  return (
    <main className="pintu">
      <h1 className="judul-halaman" tabIndex={-1}>Road to Marathon 2027</h1>
      <p className="redup">Aplikasi ini untuk satu orang. Masuk dengan akunmu untuk membuka rencana dan catatan.</p>
      <button type="button" className="tombol" disabled={sibuk} onClick={() => void masuk()}>{sibuk ? 'Menunggu Google…' : 'Masuk dengan Google'}</button>
      {pesan && <p className="nada-bahaya" role="alert">{pesan}</p>}
    </main>
  );
}

export function MulaiKosong() {
  return (
    <main className="pintu">
      <h1 className="judul-halaman" tabIndex={-1}>Rencanamu belum ada</h1>
      <p className="redup">Pilih seed.json dari laptop. Isinya diperiksa dulu, baru ditulis ke ruangmu sendiri. Ini cukup sekali, perangkat lain langsung ikut.</p>
      <Impor />
      <p><StatusSinkron /></p>
      <button type="button" className="tautan" onClick={() => void ambilBelakang()?.keluar()}>Keluar</button>
    </main>
  );
}

export function Ditolak() {
  const { akun } = useKeadaan();
  return (
    <main className="pintu">
      <h1 className="judul-halaman" tabIndex={-1}>Server menolak akun ini</h1>
      <p className="redup">{akun ? `Kamu masuk sebagai ${akun}. ` : ''}Kalau akunnya sudah benar, blok aturan marathon belum terpasang di Firebase Console. Pasang, lalu coba lagi.</p>
      <button type="button" className="tombol" onClick={() => ambilBelakang()?.cobaLagi()}>Coba lagi</button>
      <button type="button" className="tombol tombol-garis" onClick={() => void ambilBelakang()?.keluar()}>Ganti akun</button>
    </main>
  );
}
