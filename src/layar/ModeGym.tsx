import { useEffect, useState } from 'react';
import { Ikon } from '../komponen/Ikon.tsx';
import { angka } from '../inti/angka.ts';
import { bacaTarget, BEBAN, jedaBawaan } from '../inti/gym.ts';
import type { GerakanLengkap, Turunan } from '../inti/turunan.ts';
import { formatPace, tanggalPendek } from '../inti/waktu.ts';
import { teksBeban, teksTarget } from './HariIni.tsx';

interface SetSelesai { beban: number | null; rep: number }

function Setelan({ nama, nilai, satuan, ubah }: { nama: string; nilai: number; satuan: string; ubah: (arah: 1 | -1) => void }) {
  return (
    <div className="setelan" role="group" aria-label={nama}>
      <button type="button" onClick={() => ubah(-1)} aria-label={`Kurangi ${nama.toLowerCase()}`}><Ikon nama="kurang" ukuran={28} /></button>
      <output aria-live="polite">{angka(nilai, 2)}<small>{satuan}</small></output>
      <button type="button" onClick={() => ubah(1)} aria-label={`Tambah ${nama.toLowerCase()}`}><Ikon nama="tambah" ukuran={28} /></button>
    </div>
  );
}

const teksTerakhir = (g: GerakanLengkap) => {
  if (!g.terakhir) return 'Belum ada';
  const { beban, rep } = g.terakhir.catatan;
  return [beban ? `${angka(beban, 2)} kg` : '', (rep ?? []).filter((r) => r !== null).join(', ')].filter(Boolean).join(' × ');
};

export function ModeGym({ t }: { t: Turunan }) {
  const tanggal = [...t.gym.keys()].find((x) => x >= t.hariIni)!;
  const daftar = t.gym.get(tanggal)!;
  const [posisi, setPosisi] = useState(0);
  const [set, setSet] = useState<Record<number, SetSelesai[]>>({});
  const [ubahan, setUbahan] = useState<Record<number, { beban?: number; rep?: number }>>({});
  const [jeda, setJeda] = useState<{ sampai: number; lama: number } | null>(null);
  const [sekarang, setSekarang] = useState(() => Date.now());

  const g = daftar[posisi]!;
  const target = bacaTarget(g.target);
  const selesai = set[posisi] ?? [];
  const badan = g.saran === 'badan';
  const beban = ubahan[posisi]?.beban ?? (g.saran === 'badan' ? 0 : g.saran);
  const rep = ubahan[posisi]?.rep ?? target.rep;
  const langkahBeban = Math.abs(BEBAN[g.gerakan]?.[1] ?? 1) >= 2.5 ? 2.5 : 1;
  const langkahRep = target.satuan === 'dtk' ? 5 : 1;
  const satuan = (target.satuan === 'dtk' ? 'dtk' : 'rep') + (target.perSisi ? '/sisi' : '');
  const beres = (k: number) => (set[k]?.length ?? 0) >= bacaTarget(daftar[k]!.target).set;
  const semuaSet = selesai.length >= target.set;

  const berjalan = jeda !== null;
  useEffect(() => {
    if (!berjalan) return;
    const id = setInterval(() => setSekarang(Date.now()), 250);
    return () => clearInterval(id);
  }, [berjalan]);
  const sisa = jeda ? Math.max(0, Math.ceil((jeda.sampai - sekarang) / 1000)) : 0;

  const pindah = (k: number) => { setPosisi(k); setJeda(null); };
  const selesaikan = () => {
    setSet({ ...set, [posisi]: [...selesai, { beban: badan ? null : beban, rep }] });
    const lama = jedaBawaan(g.tahap, g.alat) * 1000;
    setSekarang(Date.now());
    setJeda({ sampai: Date.now() + lama, lama });
  };
  const ubah = (apa: 'beban' | 'rep', nilai: number) => setUbahan({ ...ubahan, [posisi]: { ...ubahan[posisi], [apa]: Math.max(0, nilai) } });

  return (
    <main className="gym">
      <header className="gym-kepala">
        <a href="#/" aria-label="Tutup mode gym"><Ikon nama="tutup" /></a>
        <p>{g.sesi === 'Rumah' ? 'Full Body rumah' : `Gym ${g.sesi}`}</p>
        <span className="redup" aria-label={`Gerakan ${posisi + 1} dari ${daftar.length}`}>{posisi + 1}/{daftar.length}</span>
        <div className="gym-langkah" aria-hidden="true">
          {daftar.map((x, k) => <i key={x.gerakan} data-status={beres(k) ? 'selesai' : k === posisi ? 'kini' : undefined} />)}
        </div>
      </header>

      <ol className="gym-daftar">
        {daftar.map((x, k) => (
          <li key={x.gerakan}>
            <button type="button" aria-current={k === posisi ? 'step' : undefined} onClick={() => pindah(k)}>
              <strong>{x.gerakan}</strong><span>{beres(k) ? <Ikon nama="cek" ukuran={20} /> : teksBeban(x.saran)}</span>
              <span className="redup kecil">{teksTarget(x.target)}</span>
            </button>
          </li>
        ))}
      </ol>

      <section className="gym-isi">
        <div>
          <h1>{g.gerakan}</h1>
          <p className="redup">{g.alat}</p>
          <div className="gym-bantuan"><button type="button">Cara</button><button type="button">Alat dipakai orang</button></div>
        </div>
        <dl className="gym-fakta">
          <div><dt>Target</dt><dd>{teksTarget(g.target)}</dd></div>
          <div><dt>Saran, perkiraan</dt><dd>{badan ? 'Berat badan' : teksBeban(g.saran)}</dd></div>
          <div><dt>{g.terakhir ? tanggalPendek(g.terakhir.tanggal) : 'Terakhir'}</dt><dd>{teksTerakhir(g)}</dd></div>
        </dl>
        <ol className="gym-set" aria-label="Set">
          {Array.from({ length: target.set }, (_, k) => {
            const s = selesai[k];
            return <li key={k} data-status={s ? 'selesai' : k === selesai.length ? 'kini' : undefined}>Set {k + 1}<strong>{s ? `${s.beban === null ? '' : `${angka(s.beban, 2)} kg × `}${s.rep}` : `${target.rep} ${satuan}`}</strong></li>;
          })}
        </ol>
      </section>

      <section className="gym-kendali" aria-label="Isi set">
        {jeda && sisa > 0 ? (
          <div className="jeda">
            <p>{semuaSet ? 'Gerakan selesai. Istirahat' : `Istirahat sebelum set ${selesai.length + 1}`}</p>
            <output role="timer">{formatPace(sisa)}</output>
            <div className="jeda-sisa"><i style={{ transform: `scaleX(${(sisa * 1000) / jeda.lama})` }} /></div>
            <div className="jeda-tombol">
              <button type="button" className="tombol tombol-garis" onClick={() => setJeda({ sampai: jeda.sampai + 15000, lama: jeda.lama + 15000 })}>+15 dtk</button>
              <button type="button" className="tombol" onClick={() => setJeda(null)}>Lewati istirahat</button>
            </div>
          </div>
        ) : semuaSet ? (
          <button type="button" className="tombol" disabled={posisi === daftar.length - 1} onClick={() => pindah(posisi + 1)}>{posisi === daftar.length - 1 ? 'Semua gerakan selesai' : `Lanjut: ${daftar[posisi + 1]!.gerakan}`}</button>
        ) : (
          <>
            <div className="pasangan">
              {!badan && <Setelan nama="Beban" nilai={beban} satuan="kg" ubah={(a) => ubah('beban', beban + a * langkahBeban)} />}
              <Setelan nama={target.satuan === 'dtk' ? 'Durasi' : 'Repetisi'} nilai={rep} satuan={satuan} ubah={(a) => ubah('rep', rep + a * langkahRep)} />
            </div>
            <button type="button" className="tombol" onClick={selesaikan}>Set {selesai.length + 1} selesai</button>
          </>
        )}
        <div className="gym-pindah">
          <button type="button" disabled={posisi === 0} onClick={() => pindah(posisi - 1)}>Sebelumnya</button>
          <button type="button" disabled={posisi === daftar.length - 1} onClick={() => pindah(posisi + 1)}>Berikutnya</button>
        </div>
      </section>
    </main>
  );
}
