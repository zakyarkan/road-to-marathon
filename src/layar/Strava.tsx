import { useMemo, useState } from 'react';
import { Grafik, skala, titik } from '../komponen/Grafik.tsx';
import { Bagian, Cari, cocok, Kosong, Saring, Tabel } from '../komponen/Umum.tsx';
import { angka, angkaTetap } from '../inti/angka.ts';
import type { AktivitasStrava, Seed } from '../inti/jenis.ts';
import { lariBersih, lariPerBulan, ukuranTahun } from '../inti/strava.ts';
import { BULAN, BULAN_PENDEK, formatDurasi, formatPace, tanggalPendek } from '../inti/waktu.ts';

const SEKALI = 40;
const tanggalTahun = (t: string) => `${tanggalPendek(t.slice(0, 10))} ${t.slice(0, 4)}`;
const teksPersen = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${angka(Math.abs(x) * 100, 0)}%`;

export default function Strava({ seed }: { seed: Seed }) {
  const a = seed.strava; const an = seed.analisis;
  return (
    <>
      <p className="pembuka">{an.judul}. {an.pengantar}</p>
      <Bagian judul="Tujuh temuan"><dl className="temuan">{an.temuan.map((x) => <div key={x.judul}><dt>{x.judul}</dt><dd>{x.isi}</dd></div>)}</dl></Bagian>
      <Perbandingan a={a} ukuran={an.ukuran} />
      <Bagian judul="Rekor pribadi">
        <Tabel nama="Rekor pribadi" kolom={[{ nama: 'Jarak' }, { nama: 'Waktu', kanan: true, lari: true }, { nama: 'Pace', kanan: true, lari: true }, { nama: 'Tanggal' }, { nama: 'Catatan' }]}
          baris={an.rekor.map((r) => ({ kunci: r.jarak, sel: [r.jarak, formatDurasi(r.detik), `${formatPace(r.detik / r.km)}/km`, tanggalTahun(r.tanggal), r.catatan] }))} />
      </Bagian>
      <PerBulan a={a} />
      <Sebaran a={a} />
      <Aktivitas a={a} />
    </>
  );
}

/** Cara menulis tiap ukuran mengikuti urutan di data: jumlah, km, pace, terjauh, 15 km ke atas, HR, persen. */
function Perbandingan({ a, ukuran }: { a: AktivitasStrava[]; ukuran: string[] }) {
  const [lama, baru] = [ukuranTahun(a, 2025), ukuranTahun(a, 2026)];
  const tulis = (i: number, x: number | null) => (x === null ? '–' : i === 2 ? formatPace(x) : i === 6 ? `${angka(x * 100, 0)}%` : angka(x, i === 5 ? 0 : i === 1 || i === 3 ? 2 : 0));
  const beda = (i: number) => {
    const [x, y] = [lama[i], baru[i]];
    if (x == null || y == null || !x) return '–';
    const d = y - x; const tanda = d > 0 ? '+' : '−';
    return i === 2 ? `${tanda}${formatPace(Math.abs(d))}` : i === 5 ? `${tanda}${angkaTetap(Math.abs(d))}` : i === 6 ? `${tanda}${angka(Math.abs(d) * 100, 0)} poin` : teksPersen(y / x - 1);
  };
  return (
    <Bagian judul="2025 dibanding 2026">
      <Tabel nama="2025 dibanding 2026" kolom={[{ nama: 'Ukuran' }, { nama: '2025', kanan: true, lari: true }, { nama: '2026', kanan: true, lari: true }, { nama: 'Perubahan', kanan: true }]} baris={ukuran.map((u, i) => ({ kunci: u, sel: [u, tulis(i, lama[i] ?? null), tulis(i, baru[i] ?? null), beda(i)] }))} />
    </Bagian>
  );
}

function PerBulan({ a }: { a: AktivitasStrava[] }) {
  const [x25, x26] = useMemo(() => [lariPerBulan(a, 2025), lariPerBulan(a, 2026)], [a]);
  const s = skala(0, Math.max(...x25.map((b) => b.km), ...x26.map((b) => b.km)));
  const w = 100 / 12;
  const batang = (d: { km: number }[], geser: number) => d.map((b, i) => (b.km ? `M${i * w + geser},100V${s.y(b.km)}h${w * 0.36}V100Z` : '')).join('');
  const puncak = x25.reduce((m, b, i) => (b.km > x25[m]!.km ? i : m), 0);
  const baris = [[2026, x26], [2025, x25]] as const;
  return (
    <Bagian judul="Lari per bulan">
      <Grafik skalaY={s} satuan="km" tikX={BULAN_PENDEK.map((b, i) => ({ pos: (i + 0.5) * w, teks: b })).filter((_, i) => i % 2 === 0)} kunci={[{ kelas: 'kunci-rencana-kotak', teks: '2025' }, { kelas: 'kunci-lari', teks: '2026' }]}
        ringkasan={`Bulan terbanyak: ${BULAN[puncak]} 2025, ${angka(x25[puncak]!.km, 0)} km. Hanya lari yang dihitung.`}>
        <path className="grafik-lari" d={batang(x25, w * 0.1)} /><path className="grafik-isi-lari" d={batang(x26, w * 0.52)} />
      </Grafik>
      {baris.map(([tahun, d]) => (
        <details key={tahun} className="lipat"><summary><span>Angka {tahun}</span></summary>
          <Tabel nama={`Lari per bulan ${tahun}`} kolom={[{ nama: 'Bulan' }, { nama: 'Km', kanan: true, lari: true }, { nama: 'Jumlah lari', kanan: true }, { nama: 'Pace /km', kanan: true }, { nama: 'HR rata-rata', kanan: true }, { nama: 'Terjauh', kanan: true }]}
            baris={d.map((b, i) => ({ kunci: BULAN[i]!, sel: [BULAN[i]!, angka(b.km, 2), String(b.jumlah), b.pace ? formatPace(b.pace) : '', b.hr ? angka(b.hr, 0) : '', b.terjauh ? `${angka(b.terjauh, 2)} km` : ''] }))} />
        </details>
      ))}
    </Bagian>
  );
}

function Sebaran({ a }: { a: AktivitasStrava[] }) {
  const lari = useMemo(() => lariBersih(a).filter((x) => x.hr && x.km && x.detik).map((x) => ({ tahun: x.waktu.slice(0, 4), pace: x.detik! / x.km!, hr: x.hr! })), [a]);
  const s = skala(Math.min(...lari.map((x) => x.hr)), Math.max(...lari.map((x) => x.hr)));
  const [cepat, lambat] = [Math.floor(Math.min(...lari.map((x) => x.pace)) / 60) * 60, Math.ceil(Math.max(...lari.map((x) => x.pace)) / 60) * 60];
  const x = (p: number) => ((p - cepat) / (lambat - cepat)) * 100;
  const t = (f: (tahun: string) => boolean) => titik(lari.filter((l) => f(l.tahun)).map((l) => [x(l.pace), s.y(l.hr)]));
  const menit = Array.from({ length: (lambat - cepat) / 60 + 1 }, (_, i) => cepat + i * 60);
  const rata = (tahun: string) => { const l = lari.filter((v) => v.tahun === tahun); return l.length ? `${tahun}: ${formatPace(l.reduce((j, v) => j + v.pace, 0) / l.length)}/km di HR ${angka(l.reduce((j, v) => j + v.hr, 0) / l.length, 0)}` : ''; };
  return (
    <Bagian judul="Pace dan HR" samping="Satu titik, satu lari">
      <Grafik skalaY={s} satuan="bpm" format={(n) => angka(n, 0)} tikX={menit.filter((_, i) => i % Math.ceil(menit.length / 6) === 0).map((m) => ({ pos: x(m), teks: formatPace(m) }))}
        kunci={[{ kelas: 'kunci-titik-redup', teks: '2025 dan sebelumnya' }, { kelas: 'kunci-titik-lari', teks: '2026' }]}
        ringkasan={`Makin ke kiri makin cepat, makin ke atas makin berat. Rata-rata per lari, ${[rata('2025'), rata('2026')].filter(Boolean).join('; ')}.`}>
        <path className="grafik-titik-redup" d={t((y) => y !== '2026')} /><path className="grafik-titik-lari" d={t((y) => y === '2026')} />
      </Grafik>
    </Bagian>
  );
}

function Aktivitas({ a }: { a: AktivitasStrava[] }) {
  const [cari, setCari] = useState(''); const [jenis, setJenis] = useState(''); const [tahun, setTahun] = useState(''); const [hitung, setHitung] = useState('');
  const [tampil, setTampil] = useState(SEKALI);
  const ada = a.filter((x) => (!jenis || x.jenis === jenis) && (!tahun || x.waktu.startsWith(tahun)) && (!hitung || x.dihitung === (hitung === 'ya')) && (!cari || cocok(cari, x.nama, x.jenis, x.catatan, tanggalTahun(x.waktu))));
  const saring = (f: (s: string) => void) => (s: string) => { f(s); setTampil(SEKALI); };
  return (
    <Bagian judul="Semua aktivitas">
      <div className="saringan">
        <Cari label="Cari nama atau tanggal" nilai={cari} ubah={saring(setCari)} />
        <Saring label="Jenis" nilai={jenis} ubah={saring(setJenis)} pilihan={[['', 'Semua jenis'], ...[...new Set(a.map((x) => x.jenis))].map((j): [string, string] => [j, j])]} />
        <Saring label="Tahun" nilai={tahun} ubah={saring(setTahun)} pilihan={[['', 'Semua tahun'], ...[...new Set(a.map((x) => x.waktu.slice(0, 4)))].map((j): [string, string] => [j, j])]} />
        <Saring label="Dihitung" nilai={hitung} ubah={saring(setHitung)} pilihan={[['', 'Semua'], ['ya', 'Dihitung'], ['tidak', 'Tidak dihitung']]} />
      </div>
      <p className="redup kecil" role="status">{ada.length} aktivitas</p>
      {!ada.length && <Kosong>Tidak ada aktivitas yang cocok. Coba kosongkan saringannya.</Kosong>}
      <ul className="daftar aktivitas">
        {ada.slice(0, tampil).map((x) => (
          <li key={x.waktu + x.link}>
            <a href={x.link} target="_blank" rel="noreferrer">
              <span className="nama">{x.nama || x.jenis}<small>{tanggalTahun(x.waktu)} {x.waktu.slice(11, 16).replace(':', '.')}, {x.jenis}</small>{x.catatan && <small>{x.catatan}</small>}{!x.dihitung && <small className="nada-waspada">Tidak dihitung</small>}</span>
              <span className="aktivitas-angka">
                <span className={x.jenis === 'Lari' ? 'lari' : undefined}>{[x.km ? `${angka(x.km, 2)} km` : '', x.detik ? formatDurasi(x.detik) : ''].filter(Boolean).join(', ')}</span>
                <small>{[x.km && x.detik && (x.jenis === 'Lari' || x.jenis === 'Jalan') ? `${formatPace(x.detik / x.km)}/km` : '', x.hr ? `HR ${x.hr}${x.hrMaks ? `, maks ${x.hrMaks}` : ''}` : '', x.elevasi ? `naik ${angka(x.elevasi, 0)} m` : '', x.cadence ? `${x.cadence} spm` : ''].filter(Boolean).join(', ')}</small>
              </span>
              <span className="sr">Buka di Strava, tab baru</span>
            </a>
          </li>
        ))}
      </ul>
      {ada.length > tampil && <button type="button" className="tombol tombol-garis" onClick={() => setTampil(tampil + SEKALI)}>Tampilkan {Math.min(SEKALI, ada.length - tampil)} lagi</button>}
    </Bagian>
  );
}
