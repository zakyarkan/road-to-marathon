import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react';
import { pergi } from '../data/rute.ts';
import { CatatanGym, CatatanLari, CatatanMingguan, DaftarGerakan, kePanduan, persen, PilihRabu, TargetLari, UbahJadwal } from '../komponen/Hari.tsx';
import { Ikon } from '../komponen/Ikon.tsx';
import { Kepala } from '../komponen/Kepala.tsx';
import { Lembar } from '../komponen/Lembar.tsx';
import { Bagian, Cari, cocok, Kosong, Saring, Subnav } from '../komponen/Umum.tsx';
import { rentangMinggu } from '../komponen/Profil.tsx';
import { angka, angkaTetap } from '../inti/angka.ts';
import { KALIMAT } from '../inti/evaluasi.ts';
import { namaJenis } from '../inti/istilah.ts';
import type { HariLengkap } from '../inti/turunan.ts';
import { namaHari, tanggalPanjang, tanggalPendek } from '../inti/waktu.ts';
import type { PropsLayar } from './HariIni.tsx';

const TUJUAN: [string, string][] = [['#/rencana', 'Harian'], ['#/rencana/mingguan', 'Mingguan']];

export function Rencana({ seed, t, catatan, rute }: PropsLayar & { rute: string[] }) {
  const mingguan = rute[1] === 'mingguan';
  const hari = !mingguan && rute[1] ? t.hari.find((h) => h.tanggal === rute[1]) : undefined;
  const minggu = mingguan && rute[2] ? t.minggu.find((m) => m.minggu === Number(rute[2])) : undefined;
  return (
    <>
      <Kepala t={t} />
      <h1 className="judul-halaman" tabIndex={-1}>Rencana</h1>
      <Subnav nama="Tampilan rencana" tujuan={TUJUAN} aktif={mingguan ? '#/rencana/mingguan' : '#/rencana'} />
      {mingguan ? <Mingguan seed={seed} t={t} catatan={catatan} /> : <Harian t={t} catatan={catatan} seed={seed} sasaran={hari?.tanggal} />}
      {hari && <LembarHari h={hari} seed={seed} t={t} catatan={catatan} />}
      {minggu && <LembarMinggu m={minggu} seed={seed} t={t} catatan={catatan} />}
    </>
  );
}

type PropsHarian = PropsLayar & { sasaran: string | undefined };
/** 365 baris ini tidak digambar ulang hanya karena lembar di atasnya dibuka. `sasaran` cuma dipakai sekali, saat halaman dibuka. */
const Harian = memo(function Harian({ t, catatan, sasaran }: PropsHarian) {
  const [cari, setCari] = useState('');
  const [jenis, setJenis] = useState('');
  const [fase, setFase] = useState('');
  const pilihanJenis = useMemo(() => [...new Set(t.hari.map((h) => h.asli.jenis))].sort((a, b) => namaJenis(a).localeCompare(namaJenis(b))), [t.hari]);
  const pilihanFase = useMemo(() => [...new Set(t.hari.map((h) => h.fase))], [t.hari]);
  const tersaring = t.hari.filter((h) => (!jenis || h.jenis === jenis) && (!fase || h.fase === fase) && (!cari || cocok(cari, h.sesi, h.detail, h.info, h.gerakan, tanggalPanjang(h.tanggal))));
  const menyaring = !!(cari || jenis || fase);
  const perMinggu = t.minggu.map((m) => ({ m, hari: tersaring.filter((h) => h.minggu === m.minggu) })).filter((x) => x.hari.length);

  const keTanggal = (tanggal: string) => { document.getElementById(`h-${tanggal}`)?.scrollIntoView({ block: 'center' }); };
  const awal = useRef(sasaran ?? t.hariIni);
  useEffect(() => { keTanggal(awal.current); }, []);
  const keHariIni = () => { setCari(''); setJenis(''); setFase(''); requestAnimationFrame(() => { keTanggal(t.hariIni); document.getElementById(`h-${t.hariIni}`)?.focus({ preventScroll: true }); }); };

  return (
    <>
      <div className="saringan">
        <Cari label="Cari sesi, gerakan, atau tanggal" nilai={cari} ubah={setCari} />
        <Saring label="Jenis" nilai={jenis} ubah={setJenis} pilihan={[['', 'Semua jenis'], ...pilihanJenis.map((j): [string, string] => [j, namaJenis(j)])]} />
        <Saring label="Fase" nilai={fase} ubah={setFase} pilihan={[['', 'Semua fase'], ...pilihanFase.map((f): [string, string] => [f, f])]} />
        <button type="button" className="tombol tombol-garis tombol-kecil" onClick={keHariIni}>Ke hari ini</button>
      </div>
      <p className="sr" role="status">{menyaring ? `${tersaring.length} hari cocok` : ''}</p>
      {menyaring && tersaring.length > 0 && <p className="redup kecil" aria-hidden="true">{tersaring.length} hari cocok</p>}
      {!perMinggu.length && <Kosong>Tidak ada hari yang cocok. Coba kata lain atau kosongkan saringannya.</Kosong>}
      {perMinggu.map(({ m, hari }) => (
        <section key={m.minggu} className="pekan" aria-labelledby={`m-${m.minggu}`}>
          <header>
            <h2 id={`m-${m.minggu}`}><a href={`#/rencana/mingguan/${m.minggu}`}>Minggu {m.minggu}, {rentangMinggu(m)}</a></h2>
            <p className="lari">{m.kmTarget ? (m.mulai <= t.hariIni ? `${angka(m.kmAktual)} dari ${angka(m.kmTarget)} km` : `${angka(m.kmTarget)} km`) : ''}</p>
            <p className="redup kecil">{m.fokus}</p>
          </header>
          <ul className="tujuh">{hari.map((h) => <BarisHari key={h.tanggal} h={h} kini={h.tanggal === t.hariIni} isi={catatan.hari[h.tanggal]} />)}</ul>
        </section>
      ))}
    </>
  );
}, (a, b) => a.t === b.t && a.catatan === b.catatan);

interface PropsBaris { h: HariLengkap; kini: boolean; isi: PropsLayar['catatan']['hari'][string] }
/** Hanya yang terlihat di barisnya yang menentukan, jadi mengisi satu hari tidak menggambar ulang 364 hari lain. */
const barisSama = (a: PropsBaris, b: PropsBaris) =>
  a.kini === b.kini && a.isi?.lari === b.isi?.lari && a.isi?.gym === b.isi?.gym && (['tanggal', 'sesi', 'info', 'km', 'jenis', 'lari', 'gym', 'evaluasi'] as const).every((k) => a.h[k] === b.h[k]);
const BarisHari = memo(function BarisHari({ h, kini, isi }: PropsBaris) {
  const lewat = h.evaluasi === KALIMAT.terlewat;
  return (
    <li>
      <a id={`h-${h.tanggal}`} href={`#/rencana/${h.tanggal}`} className={h.jenis === 'Istirahat' ? 'istirahat' : undefined} data-kini={kini ? 'ya' : undefined} aria-current={kini ? 'date' : undefined}>
        <span className="redup">{kini ? 'Hari ini' : tanggalPendek(h.tanggal).replace(',', '')}</span>
        <span>{h.sesi}{h.info && <small>{h.info}</small>}</span>
        <span className="ujung">
          {h.km ? <span className="lari">{angka(h.km)} km</span> : null}
          {isi?.lari && h.lari && <span className="lari"><Ikon nama="cek" ukuran={20} /><span className="sr">Lari selesai</span></span>}
          {isi?.gym && h.gym && <span><Ikon nama="cek" ukuran={20} /><span className="sr">Gym selesai</span></span>}
          {lewat && <span className="redup kecil">Terlewat</span>}
        </span>
      </a>
    </li>
  );
}, barisSama);

function LembarHari(p: PropsLayar & { h: HariLengkap }) {
  const { h } = p;
  return (
    <Lembar kunci={h.tanggal} judul={h.sesi} atas={`${tanggalPanjang(h.tanggal)}, minggu ${h.minggu}, fase ${h.fase.slice(2)}`} tutup={() => pergi('/rencana')}>
      <IsiHari key={h.tanggal} {...p} />
    </Lembar>
  );
}

function IsiHari({ h, seed, t, catatan }: PropsLayar & { h: HariLengkap }) {
  const [ubah, setUbah] = useState(false);
  const isi = catatan.hari[h.tanggal] ?? {};
  const gerakan = t.gym.get(h.tanggal) ?? [];
  const i = t.hari.indexOf(h);
  const [lalu, nanti] = [t.hari[i - 1], t.hari[i + 1]];
  return (
    <>
      <p>{h.detail}</p>
      {h.info && <p className="redup">{h.info}</p>}
      <TargetLari h={h} />
      {h.lari && <section aria-label="Catatan lari"><CatatanLari h={h} isi={isi} seed={seed} /></section>}
      {h.gym && (
        <section aria-label="Gym">
          <div className="bagian-kepala"><h3 className="subjudul">Gerakan</h3><span className="redup kecil">Saran beban</span></div>
          <PilihRabu h={h} isi={isi} seed={seed} />
          <DaftarGerakan gerakan={gerakan} tanggal={h.tanggal} seed={seed} />
          <CatatanGym h={h} isi={isi} seed={seed} />
        </section>
      )}
      {namaHari(h.tanggal) === 'Senin' && <p className="berjajar"><a className="tautan" href={`#/rencana/mingguan/${h.minggu}`}>Timbang minggu {h.minggu}</a><a className="tautan" href={kePanduan(seed, /mobilitas/i)}>Mobilitas Senin</a></p>}
      <section aria-label="Ubah jadwal">
        <button type="button" className="buka" aria-expanded={ubah} onClick={() => setUbah(!ubah)}>Ubah jadwal<Ikon nama={ubah ? 'kurang' : 'tambah'} ukuran={20} /></button>
        {ubah && <UbahJadwal h={h} isi={isi} seed={seed} />}
      </section>
      <nav className="lembar-pindah" aria-label="Hari lain">
        {lalu ? <a href={`#/rencana/${lalu.tanggal}`}>{tanggalPendek(lalu.tanggal)}</a> : <span />}
        {nanti ? <a href={`#/rencana/${nanti.tanggal}`}>{tanggalPendek(nanti.tanggal)}</a> : <span />}
      </nav>
    </>
  );
}

type Minggu = PropsLayar['t']['minggu'][number];
function Mingguan({ t, catatan }: PropsLayar) {
  const kini = t.hari.find((h) => h.tanggal === t.hariIni)?.minggu;
  useEffect(() => { if (kini) document.getElementById(`w-${kini}`)?.scrollIntoView({ block: 'center' }); }, [kini]);
  return (
    <ol className="mingguan" aria-label="53 minggu">
      {t.minggu.map((m) => {
        const c = catatan.minggu[m.minggu]; const mulai = m.mulai <= t.hariIni;
        return (
          <li key={m.minggu}>
            <a id={`w-${m.minggu}`} href={`#/rencana/mingguan/${m.minggu}`} data-kini={m.minggu === kini ? 'ya' : undefined} aria-current={m.minggu === kini ? 'true' : undefined}>
              <span className="mingguan-nama"><strong>Minggu {m.minggu}</strong> <span className="redup">{rentangMinggu(m)}</span><small>{m.fokus}</small></span>
              <span className="lari">{mulai ? `${angka(m.kmAktual)}/` : ''}{angka(m.kmTarget)} km</span>
              <span>{mulai ? `${m.gymSelesai}/` : ''}{m.gymTarget} gym</span>
              <span>{c?.berat ? <strong>{angkaTetap(c.berat)} kg</strong> : <span className="redup">{angkaTetap(m.targetBerat)} kg</span>}</span>
              <span className="mingguan-lebar">{persen(m.kepatuhan)}</span>
              <span className="mingguan-lebar redup">{m.streak ? `${m.streak} beruntun` : ''}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

function LembarMinggu({ m, t, catatan }: PropsLayar & { m: Minggu }) {
  const angkaMinggu: [string, string, boolean?][] = [
    ['Km', `${angka(m.kmAktual)} dari ${angka(m.kmTarget)}`, true], ['Long run', `${angka(m.longRunAktual)} dari ${angka(m.longRunTarget)} km`, true], ['HR easy rata-rata', m.hrEasy ? angka(m.hrEasy, 0) : '–', true],
    ['Gym', `${m.gymSelesai} dari ${m.gymTarget}`], ['Kepatuhan', persen(m.kepatuhan)], ['Beruntun di atas 80%', m.streak === null ? '–' : `${m.streak} minggu`],
    ['Target berat', `${angkaTetap(m.targetBerat)} kg`],
  ];
  return (
    <Lembar kunci={m.minggu} judul={`Minggu ${m.minggu}`} atas={`${rentangMinggu(m)}, fase ${m.fase.slice(2)}`} tutup={() => pergi('/rencana/mingguan')}>
      <Fragment key={m.minggu}>
      <p>{m.fokus}</p>
      <CatatanMingguan minggu={m.minggu} isi={catatan.minggu[m.minggu] ?? {}} apa="semua" />
      <dl className="fakta">{angkaMinggu.map(([n, v, lari]) => <div key={n}><dt>{n}</dt><dd className={lari ? 'lari' : undefined}>{v}</dd></div>)}</dl>
      <Bagian judul="Hari-harinya">
        <ul className="tujuh">{t.hari.filter((h) => h.minggu === m.minggu).map((h) => <BarisHari key={h.tanggal} h={h} kini={h.tanggal === t.hariIni} isi={catatan.hari[h.tanggal]} />)}</ul>
      </Bagian>
      <nav className="lembar-pindah" aria-label="Minggu lain">
        {m.minggu > 0 ? <a href={`#/rencana/mingguan/${m.minggu - 1}`}>Minggu {m.minggu - 1}</a> : <span />}
        {m.minggu < t.minggu.length - 1 ? <a href={`#/rencana/mingguan/${m.minggu + 1}`}>Minggu {m.minggu + 1}</a> : <span />}
      </nav>
      </Fragment>
    </Lembar>
  );
}
