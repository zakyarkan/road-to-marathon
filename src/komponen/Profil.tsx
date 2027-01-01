import { useState, type PointerEvent } from 'react';
import { angka } from '../inti/angka.ts';
import { TANGGAL_RACE } from '../inti/ringkasan.ts';
import type { Turunan } from '../inti/turunan.ts';
import { BULAN_PENDEK, bulanDari, tambahHari } from '../inti/waktu.ts';

type Minggu = Turunan['minggu'][number];
const HARI_RACE = `${Number(TANGGAL_RACE.slice(8))} ${BULAN_PENDEK[bulanDari(TANGGAL_RACE) - 1]}`;

/** Kurva monoton: melewati tiap titik tanpa pernah melampauinya, jadi puncak dan lembahnya jujur. */
function kurva(t: [number, number][]): string {
  const n = t.length;
  if (n < 2) return n ? `M${t[0]![0]},${t[0]![1]}` : '';
  const d = t.slice(1).map((p, i) => (p[1] - t[i]![1]) / (p[0] - t[i]![0]));
  const m = t.map((_, i) => (i === 0 ? d[0]! : i === n - 1 ? d[n - 2]! : d[i - 1]! * d[i]! <= 0 ? 0 : (2 * d[i - 1]! * d[i]!) / (d[i - 1]! + d[i]!)));
  return t.slice(1).reduce((s, p, i) => {
    const [x0, y0] = t[i]!; const h = (p[0] - x0) / 3;
    return `${s}C${x0 + h},${y0 + m[i]! * h} ${p[0] - h},${p[1] - m[i + 1]! * h} ${p[0]},${p[1]}`;
  }, `M${t[0]![0]},${t[0]![1]}`);
}
export const rentangMinggu = (m: Minggu) => {
  const akhir = m.minggu === 0 ? '2027-01-03' : tambahHari(m.mulai, 6);
  const [a, b] = [bulanDari(m.mulai), bulanDari(akhir)];
  return `${Number(m.mulai.slice(8))}${a === b ? '' : ` ${BULAN_PENDEK[a - 1]}`}–${Number(akhir.slice(8))} ${BULAN_PENDEK[b - 1]}`;
};

export function Profil({ minggu, kini }: { minggu: Minggu[]; kini: number }) {
  const [pilih, setPilih] = useState(kini);
  // Minggu di bawah kursor. Hanya dilihat sebentar: begitu kursor pergi, tampilannya kembali ke yang dipilih.
  const [lewat, setLewat] = useState<number | null>(null);
  const tampil = lewat ?? pilih;
  const lebar = minggu.length - 1;
  const race = minggu.findLastIndex((x) => x.mulai <= TANGGAL_RACE);
  const puncak = Math.max(...minggu.map((m) => Math.max(m.kmTarget, m.kmAktual)));
  const y = (km: number) => 100 - (km / puncak) * 100;
  const persen = (i: number) => `${(i / lebar) * 100}%`;
  const rencana = kurva(minggu.map((m, i) => [i, y(m.kmTarget)]));
  const jalan = minggu.slice(0, kini + 1).map((m, i): [number, number] => [i, y(m.kmAktual)]);
  const m = minggu[tampil]!;
  const fase = minggu.filter((x, i) => i > 0 && x.fase !== minggu[i - 1]!.fase);
  const isi = (w: Minggu) => { const sudah = w.minggu <= kini; return !w.kmTarget && !(sudah && w.kmAktual) ? 'Tanpa lari' : sudah ? `${angka(w.kmAktual)} dari ${angka(w.kmTarget)} km` : `${angka(w.kmTarget)} km`; };
  const dipilih = minggu[pilih]!;
  // Jari tidak bisa lewat tanpa menyentuh, jadi sentuhan tetap memakai input gesernya saja.
  const ikuti = (e: PointerEvent<HTMLInputElement>) => {
    if (e.pointerType === 'touch') return;
    const b = e.currentTarget.parentElement!.getBoundingClientRect();
    setLewat(Math.min(lebar, Math.max(0, Math.round(((e.clientX - b.left) / b.width) * lebar))));
  };

  return (
    <figure>
      <figcaption className="profil-kepala">
        <p>Minggu {m.minggu}, {rentangMinggu(m)}</p>
        <p className="lari">{isi(m)}</p>
        <p className="redup kecil" style={{ flexBasis: '100%' }}>{m.fokus}</p>
      </figcaption>
      <div className="profil-bidang">
        <svg viewBox={`0 0 ${lebar} 100`} preserveAspectRatio="none" aria-hidden="true">
          {kini > 0 && <path className="profil-jalan" d={`${kurva(jalan)}L${kini},100L0,100Z`} />}
          <path className="profil-rencana" d={rencana} vectorEffect="non-scaling-stroke" />
          <path className="profil-dasar" d={`M0,100H${lebar}`} vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="profil-puncak" style={{ left: persen(race) }}>Marathon, {HARI_RACE}</p>
        <span className="profil-tiang" style={{ left: persen(race), bottom: `${100 - y(minggu[race]!.kmTarget)}%` }} />
        {tampil !== kini && <span className="profil-pilih" style={{ left: persen(tampil) }} />}
        <span className="profil-titik" style={{ left: persen(kini), top: `${y(kini > 0 ? minggu[kini]!.kmAktual : 0)}%` }} />
        <input className="profil-geser" type="range" min={0} max={lebar} value={pilih} onChange={(e) => { setPilih(Number(e.target.value)); setLewat(null); }}
          onPointerMove={ikuti} onPointerLeave={() => setLewat(null)}
          aria-label="Pilih minggu" aria-valuetext={`Minggu ${dipilih.minggu}, ${rentangMinggu(dipilih)}, ${isi(dipilih)}, fase ${dipilih.fase.slice(2)}`} />
      </div>
      {/* Nomor fase berdiri di garis seperti penanda km. Di HP namanya ditulis di bawahnya, di layar lebar langsung di sampingnya. */}
      <ol className="profil-fase" aria-hidden="true">
        {fase.map((f) => (
          <li key={f.fase} data-kini={minggu[kini]!.fase === f.fase ? 'ya' : undefined} style={{ left: persen(f.minggu) }}>
            {f.fase.slice(0, 1)}<span> {f.fase.slice(2)}</span>
          </li>
        ))}
      </ol>
      <ol className="profil-nama" aria-hidden="true">
        {fase.map((f) => <li key={f.fase} data-kini={minggu[kini]!.fase === f.fase ? 'ya' : undefined}>{f.fase}</li>)}
      </ol>
      <p className="sr">
        Profil setahun: km per minggu dari minggu 0 sampai {lebar}. Puncaknya {angka(puncak)} km di minggu marathon, {HARI_RACE}. Sekarang minggu {kini}, fase {minggu[kini]!.fase.slice(2)}.
      </p>
    </figure>
  );
}
