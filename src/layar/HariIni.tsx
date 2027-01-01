import { useState } from 'react';
import { Ikon } from '../komponen/Ikon.tsx';
import { Profil } from '../komponen/Profil.tsx';
import { angka, angkaTetap } from '../inti/angka.ts';
import { nadaEvaluasi } from '../inti/evaluasi.ts';
import type { Seed } from '../inti/jenis.ts';
import type { Catatan, GerakanLengkap, Turunan } from '../inti/turunan.ts';
import { BULAN, bulanDari, formatDurasi, formatPace, tanggalPendek } from '../inti/waktu.ts';

export const teksTarget = (t: string) => t.replace('×', ' × ');
export const teksBeban = (s: GerakanLengkap['saran']) => (s === 'badan' ? 'badan' : `${angka(s, 2)} kg`);
const persen = (x: number | null) => (x === null ? '–' : `${Math.floor(x * 100 + 0.5)}%`);

function Centang({ teks, lari, awal }: { teks: string; lari?: boolean; awal: boolean }) {
  const [nilai, setNilai] = useState(awal);
  return (
    <label className={`centang ${lari ? 'untuk-lari' : ''}`}>
      <input type="checkbox" checked={nilai} onChange={(e) => setNilai(e.target.checked)} />
      <span className="kotak"><Ikon nama="cek" ukuran={20} /></span>
      {teks}
    </label>
  );
}

export function HariIni({ seed, t, catatan }: { seed: Seed; t: Turunan; catatan: Catatan }) {
  const i = Math.max(0, t.hari.findIndex((h) => h.tanggal === t.hariIni));
  const h = t.hari[i]!;
  const isi = catatan.hari[h.tanggal] ?? {};
  const gerakan = t.gym.get(h.tanggal) ?? [];
  const d = t.dasbor;
  const kini = t.minggu.find((m) => m.minggu === h.minggu)!;

  return (
    <>
      <header className="kepala">
        <time dateTime={h.tanggal}>{tanggalPendek(h.tanggal)}</time>
        <span className="sisa redup">{d.hariMenujuRace} hari lagi</span>
        <button type="button" aria-label="Menu: Panduan dan Pengaturan"><Ikon nama="menu" /></button>
      </header>

      <div className="hari">
        <section className="hari-judul">
          <h1>{h.sesi}</h1>
          <p>{h.detail}</p>
          {h.info && <p className="hari-info">{h.info}</p>}
          {h.lari && (
            <dl className="target-lari">
              {h.km !== null && <div><dt>Jarak</dt><dd>{angka(h.km)} km</dd></div>}
              {h.targetPace && <div><dt>Pace, perkiraan</dt><dd>{h.targetPace}</dd></div>}
              {h.targetHR && <div><dt>Target HR</dt><dd>{h.targetHR}</dd></div>}
            </dl>
          )}
        </section>

        <section className="hari-profil" aria-label="Setahun latihan"><Profil key={h.tanggal} minggu={t.minggu} kini={kini.minggu} /></section>

        {h.lari && (
          <section className="hari-lari" aria-labelledby="jl">
            <h2 className="subjudul" id="jl">Catatan lari</h2>
            <Centang teks="Lari selesai" lari awal={!!isi.lari} />
            <div className="isian">
              <label>Km<input inputMode="decimal" defaultValue={isi.km ? angka(isi.km, 2) : ''} placeholder="0" /></label>
              <label>Durasi<input inputMode="text" defaultValue={isi.durasiDetik ? formatDurasi(isi.durasiDetik) : ''} placeholder="42:30" /></label>
              <label>HR rata-rata<input inputMode="numeric" defaultValue={isi.hr ?? ''} placeholder="0" /></label>
              <label>RPE, 1–10<input inputMode="numeric" defaultValue={isi.rpe ?? ''} placeholder="0" /></label>
              <label>Nyeri, 0–10<input inputMode="numeric" defaultValue={isi.nyeri ?? ''} placeholder="0" /></label>
              <label className="lebar">Catatan<textarea defaultValue={isi.catatan ?? ''} /></label>
            </div>
            {h.paceAktual && <p className="redup" style={{ marginTop: 'var(--j4)' }}>Pace kamu {formatPace(h.paceAktual)} per km</p>}
            {h.evaluasi && <p className={`evaluasi nada-${nadaEvaluasi(h.evaluasi)}`}>{h.evaluasi}</p>}
          </section>
        )}

        {gerakan.length > 0 && (
          <section className="hari-gerakan" aria-labelledby="jg">
            <div className="bagian-kepala"><h2 className="subjudul" id="jg">Gerakan hari ini</h2><span className="redup kecil">Saran beban</span></div>
            <ul className="gerakan">
              {gerakan.map((g) => (
                <li key={g.gerakan}>
                  <span className="nama">{g.gerakan}</span><span className="alat">{g.alat}</span>
                  <span className="redup">{teksTarget(g.target)}</span><span className="beban">{teksBeban(g.saran)}</span>
                </li>
              ))}
            </ul>
            <p className="perkiraan redup kecil">{seed.program.aturan[1]!.replace(/^\d+\.\s*/, '')}</p>
          </section>
        )}

        {h.gym && (
          <section className="hari-aksi" aria-label="Sesi gym">
            <a className="tombol" href="#/gym/sesi">Mulai sesi gym</a>
            <Centang teks="Gym selesai" awal={!!isi.gym} />
            {!h.lari && h.evaluasi && <p className={`evaluasi nada-${nadaEvaluasi(h.evaluasi)}`}>{h.evaluasi}</p>}
          </section>
        )}

        <section className="hari-angka" aria-label="Angka utama">
          <dl className="angka-utama">
            <div><dt>target minggu ini {d.targetBeratMingguIni === null ? '–' : `${angkaTetap(d.targetBeratMingguIni)} kg`}</dt><dd>{d.beratTerakhir === null ? '–' : angkaTetap(d.beratTerakhir)}<small>kg</small></dd></div>
            <div><dt>dari {d.sesiGymTotal} sesi gym</dt><dd>{d.sesiGymSelesai}</dd></div>
            <div><dt>dari {angka(d.kmRencana, 0)} km lari</dt><dd className="lari">{angka(d.kmTahunIni, 0)}<small>km</small></dd></div>
          </dl>
          <p className="redup kecil" style={{ marginTop: 'var(--j3)' }}>Kepatuhan {persen(d.kepatuhan)}, target 85%. Fase {d.fase.slice(2)}.</p>
        </section>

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
            <thead><tr><th>Bulan</th><th>Fokus</th><th className="kanan">Km</th><th className="kanan">Sesi gym</th><th className="kanan">Target berat</th><th className="kanan">Kepatuhan</th></tr></thead>
            <tbody>
              {t.bulan.map((b) => {
                const target = seed.mingguan.findLast((m) => m.mulai <= (b.bulan === 12 ? '2028-01-01' : `2027-${String(b.bulan + 1).padStart(2, '0')}-01`))!.targetBerat;
                return (
                  <tr key={b.bulan} data-kini={bulanDari(h.tanggal) === b.bulan ? 'ya' : undefined}>
                    <th scope="row">{BULAN[b.bulan - 1]}</th><td className="fokus">{seed.fokusBulan[b.bulan - 1]}</td>
                    <td className="kanan lari">{angka(b.kmAktual, 0)}/{angka(b.kmTarget, 0)} km</td><td className="kanan">{b.gymSelesai}/{b.gymTarget} gym</td>
                    <td className="kanan pelengkap">{angkaTetap(target)} kg</td><td className="kanan pelengkap">{persen(b.kepatuhan)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
