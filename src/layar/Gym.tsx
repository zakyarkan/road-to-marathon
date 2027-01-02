import { useMemo, useState } from 'react';
import { pergi } from '../data/rute.ts';
import { DetailGerakan } from '../komponen/DetailGerakan.tsx';
import { teksBeban, teksHasil, teksTarget, TombolSesi } from '../komponen/Hari.tsx';
import { Kepala } from '../komponen/Kepala.tsx';
import { Lembar } from '../komponen/Lembar.tsx';
import { Bagian, Cari, cocok, Kosong, Subnav, Tabel } from '../komponen/Umum.tsx';
import { slug, tahapGym } from '../inti/gym.ts';
import { istilah } from '../inti/istilah.ts';
import { bagianGym, namaSesiGym, SESI_GYM } from '../inti/jadwal.ts';
import type { BarisProgram, SesiGym } from '../inti/jenis.ts';
import { catatanTerisi } from '../inti/turunan.ts';
import { tanggalPanjang, tanggalPendek } from '../inti/waktu.ts';
import type { PropsLayar } from './HariIni.tsx';

const TUJUAN: [string, string][] = [['#/gym', 'Riwayat'], ['#/gym/program', 'Program'], ['#/gym/kamus', 'Kamus']];

export function Gym({ seed, t, catatan, rute }: PropsLayar & { rute: string[] }) {
  const bagian = rute[1] === 'program' ? 'program' : rute[1] === 'kamus' ? 'kamus' : 'riwayat';
  const dasar = bagian === 'kamus' ? '/gym/kamus' : '/gym';
  const s = bagian === 'kamus' ? rute[2] : rute[1] === 'gerakan' ? rute[2] : undefined;
  const nama = s && ([...t.riwayat.keys(), ...seed.kamus.map((k) => k.gerakan)].find((g) => slug(g) === s));
  const kamus = nama ? seed.kamus.find((k) => k.gerakan === nama) : undefined;
  return (
    <>
      <Kepala t={t} />
      <h1 className="judul-halaman" tabIndex={-1}>Gym</h1>
      <Subnav nama="Bagian gym" tujuan={TUJUAN} aktif={bagian === 'riwayat' ? '#/gym' : `#/gym/${bagian}`} />
      {bagian === 'riwayat' ? <Riwayat t={t} catatan={catatan} /> : bagian === 'program' ? <Program seed={seed} t={t} /> : <Kamus seed={seed} t={t} />}
      {nama && <Lembar kunci={nama} judul={istilah(nama)} atas={kamus?.otot} tutup={() => pergi(dasar)}><DetailGerakan key={nama} nama={nama} kamus={kamus} t={t} /></Lembar>}
    </>
  );
}

const SEKALI = 10;

/** Sesi yang sudah dikerjakan, terbaru di atas. Gerakan dan sarannya ada di Kamus. */
function Riwayat({ t, catatan }: Pick<PropsLayar, 't' | 'catatan'>) {
  const [cari, setCari] = useState('');
  const [tampil, setTampil] = useState(SEKALI);
  const sesi = [...t.gym].find(([tanggal]) => tanggal >= t.hariIni && !catatan.hari[tanggal]?.gym);
  const hari = sesi && t.hari.find((h) => h.tanggal === sesi[0]);
  const berikut = sesi?.[0];
  const selesai = useMemo(() => t.hari.flatMap((h) => {
    const isi = catatan.hari[h.tanggal];
    const semua = t.gym.get(h.tanggal) ?? [];
    const dicatat = semua.filter((g) => catatanTerisi(g.catatan));
    // Sesi yang sedang berjalan sudah tampil di kartu teratas.
    return semua.length && (isi?.gym || dicatat.length) && h.tanggal !== berikut ? [{ h, isi, semua, dicatat, nama: bagianGym(h.sesi) }] : [];
  }).reverse(), [t, catatan, berikut]);
  const ada = selesai.filter((x) => !cari || cocok(cari, x.nama, tanggalPanjang(x.h.tanggal), ...x.dicatat.flatMap((g) => [g.gerakan, istilah(g.gerakan)])));
  return (
    <>
      {hari && (
        <section className="gym-berikut" aria-label="Sesi berikutnya">
          <div><p className="redup">{hari.tanggal === t.hariIni ? 'Hari ini' : tanggalPendek(hari.tanggal)}</p><p className="subjudul">{hari.sesi}</p></div>
          <TombolSesi tanggal={hari.tanggal} gerakan={sesi[1]} selesai={false} />
        </section>
      )}
      {!selesai.length ? <Kosong>Belum ada sesi gym yang selesai. Setelah sesi pertama, beban dan rep-nya tercatat di sini.</Kosong> : (
        <>
          <div className="saringan"><Cari label="Cari sesi atau gerakan" nilai={cari} ubah={setCari} /></div>
          <p className="redup kecil" role="status">{ada.length} sesi</p>
          {!ada.length && <Kosong>Tidak ada sesi yang cocok dengan “{cari}”.</Kosong>}
        </>
      )}
      {ada.slice(0, tampil).map(({ h, isi, semua, dicatat, nama }) => {
        // Di hari yang juga ada lari, RPE, nyeri, dan catatannya milik lari.
        const ket = [
          !isi?.gym && 'Belum dicentang selesai', dicatat.length > 0 && dicatat.length < semua.length && `${dicatat.length} dari ${semua.length} gerakan dicatat`,
          !h.lari && isi?.rpe !== undefined && `RPE ${isi.rpe}`, !h.lari && isi?.nyeri !== undefined && `nyeri ${isi.nyeri}`,
        ].filter(Boolean);
        return (
          <Bagian key={h.tanggal} judul={<>{nama}<span className="sr">, {tanggalPendek(h.tanggal)}</span></>} samping={<a className="tautan" href={`#/rencana/${h.tanggal}`}>{tanggalPendek(h.tanggal)}</a>}>
            {dicatat.length > 0 ? (
              <ul className="daftar daftar-dua">
                {dicatat.map((g) => <li key={g.kunci}><a href={`#/gym/gerakan/${slug(g.gerakan)}`}><span className="nama">{istilah(g.gerakan)}<small>{teksTarget(g.target)}</small></span><span className="beban">{teksHasil(g.catatan)}</span></a></li>)}
              </ul>
            ) : <p className="redup">Beban dan rep tidak dicatat.</p>}
            {ket.length > 0 && <p className="redup kecil riwayat-ket">{ket.join(', ').replace(/^n/, 'N')}</p>}
            {!h.lari && isi?.catatan && <p className="redup kecil riwayat-ket">{isi.catatan}</p>}
          </Bagian>
        );
      })}
      {ada.length > tampil && <button type="button" className="tombol tombol-garis" onClick={() => setTampil(tampil + SEKALI)}>Tampilkan {Math.min(SEKALI, ada.length - tampil)} lagi</button>}
    </>
  );
}

function TabelProgram({ nama, tabel }: { nama: string; tabel: BarisProgram[] }) {
  const sesi = [...new Set(tabel.map((b) => b.sesi))];
  return sesi.map((s) => (
    <div key={s} className="program-sesi">
      <h3>{s}</h3>
      <Tabel nama={`${nama}, ${s}`} kolom={[{ nama: 'Gerakan' }, { nama: 'Alat' }, { nama: 'Set × rep' }, { nama: 'Beban awal', kanan: true }]}
        baris={tabel.filter((b) => b.sesi === s).map((b) => ({ kunci: b.gerakan, sel: [<a href={`#/gym/kamus/${slug(b.gerakan)}`}>{istilah(b.gerakan)}</a>, b.alat, teksTarget(b.target.replace(/\s*×\s*/, '×')), b.bebanAwal] }))} />
    </div>
  ));
}

function Program({ seed, t }: Pick<PropsLayar, 'seed' | 't'>) {
  const p = seed.program;
  const minggu = t.hari.find((h) => h.tanggal === t.hariIni)?.minggu ?? 0;
  const kini = tahapGym(minggu, 'Gym');
  return (
    <div className="teks-panjang">
      <p className="pembuka">{p.judul}. {p.pengantar}</p>
      <Bagian judul="Pembagian minggu">
        <Tabel nama="Pembagian minggu" kolom={[{ nama: 'Hari' }, { nama: 'Sesi' }, { nama: 'Tempat' }, { nama: 'Otot' }, { nama: 'Alasan' }]} baris={p.pembagian.map((b) => ({ kunci: b.hari, sel: [b.hari, b.sesi, b.tempat, b.otot, b.alasan] }))} />
      </Bagian>
      <Bagian judul="Aturan naik beban"><Aturan butir={p.aturan} /></Bagian>
      <Bagian judul="Enam tahap">
        {p.tahap.map((x, i) => (
          <details key={x.judul} className="lipat" open={i + 1 === kini}>
            <summary><span>{x.judul}{i + 1 === kini && <small>Sekarang</small>}</span></summary>
            <p>{x.keterangan}</p>
            {x.catatan && <p className="redup">{x.catatan}</p>}
            {x.tabel.length > 0 && <TabelProgram nama={x.judul} tabel={x.tabel} />}
          </details>
        ))}
      </Bagian>
      <Bagian judul={p.rabuGym.judul}><p>{p.rabuGym.keterangan}</p><TabelProgram nama={p.rabuGym.judul} tabel={p.rabuGym.tabel} /></Bagian>
      <Bagian judul={p.alatRumah.judul}><ul className="butir">{p.alatRumah.butir.map((b) => <li key={b}>{b}</li>)}</ul></Bagian>
    </div>
  );
}
/** Nomornya sudah ada di dalam teks, jadi daftar ini tidak menomori lagi. */
export const Aturan = ({ butir }: { butir: string[] }) => <ul className="butir">{butir.map((b) => <li key={b}>{b}</li>)}</ul>;

/** Gerakan dikelompokkan menurut sesi yang memakainya di rencana, lengkap dengan saran beban berikutnya. */
function Kamus({ seed, t }: Pick<PropsLayar, 'seed' | 't'>) {
  const [cari, setCari] = useState('');
  const kelompok = useMemo(() => {
    const sesi = new Map<string, SesiGym>();
    for (const b of seed.logGym) if (!sesi.has(b.gerakan)) sesi.set(b.gerakan, b.sesi);
    return [...SESI_GYM, undefined].map((s) => ({ judul: s ? namaSesiGym(s) : 'Gerakan pengganti', gerakan: seed.kamus.filter((k) => sesi.get(k.gerakan) === s) }));
  }, [seed]);
  const ada = kelompok.map((x) => ({ ...x, gerakan: x.gerakan.filter((k) => !cari || cocok(cari, x.judul, k.gerakan, istilah(k.gerakan), k.otot, k.alat, k.cara, istilah(k.pengganti), k.diRumah)) })).filter((x) => x.gerakan.length);
  return (
    <>
      <div className="saringan"><Cari label="Cari gerakan, otot, atau alat" nilai={cari} ubah={setCari} /></div>
      <p className="redup kecil" role="status">{ada.reduce((n, x) => n + x.gerakan.length, 0)} gerakan</p>
      {!ada.length && <Kosong>Tidak ada yang cocok dengan “{cari}”.</Kosong>}
      {ada.map(({ judul, gerakan }) => (
        <Bagian key={judul} judul={judul} samping="Saran berikutnya">
          <ul className="daftar daftar-dua">
            {gerakan.map((k) => {
              const berikut = t.riwayat.get(k.gerakan)?.find((g) => g.tanggal >= t.hariIni && !catatanTerisi(g.catatan));
              return <li key={k.gerakan}><a href={`#/gym/kamus/${slug(k.gerakan)}`}><span className="nama">{istilah(k.gerakan)}<small>{k.otot}</small><small>{k.alat}</small></span><span className="beban">{berikut ? teksBeban(berikut.saran) : '–'}</span></a></li>;
            })}
          </ul>
        </Bagian>
      ))}
    </>
  );
}
