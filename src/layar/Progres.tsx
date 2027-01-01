import { lazy, Suspense } from 'react';
import { simpan } from '../data/gudang.ts';
import { persen } from '../komponen/Hari.tsx';
import { Grafik, jalur, skala, titik } from '../komponen/Grafik.tsx';
import { Isian } from '../komponen/Isian.tsx';
import { Kepala } from '../komponen/Kepala.tsx';
import { Bagian, Subnav, Tabel } from '../komponen/Umum.tsx';
import { angka, angkaTetap, jumlah } from '../inti/angka.ts';
import type { NamaZonaHR } from '../inti/jenis.ts';
import { beratMinimalNormal, bmi } from '../inti/makan.ts';
import { BULAN, BULAN_PENDEK, formatDurasi, formatPace, tanggalPendek } from '../inti/waktu.ts';
import { Aturan } from './Gym.tsx';
import type { PropsLayar } from './HariIni.tsx';

const Strava = lazy(() => import('./Strava.tsx'));
const TUJUAN: [string, string][] = [['#/progres', 'Berat & makan'], ['#/progres/lari', 'Lari'], ['#/progres/strava', 'Riwayat Strava']];

export function Progres({ rute, ...p }: PropsLayar & { rute: string[] }) {
  const bagian = rute[1] === 'lari' || rute[1] === 'strava' ? rute[1] : 'berat';
  return (
    <>
      <Kepala t={p.t} />
      <h1 className="judul-halaman" tabIndex={-1}>Progres</h1>
      <Subnav nama="Bagian progres" tujuan={TUJUAN} aktif={bagian === 'berat' ? '#/progres' : `#/progres/${bagian}`} />
      {bagian === 'berat' ? <Berat {...p} /> : bagian === 'lari' ? <Lari {...p} /> : <Suspense fallback={<p className="redup" role="status">Membuka riwayat…</p>}><Strava seed={p.seed} /></Suspense>}
    </>
  );
}

/** Tanda bulan di sumbu minggu: posisi minggu pertama tiap bulan. */
export const tikBulan = (minggu: { mulai: string }[]) => minggu.flatMap((m, i) => (i === 0 || m.mulai.slice(5, 7) !== minggu[i - 1]!.mulai.slice(5, 7) ? [{ pos: (i / (minggu.length - 1)) * 100, teks: BULAN_PENDEK[Number(m.mulai.slice(5, 7)) - 1]! }] : [])).filter((_, i) => i % 2 === 0);

function Berat({ seed, t, catatan }: PropsLayar) {
  const m = seed.makan; const p = t.pengaturan; const d = t.dasbor;
  const batas = beratMinimalNormal(p.tinggi);
  const isi = t.minggu.map((x, i) => [i, catatan.minggu[x.minggu]?.berat] as const).filter((x): x is readonly [number, number] => !!x[1]);
  const semua = [...t.minggu.map((x) => x.targetBerat), ...isi.map((x) => x[1]), batas];
  const s = skala(Math.min(...semua), Math.max(...semua));
  const x = (i: number) => (i / (t.minggu.length - 1)) * 100;
  const fase = d.fase;
  const jam = [...new Set(m.menu.map((b) => b.jam))];
  const total = (k: 'kkal' | 'protein' | 'karbo' | 'lemak') => jumlah(m.menu.map((b) => b[k]));
  return (
    <>
      <p className="pembuka">{m.pengantar}</p>
      <Bagian judul="Berat dan targetnya">
        <Grafik skalaY={s} satuan="kg" tikX={tikBulan(t.minggu)}
          kunci={[{ kelas: 'kunci-otot', teks: 'Timbangan' }, { kelas: 'kunci-target', teks: 'Target' }, { kelas: 'kunci-batas', teks: `BMI normal mulai ${angkaTetap(batas)} kg` }]}
          ringkasan={d.beratTerakhir === null ? 'Belum ada timbangan.' : `Berat terakhir ${angkaTetap(d.beratTerakhir)} kg, target minggu ini ${angkaTetap(d.targetBeratMingguIni ?? 0)} kg, target akhir tahun ${angkaTetap(t.minggu.at(-1)!.targetBerat)} kg.`}>
          <path className="grafik-batas" d={`M0,${s.y(batas)}H100`} />
          <path className="grafik-target" d={jalur(t.minggu.map((w, i) => [x(i), s.y(w.targetBerat)]))} />
          <path className="grafik-otot" d={jalur(isi.map(([i, b]) => [x(i), s.y(b)]))} /><path className="grafik-titik-otot" d={titik(isi.map(([i, b]) => [x(i), s.y(b)]))} />
        </Grafik>
      </Bagian>
      <Bagian judul="Data kamu" samping={<a className="tautan" href="#/pengaturan">Ubah di Pengaturan</a>}>
        <dl className="fakta fakta-ket">
          {([
            ['Berat terakhir', d.beratTerakhir === null ? '–' : `${angkaTetap(d.beratTerakhir)} kg`, ''], ['Target berat minggu ini', d.targetBeratMingguIni === null ? '–' : `${angkaTetap(d.targetBeratMingguIni)} kg`, ''],
            ['BMI sekarang', d.beratTerakhir === null ? '–' : angkaTetap(bmi(d.beratTerakhir, p.tinggi)), m.keterangan.bmi], ['Berat minimal BMI normal', `${angkaTetap(batas)} kg`, m.keterangan.beratMinimal],
            ['Tinggi', `${angka(p.tinggi)} cm`, ''], ['Umur', angka(p.umur, 0), m.keterangan.umur], ['Faktor aktivitas harian', angka(p.faktorAktivitas, 2), m.keterangan.faktorAktivitas],
          ] as const).map(([n, v, k]) => <div key={n}><dt>{n}</dt><dd>{v}</dd>{k && <dd className="redup kecil">{k}</dd>}</div>)}
        </dl>
      </Bagian>
      <Bagian judul="Kebutuhan makan per fase" samping="Semua perkiraan">
        <Tabel nama="Kebutuhan makan per fase" kini={fase} kolom={[{ nama: 'Fase' }, { nama: 'Lari per minggu', kanan: true, lari: true }, { nama: 'Berat rata-rata', kanan: true }, { nama: 'Kebutuhan', kanan: true }, { nama: 'Surplus', kanan: true }, { nama: 'Target makan', kanan: true }, { nama: 'Protein', kanan: true }, { nama: 'Karbo', kanan: true }, { nama: 'Lemak', kanan: true }]}
          baris={t.makan.map((f) => ({ kunci: f.fase, sel: [f.fase, `${angka(f.lariPerMinggu)} km`, `${angkaTetap(f.berat)} kg`, `${angka(f.kebutuhan)} kkal`, `${angka(f.surplus)} kkal`, <strong key="t">{angka(f.target)} kkal</strong>, `${f.protein} g`, `${f.karbo} g`, `${f.lemak} g`] }))} />
        <p className="redup kecil di-bawah">{m.catatanKebutuhan}</p>
      </Bagian>
      <Bagian judul="Timbangan bulanan">
        <Tabel nama="Timbangan bulanan" kolom={[{ nama: 'Bulan' }, { nama: 'Target akhir bulan', kanan: true }, { nama: 'Berat kamu', kanan: true }, { nama: 'Selisih', kanan: true }, { nama: 'Saran' }]}
          baris={t.timbangan.map((b, i) => ({ kunci: BULAN[i]!, sel: [BULAN[i]!, `${angkaTetap(b.target)} kg`, b.berat === null ? '' : `${angkaTetap(b.berat)} kg`, b.selisih === null ? '' : `${b.selisih > 0 ? '+' : ''}${angkaTetap(b.selisih).replace('-', '−')} kg`, b.saran] }))} />
        <p className="redup kecil di-bawah">{m.catatanTimbangan}</p>
      </Bagian>
      <Bagian judul={m.judulMenu} samping={`${angka(total('kkal'))} kkal`}>
        {jam.map((j) => (
          <div key={j} className="program-sesi"><h3>{j}</h3>
            <Tabel nama={j} kolom={[{ nama: 'Makanan' }, { nama: 'Kkal', kanan: true }, { nama: 'Protein', kanan: true }, { nama: 'Karbo', kanan: true }, { nama: 'Lemak', kanan: true }]}
              baris={m.menu.filter((b) => b.jam === j).map((b) => ({ kunci: b.makanan, sel: [b.makanan, angka(b.kkal), `${b.protein} g`, `${b.karbo} g`, `${b.lemak} g`] }))} />
          </div>
        ))}
        <p className="di-bawah"><strong>Total {angka(total('kkal'))} kkal</strong>, protein {total('protein')} g, karbo {total('karbo')} g, lemak {total('lemak')} g</p>
        <p className="redup kecil di-bawah">{m.catatanMenu}</p>
      </Bagian>
      <Bagian judul="Penambah kalori"><ul className="daftar daftar-dua">{m.penambah.map((b) => <li key={b.nama}><div><span className="nama">{b.nama}</span><span>{angka(b.kkal)} kkal</span></div></li>)}</ul></Bagian>
      <Bagian judul="Aturan main"><Aturan butir={m.aturan} /></Bagian>
    </>
  );
}

const ZONA: NamaZonaHR[] = ['pemulihan', 'easy', 'long', 'marathon', 'tempo', 'interval'];
function Lari({ seed, t, catatan }: PropsLayar) {
  const p = seed.pace;
  const puncak = Math.max(...t.minggu.map((m) => Math.max(m.longRunTarget, m.longRunAktual)));
  const s = skala(0, puncak);
  const lebar = 100 / t.minggu.length;
  const terjauh = Math.max(...t.minggu.map((m) => m.longRunAktual));
  const berikut = t.minggu.find((m) => m.mulai > t.hariIni && m.longRunTarget);
  return (
    <>
      <p className="pembuka">{p.catatan.pembuka}</p>
      <Bagian judul="Tes dan pace" samping="Pace per km, perkiraan dari tes">
        <ol className="tes">
          {t.pace.map((b, i) => (
            <li key={b.tanggal}>
              <div className="tes-kepala">
                <div><h3>{b.nama}</h3><p className="redup kecil">{tanggalPendek(b.tanggal)}{i === 0 ? ' 2026' : ''}</p></div>
                <div className="isian isian-satu"><Isian label="Hasil" jenis="durasi" contoh={b.km > 10 ? '2:15:00' : '29:30'} nilai={b.hasilDetik ?? undefined} simpan={(n) => simpan('tes', ['lari', b.tanggal], n)} /></div>
              </div>
              <dl className="fakta fakta-rapat">{([['Easy', b.teks.easy], ['Long run', b.teks.long], ['Marathon', b.teks.marathon], ['Tempo', b.teks.tempo], ['Interval', b.teks.interval]] as const).map(([n, v]) => <div key={n}><dt>{n}</dt><dd className="lari">{v}</dd></div>)}
                {b.vdotHasil && <div><dt>VDOT</dt><dd>{angkaTetap(b.vdotHasil)}</dd></div>}</dl>
              {i === 0 && <p className="redup kecil">{p.catatan.easy}</p>}
            </li>
          ))}
        </ol>
      </Bagian>
      <Bagian judul="Zona HR" samping={<a className="tautan" href="#/pengaturan">HR maksimal {t.pengaturan.hrMaks}</a>}>
        <Tabel nama="Zona HR" kolom={[{ nama: 'Zona' }, { nama: 'HR', lari: true }, { nama: 'Rasanya' }, { nama: 'Porsi' }]} baris={p.zona.map((z, i) => ({ kunci: z.nama, sel: [z.nama, t.zona[ZONA[i]!].join('–'), z.rasa, z.porsi] }))} />
      </Bagian>
      <Bagian judul={p.judulAerobik}>
        <ol className="tes">
          {p.aerobik.map((a, i) => {
            const kunci = a.tanggal ?? `tambahan-${i - p.aerobik.findIndex((x) => x.tanggal === null) + 1}`;
            const c = catatan.tes.aerobik[kunci] ?? {};
            const tetap = a.paceDetik !== null;
            return (
              <li key={kunci}>
                <div className="tes-kepala"><div><h3>{a.keterangan}</h3>{a.tanggal && <p className="redup kecil">{tanggalPendek(a.tanggal)} {a.tanggal.slice(0, 4)}</p>}</div>
                  {tetap && <p className="lari"><strong>{formatPace(a.paceDetik!)}</strong> per km, HR {a.hr}</p>}</div>
                {!tetap && (
                  <div className="isian isian-tiga">
                    {!a.tanggal && <Isian label="Tanggal" jenis="tanggal" nilai={c.tanggal} simpan={(n) => simpan('tes', ['aerobik', kunci, 'tanggal'], n)} />}
                    <Isian label="Pace per km" jenis="durasi" contoh="8:15" nilai={c.paceDetik} simpan={(n) => simpan('tes', ['aerobik', kunci, 'paceDetik'], n)} />
                    <Isian label="HR rata-rata" jenis="angka" min={40} maks={230} contoh="150" nilai={c.hr} simpan={(n) => simpan('tes', ['aerobik', kunci, 'hr'], n)} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </Bagian>
      <Bagian judul="Long run per minggu">
        <Grafik skalaY={s} satuan="km" tikX={tikBulan(t.minggu)} kunci={[{ kelas: 'kunci-lari', teks: 'Dijalani' }, { kelas: 'kunci-rencana', teks: 'Target' }]}
          ringkasan={`Terjauh sejauh ini ${angka(terjauh)} km. Target terjauh ${angka(puncak)} km${berikut ? `, minggu depan ${angka(berikut.longRunTarget)} km` : ''}.`}>
          <path className="grafik-isi-lari" d={t.minggu.map((m, i) => (m.longRunAktual ? `M${i * lebar + lebar * 0.15},100V${s.y(m.longRunAktual)}h${lebar * 0.7}V100Z` : '')).join('')} />
          <path className="grafik-lari" d={t.minggu.map((m, i) => (m.longRunTarget ? `M${i * lebar + lebar * 0.05},${s.y(m.longRunTarget)}h${lebar * 0.9}` : '')).join('')} />
        </Grafik>
        <details className="lipat"><summary><span>Angkanya per minggu</span></summary>
          <Tabel nama="Long run per minggu" kolom={[{ nama: 'Minggu' }, { nama: 'Target', kanan: true, lari: true }, { nama: 'Dijalani', kanan: true, lari: true }, { nama: 'Kepatuhan', kanan: true }]} baris={t.minggu.map((m) => ({ kunci: String(m.minggu), sel: [`Minggu ${m.minggu}`, `${angka(m.longRunTarget)} km`, m.longRunAktual ? `${angka(m.longRunAktual)} km` : '', persen(m.kepatuhan)] }))} />
        </details>
      </Bagian>
      <p className="redup kecil">{p.catatan.format}</p>
      <p className="sr">Target marathon {formatDurasi(t.pengaturan.targetMarathonDetik)}.</p>
    </>
  );
}
