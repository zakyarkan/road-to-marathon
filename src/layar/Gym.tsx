import { useMemo, useState } from 'react';
import { pergi } from '../data/rute.ts';
import { DetailGerakan } from '../komponen/DetailGerakan.tsx';
import { teksBeban, teksHasil, teksTarget } from '../komponen/Hari.tsx';
import { Kepala } from '../komponen/Kepala.tsx';
import { Lembar } from '../komponen/Lembar.tsx';
import { Bagian, Cari, cocok, Kosong, Subnav, Tabel } from '../komponen/Umum.tsx';
import { slug, tahapGym } from '../inti/gym.ts';
import { istilah } from '../inti/istilah.ts';
import { namaSesiGym, SESI_GYM } from '../inti/jadwal.ts';
import type { BarisProgram } from '../inti/jenis.ts';
import { catatanTerisi } from '../inti/turunan.ts';
import { tanggalPendek } from '../inti/waktu.ts';
import type { PropsLayar } from './HariIni.tsx';

const TUJUAN: [string, string][] = [['#/gym', 'Riwayat'], ['#/gym/program', 'Program'], ['#/gym/kamus', 'Kamus']];

export function Gym({ seed, t, rute }: PropsLayar & { rute: string[] }) {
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
      {bagian === 'riwayat' ? <Riwayat seed={seed} t={t} /> : bagian === 'program' ? <Program seed={seed} t={t} /> : <Kamus seed={seed} />}
      {nama && <Lembar kunci={nama} judul={istilah(nama)} atas={kamus?.otot} tutup={() => pergi(dasar)}><DetailGerakan key={nama} nama={nama} kamus={kamus} t={t} /></Lembar>}
    </>
  );
}

function Riwayat({ t }: Pick<PropsLayar, 'seed' | 't'>) {
  const [cari, setCari] = useState('');
  const sesi = [...t.gym].find(([tanggal, g]) => tanggal >= t.hariIni && g.some((x) => !catatanTerisi(x.catatan)));
  const hari = sesi && t.hari.find((h) => h.tanggal === sesi[0]);
  const kelompok = useMemo(() => SESI_GYM.map((s) => ({ s, gerakan: [...t.riwayat].filter(([, r]) => r.some((g) => g.sesi === s)).filter(([, r]) => r[0]!.sesi === s) })), [t.riwayat]);
  const ada = kelompok.map((k) => ({ ...k, gerakan: k.gerakan.filter(([n]) => !cari || cocok(cari, n, istilah(n))) })).filter((k) => k.gerakan.length);
  return (
    <>
      {hari && (
        <section className="gym-berikut" aria-label="Sesi berikutnya">
          <div><p className="redup">{hari.tanggal === t.hariIni ? 'Hari ini' : tanggalPendek(hari.tanggal)}</p><p className="subjudul">{hari.sesi}</p></div>
          <a className="tombol" href={`#/gym/sesi/${hari.tanggal}`}>{sesi[1].some((g) => g.catatan?.rep) ? 'Lanjutkan sesi gym' : 'Mulai sesi gym'}</a>
        </section>
      )}
      <div className="saringan"><Cari label="Cari gerakan" nilai={cari} ubah={setCari} /></div>
      {!ada.length && <Kosong>Tidak ada gerakan yang cocok dengan “{cari}”.</Kosong>}
      {ada.map(({ s, gerakan }) => (
        <Bagian key={s} judul={namaSesiGym(s)} samping="Saran berikutnya">
          <ul className="daftar">
            {gerakan.map(([nama, r]) => {
              const berikut = r.find((g) => g.tanggal >= t.hariIni && !catatanTerisi(g.catatan));
              const lalu = r.findLast((g) => catatanTerisi(g.catatan));
              return (
                <li key={nama}>
                  <a href={`#/gym/gerakan/${slug(nama)}`}>
                    <span className="nama">{istilah(nama)}<small>{lalu ? `${tanggalPendek(lalu.tanggal)}: ${teksHasil(lalu.catatan)}` : 'Belum ada catatan'}</small></span>
                    <span className="beban">{berikut ? teksBeban(berikut.saran) : '–'}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Bagian>
      ))}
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

function Kamus({ seed }: Pick<PropsLayar, 'seed'>) {
  const [cari, setCari] = useState('');
  const ada = seed.kamus.filter((k) => !cari || cocok(cari, k.gerakan, istilah(k.gerakan), k.otot, k.alat, k.cara, istilah(k.pengganti), k.diRumah));
  return (
    <>
      <div className="saringan"><Cari label="Cari gerakan, otot, atau alat" nilai={cari} ubah={setCari} /></div>
      <p className="redup kecil" role="status">{ada.length} gerakan</p>
      {!ada.length && <Kosong>Tidak ada yang cocok dengan “{cari}”.</Kosong>}
      <ul className="daftar daftar-dua">
        {ada.map((k) => <li key={k.gerakan}><a href={`#/gym/kamus/${slug(k.gerakan)}`}><span className="nama">{istilah(k.gerakan)}<small>{k.otot}</small></span><span className="redup kecil">{k.alat}</span></a></li>)}
      </ul>
    </>
  );
}
