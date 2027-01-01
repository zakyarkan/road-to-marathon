import { angka } from '../inti/angka.ts';
import { PULL_UP, repTerisi } from '../inti/gym.ts';
import { istilah } from '../inti/istilah.ts';
import type { GerakanKamus } from '../inti/jenis.ts';
import { catatanTerisi, type GerakanLengkap, type Turunan } from '../inti/turunan.ts';
import { BULAN_PENDEK, selisihHari, tanggalPendek } from '../inti/waktu.ts';
import { Grafik, jalur, skala, titik } from './Grafik.tsx';
import { teksBeban, teksTarget } from './Hari.tsx';
import { Peraga } from './Peraga.tsx';
import { Bagian, Tabel } from './Umum.tsx';

export function IsiKamus({ k }: { k: GerakanKamus }) {
  return (
    <dl className="kamus-isi">
      <div><dt>Cara melakukan</dt><dd>{k.cara}</dd></div>
      <div><dt>Otot</dt><dd>{k.otot}</dd></div>
      <div><dt>Alat</dt><dd>{k.alat}</dd></div>
      <div><dt>Beban awal</dt><dd>{k.bebanAwal}</dd></div>
      <div><dt>Kalau alat dipakai orang</dt><dd>{istilah(k.pengganti)}</dd></div>
      <div><dt>Kalau di rumah</dt><dd>{k.diRumah}</dd></div>
    </dl>
  );
}

/** Beban yang dipakai dari sesi ke sesi. Untuk gerakan bodyweight, yang digambar rep terbaiknya. */
function GrafikBeban({ nama, semua }: { nama: string; semua: GerakanLengkap[] }) {
  const badan = semua[0]!.saran === 'badan';
  // Sesi yang bebannya tidak dicatat dilewati, bukan digambar sebagai 0 kg.
  const r = semua.filter((g) => (badan ? repTerisi(g.catatan).length : g.catatan?.beban !== undefined));
  const nilai = r.map((g) => (badan ? Math.max(0, ...repTerisi(g.catatan)) : g.catatan?.beban ?? 0));
  if (r.length < 2) return null;
  const rentang = selisihHari(r[0]!.tanggal, r.at(-1)!.tanggal) || 1;
  const s = skala(Math.min(...nilai), Math.max(...nilai) + (Math.max(...nilai) === Math.min(...nilai) ? 1 : 0), 3);
  const t = r.map((g, i) => [(selisihHari(r[0]!.tanggal, g.tanggal) / rentang) * 100, s.y(nilai[i]!)] as const);
  const bulan = r.filter((g, i) => i === 0 || g.tanggal.slice(0, 7) !== r[i - 1]!.tanggal.slice(0, 7)).map((g) => ({ pos: (selisihHari(r[0]!.tanggal, g.tanggal) / rentang) * 100, teks: BULAN_PENDEK[Number(g.tanggal.slice(5, 7)) - 1]! }));
  const satuan = badan ? (r[0]!.target.includes('dtk') ? 'dtk' : 'rep') : 'kg';
  return (
    <Grafik skalaY={s} satuan={satuan} tikX={bulan.filter((b, i) => i === 0 || b.pos - bulan[i - 1]!.pos > 7)}
      ringkasan={`${badan ? 'Rep terbaik' : nama === PULL_UP ? 'Bantuan' : 'Beban'} dari ${angka(nilai[0]!, 2)} menjadi ${angka(nilai.at(-1)!, 2)} ${satuan} dalam ${r.length} sesi.${nama === PULL_UP ? ' Makin kecil makin baik.' : ''}`}>
      <path className="grafik-otot" d={jalur(t)} /><path className="grafik-titik-otot" d={titik(t)} />
    </Grafik>
  );
}

export function DetailGerakan({ nama, kamus, t, ringkas }: { nama: string; kamus: GerakanKamus | undefined; t: Turunan; ringkas?: boolean }) {
  const semua = t.riwayat.get(nama) ?? [];
  const r = semua.filter((g) => catatanTerisi(g.catatan));
  const berikut = semua.find((g) => g.tanggal >= t.hariIni && !catatanTerisi(g.catatan));
  return (
    <>
      {!ringkas && <Peraga nama={nama} />}
      {kamus && <IsiKamus k={kamus} />}
      <Bagian judul="Riwayat">
        {berikut && !ringkas && <p>Berikutnya {tanggalPendek(berikut.tanggal)}: {teksTarget(berikut.target)}, {berikut.saran === 'badan' ? 'bodyweight' : `saran ${teksBeban(berikut.saran)}`}.</p>}
        {r.length ? <GrafikBeban nama={nama} semua={r} /> : <p className="redup">Belum ada catatan. Riwayat dan grafiknya muncul setelah sesi pertama.</p>}
        {r.length > 0 && <Tabel nama={`Riwayat ${istilah(nama)}`} kolom={[{ nama: 'Tanggal' }, { nama: 'Target' }, { nama: 'Saran', kanan: true }, { nama: 'Beban', kanan: true }, { nama: 'Rep', kanan: true }, { nama: 'Hasil' }, { nama: 'Catatan' }]}
          baris={r.toReversed().slice(0, ringkas ? 4 : undefined).map((g) => ({ kunci: g.tanggal + g.kunci, sel: [<a className="tautan" href={`#/rencana/${g.tanggal}`}>{tanggalPendek(g.tanggal)}</a>, teksTarget(g.target), teksBeban(g.saran), g.catatan?.beban ? `${angka(g.catatan.beban, 2)} kg` : '', repTerisi(g.catatan).join(', '), g.hasil, g.catatan?.catatan ?? ''] }))} />}
      </Bagian>
    </>
  );
}
