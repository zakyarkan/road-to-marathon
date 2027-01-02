// Kalender sebulan di Hari ini: hari yang selesai terisi warna, dengan streak harian di bawah tanggal hari ini.
import { useRef, useState } from 'react';
import { statusHari, type StatusHari } from '../inti/ringkasan.ts';
import type { Catatan, Turunan } from '../inti/turunan.ts';
import { BULAN, bulanDari, namaHariPendek, tanggalPanjang } from '../inti/waktu.ts';
import { Ikon } from './Ikon.tsx';

const SEPEKAN = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const KATA: Record<StatusHari, string> = { selesai: 'selesai', sebagian: 'selesai sebagian', istirahat: 'rest day', terlewat: 'terlewat', belum: 'belum dikerjakan' };
const tanggalSaja = (t: string) => Number(t.slice(8));

/** `kini` = hari yang sedang tampil di Hari ini. Di luar tahun rencana itu hari pertama atau terakhirnya, jadi tanggalnya tidak ditulis besar. */
export function Kalender({ t, catatan, kini }: { t: Turunan; catatan: Catatan; kini: string }) {
  const bulanIni = bulanDari(kini);
  const [bulan, setBulan] = useState(bulanIni);
  const judul = useRef<HTMLHeadingElement>(null);
  const isi = t.hari.filter((h) => bulanDari(h.tanggal) === bulan);
  return (
    <section className="hari-kalender" aria-labelledby="jk">
      <div className="kal">
        <div className="kal-kepala">
          <h2 className="subjudul" id="jk" ref={judul} tabIndex={-1} aria-live="polite">{BULAN[bulan - 1]}</h2>
          <div className="kal-tanggal">
            {bulan !== bulanIni
              ? <button type="button" className="tautan" onClick={() => { setBulan(bulanIni); judul.current?.focus(); }}>Ke hari ini</button>
              : kini === t.hariIni && <p><span className="sr">Hari ini tanggal </span>{tanggalSaja(kini)}</p>}
          </div>
          <p className="kal-streak" data-padam={t.streak ? undefined : 'ya'}><Ikon nama="api" /><span><span className="sr">Streak </span><strong>{t.streak}</strong> hari</span></p>
          <div className="kal-panah">
            <button type="button" aria-label="Bulan sebelumnya" disabled={bulan === 1} onClick={() => setBulan(bulan - 1)}><Ikon nama="mundur" ukuran={20} /></button>
            <button type="button" aria-label="Bulan berikutnya" disabled={bulan === 12} onClick={() => setBulan(bulan + 1)}><Ikon nama="lanjut" ukuran={20} /></button>
          </div>
        </div>
        <div className="kal-isi">
          <div className="kal-pekan" aria-hidden="true">{SEPEKAN.map((h) => <span key={h}>{h}</span>)}</div>
          <ol className="kal-kisi">
            {isi.map((h, i) => {
              const s = statusHari(h, catatan.hari, t.hariIni);
              return (
                <li key={h.tanggal} data-status={s} data-nanti={h.tanggal > t.hariIni ? 'ya' : undefined} aria-current={h.tanggal === t.hariIni ? 'date' : undefined}
                  style={i ? undefined : { gridColumnStart: SEPEKAN.indexOf(namaHariPendek(h.tanggal)) + 1 }}>
                  <span aria-hidden="true">{tanggalSaja(h.tanggal)}</span><span className="sr">{tanggalPanjang(h.tanggal)}, {KATA[s]}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
