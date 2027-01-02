import { useState } from 'react';
import { CatatanGym, CatatanLari, CatatanMingguan, DaftarGerakan, kePanduan, persen, PilihRabu, TargetLari, TombolSesi, UbahJadwal } from '../komponen/Hari.tsx';
import { Kalender } from '../komponen/Kalender.tsx';
import { Kepala } from '../komponen/Kepala.tsx';
import { Lembar } from '../komponen/Lembar.tsx';
import { Profil } from '../komponen/Profil.tsx';
import { angka, angkaTetap } from '../inti/angka.ts';
import type { Seed } from '../inti/jenis.ts';
import type { Catatan, Turunan } from '../inti/turunan.ts';
import { BULAN, bulanDari, namaHari, tanggalPendek, tanggalPanjang } from '../inti/waktu.ts';

export interface PropsLayar { seed: Seed; t: Turunan; catatan: Catatan }

export function HariIni({ seed, t, catatan }: PropsLayar) {
  const [ubah, setUbah] = useState(false);
  const urut = t.hari.findIndex((h) => h.tanggal === t.hariIni);
  const i = urut >= 0 ? urut : t.hariIni < t.hari[0]!.tanggal ? 0 : t.hari.length - 1;
  const h = t.hari[i]!;
  const isi = catatan.hari[h.tanggal] ?? {};
  const gerakan = t.gym.get(h.tanggal) ?? [];
  const d = t.dasbor;
  const kini = t.minggu.find((m) => m.minggu === h.minggu)!;
  const nama = namaHari(h.tanggal);

  return (
    <>
      <Kepala t={t} />
      <div className="hari">
        <section className="hari-judul">
          <h1 tabIndex={-1}>{h.sesi}</h1>
          <p>{h.detail}</p>
          {h.info && <p className="hari-info">{h.info}</p>}
          <TargetLari h={h} />
          <p className="hari-tautan">
            <button type="button" className="tautan" onClick={() => setUbah(true)}>{h.diubah ? 'Jadwal diubah' : 'Ubah jadwal'}</button>
            {nama === 'Senin' && <a className="tautan" href={kePanduan(seed, /mobilitas/i)}>Mobilitas Senin</a>}
          </p>
        </section>

        {nama === 'Senin' && <section className="hari-minggu" aria-labelledby="jm"><h2 className="subjudul" id="jm">Timbang pagi ini</h2><CatatanMingguan key={h.minggu} minggu={h.minggu} isi={catatan.minggu[h.minggu] ?? {}} apa="timbang" /></section>}

        <section className="hari-profil" aria-label="Setahun latihan"><Profil key={h.tanggal} minggu={t.minggu} kini={kini.minggu} /></section>

        {h.lari && (
          <section className="hari-lari" aria-labelledby="jl">
            <h2 className="subjudul" id="jl">Catatan lari</h2>
            <CatatanLari key={h.tanggal} h={h} isi={isi} seed={seed} />
          </section>
        )}

        {gerakan.length > 0 && (
          <section className="hari-gerakan" aria-labelledby="jg">
            <div className="bagian-kepala"><h2 className="subjudul" id="jg">Gerakan hari ini</h2><span className="redup kecil">Saran beban</span></div>
            <PilihRabu h={h} isi={isi} seed={seed} />
            <DaftarGerakan gerakan={gerakan} tanggal={h.tanggal} seed={seed} />
          </section>
        )}

        {h.gym && (
          <section className="hari-aksi" aria-label="Sesi gym">
            <TombolSesi tanggal={h.tanggal} gerakan={gerakan} selesai={!!isi.gym} />
            <CatatanGym key={h.tanggal} h={h} isi={isi} seed={seed} />
          </section>
        )}

        <div className="hari-samping">
          <section className="hari-angka" aria-label="Angka utama">
            <dl className="angka-utama">
              <div><dt>target minggu ini {d.targetBeratMingguIni === null ? '–' : `${angkaTetap(d.targetBeratMingguIni)} kg`}</dt><dd>{d.beratTerakhir === null ? '–' : angkaTetap(d.beratTerakhir)}<small>kg</small></dd></div>
              <div><dt>dari {d.sesiGymTotal} sesi gym</dt><dd>{d.sesiGymSelesai}</dd></div>
              <div><dt>dari {angka(d.kmRencana, 0)} km lari</dt><dd className="lari">{angka(d.kmTahunIni, 0)}<small>km</small></dd></div>
            </dl>
            <p className="redup kecil di-bawah">Kepatuhan {persen(d.kepatuhan)}, target 85%. Fase {d.fase.replace(/^\d /, '')}. {kini.streak ? `${kini.streak} minggu beruntun di atas 80%. ` : ''}<a className="tautan" href={`#/rencana/mingguan/${h.minggu}`}>Catatan minggu {h.minggu}</a></p>
          </section>
          <Kalender t={t} catatan={catatan} kini={h.tanggal} />
        </div>

        {nama === 'Minggu' && <section className="hari-minggu hari-refleksi" aria-labelledby="jm"><h2 className="subjudul" id="jm">Tutup minggu {h.minggu}</h2><CatatanMingguan key={h.minggu} minggu={h.minggu} isi={catatan.minggu[h.minggu] ?? {}} apa="refleksi" /></section>}

        <section className="hari-tujuh" aria-labelledby="jt">
          <div className="bagian-kepala"><h2 className="subjudul" id="jt">Tujuh hari ke depan</h2></div>
          <ul className="tujuh">
            {t.hari.slice(i + 1, i + 8).map((x) => (
              <li key={x.tanggal}>
                <a href={`#/rencana/${x.tanggal}`} className={x.jenis === 'Istirahat' ? 'istirahat' : undefined}>
                  <span className="redup">{tanggalPendek(x.tanggal).replace(',', '')}</span><span>{x.sesi}</span>
                  <span className="lari">{x.km ? `${angka(x.km)} km` : ''}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="hari-bulan" aria-labelledby="jb">
          <div className="bagian-kepala"><h2 className="subjudul" id="jb">Per bulan</h2></div>
          <table className="bulan">
            <thead><tr><th scope="col">Bulan</th><th scope="col">Fokus</th><th scope="col" className="kanan">Km</th><th scope="col" className="kanan">Sesi gym</th><th scope="col" className="kanan">Target berat</th><th scope="col" className="kanan">Kepatuhan</th></tr></thead>
            <tbody>
              {t.bulan.map((b, k) => (
                <tr key={b.bulan} data-kini={bulanDari(h.tanggal) === b.bulan ? 'ya' : undefined}>
                  <th scope="row">{BULAN[k]}</th><td className="fokus">{seed.fokusBulan[k]}</td>
                  <td className="kanan lari">{angka(b.kmAktual, 0)}/{angka(b.kmTarget, 0)} km</td><td className="kanan">{b.gymSelesai}/{b.gymTarget} gym</td>
                  <td className="kanan pelengkap">{angkaTetap(t.timbangan[k]!.target)} kg</td><td className="kanan pelengkap">{persen(b.kepatuhan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      {ubah && <Lembar judul="Ubah jadwal" atas={tanggalPanjang(h.tanggal)} tutup={() => setUbah(false)}><UbahJadwal key={h.tanggal} h={h} isi={isi} seed={seed} /></Lembar>}
    </>
  );
}
