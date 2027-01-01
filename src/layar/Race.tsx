import { simpan } from '../data/gudang.ts';
import { Isian } from '../komponen/Isian.tsx';
import { Kepala } from '../komponen/Kepala.tsx';
import { Bagian, Centang, Tabel } from '../komponen/Umum.tsx';
import { angka } from '../inti/angka.ts';
import { slug } from '../inti/gym.ts';
import { KM_MARATHON } from '../inti/pace.ts';
import { TANGGAL_RACE } from '../inti/ringkasan.ts';
import { formatDurasi, formatPace, tanggalPanjang, tanggalPendek } from '../inti/waktu.ts';
import type { PropsLayar } from './HariIni.tsx';

const NADA = { Lulus: 'nada-baik', Belum: 'nada-waspada', 'Belum diisi': 'nada-waspada', Nanti: 'redup' } as const;
/** Patokan tes aerobik adalah pace, yang lain waktu total. */
const waktu = (detik: number, pace: boolean) => (pace ? `${formatPace(detik)}/km` : formatDurasi(detik));

export function Race({ seed, t, catatan }: PropsLayar) {
  const r = seed.race; const target = t.pengaturan.targetMarathonDetik;
  const aerobik = (tanggal: string) => seed.pace.aerobik.some((a) => a.tanggal === tanggal);
  const hari = t.dasbor.hariMenujuRace;
  return (
    <>
      <Kepala t={t} />
      <section className="race-kepala">
        <div><h1 className="judul-halaman" tabIndex={-1}>{t.hariIni > TANGGAL_RACE ? 'Marathon selesai' : 'Marathon'}</h1><p className="redup">{tanggalPanjang(TANGGAL_RACE)}</p></div>
        <p className="hitung-mundur"><strong>{hari}</strong> hari lagi</p>
      </section>
      <Bagian judul="Tiga lapis target" samping={<a className="tautan" href="#/pengaturan">Ubah target utama</a>}>
        <Tabel nama="Tiga lapis target" kolom={[{ nama: 'Target' }, { nama: 'Waktu', kanan: true, lari: true }, { nama: 'Pace', kanan: true, lari: true }, { nama: 'Artinya' }]}
          baris={r.target.map((x) => ({ kunci: x.nama, sel: [x.nama, formatDurasi(x.waktuDetik ?? target), `${formatPace((x.waktuDetik ?? target) / KM_MARATHON)}/km`, x.arti] }))} />
      </Bagian>
      <Bagian judul="Checkpoint sepanjang tahun" samping={<a className="tautan" href="#/progres/lari">Isi hasil tes</a>}>
        <ol className="tes">
          {t.checkpoint.map((c) => (
            <li key={c.tanggal}>
              <div className="tes-kepala">
                <div><h3>{c.tes}</h3><p className="redup kecil">{tanggalPendek(c.tanggal)}</p></div>
                <p className="ujung-kanan"><strong className={NADA[c.status]}>{c.status}</strong><span className="redup kecil baris-bawah">patokan {waktu(c.patokanDetik, aerobik(c.tanggal))}</span></p>
              </div>
              {c.hasilDetik && <p className="lari">Hasil kamu {waktu(c.hasilDetik, aerobik(c.tanggal))}</p>}
              {c.kalauBelum && c.status !== 'Lulus' && <p className="redup kecil">Kalau belum lulus: {c.kalauBelum}</p>}
              {c.tanggal === TANGGAL_RACE && <div className="isian isian-satu"><Isian label="Hasil marathon" jenis="durasi" contoh="4:59:00" nilai={catatan.race.hasilMarathonDetik} simpan={(n) => simpan('race', ['hasilMarathonDetik'], n)} /></div>}
            </li>
          ))}
        </ol>
      </Bagian>
      <Bagian judul="Event pendukung">
        <ol className="tes">
          {r.event.map((e) => (
            <li key={e.tanggal}>
              <div className="tes-kepala"><div><h3>{e.nama}</h3><p className="redup kecil">{tanggalPendek(e.tanggal)}, {e.pakaiUntuk}. {e.status}</p></div>
                <Centang lari teks="Ikut" nilai={catatan.race.event[e.tanggal] ?? e.ikut} ubah={(n) => simpan('race', ['event', e.tanggal], n)} /></div>
              <p className="redup kecil">{e.catatan}</p>
            </li>
          ))}
        </ol>
      </Bagian>
      <Bagian judul="Split dan gel" samping={`Ikut target utama ${formatDurasi(target)}`}>
        <Tabel nama="Split dan gel" kolom={[{ nama: 'Segmen' }, { nama: 'Jarak', kanan: true }, { nama: 'Pace', kanan: true, lari: true }, { nama: 'Waktu kumulatif', kanan: true, lari: true }, { nama: 'Gel' }, { nama: 'Yang dipikirkan' }]}
          baris={t.split.map((s) => ({ kunci: s.segmen, sel: [s.segmen, `${angka(s.km, 3)} km`, `${formatPace(s.paceDetik)}/km`, formatDurasi(s.kumulatifDetik), s.gel, s.pikiran] }))} />
      </Bagian>
      <Bagian judul="Checklist race week" samping={`${r.checklist.filter((c) => catatan.race.checklist[slug(c.tugas)] ?? c.siap).length} dari ${r.checklist.length} siap`}>
        <ul className="checklist">{r.checklist.map((c) => <li key={c.tugas}><Centang teks={c.tugas} keterangan={c.kapan} nilai={catatan.race.checklist[slug(c.tugas)] ?? c.siap} ubah={(n) => simpan('race', ['checklist', slug(c.tugas)], n)} /></li>)}</ul>
      </Bagian>
    </>
  );
}
