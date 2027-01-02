// Bagian-bagian satu hari. Dipakai layar Hari ini dan lembar detail di Rencana, jadi keduanya selalu sama.
import { idHari, idMinggu, type Perubahan } from '../data/bentuk.ts';
import { simpan, simpanBanyak } from '../data/gudang.ts';
import { angka } from '../inti/angka.ts';
import { KALIMAT, nadaEvaluasi } from '../inti/evaluasi.ts';
import { repTerisi, setLengkap, slug } from '../inti/gym.ts';
import { istilah } from '../inti/istilah.ts';
import { namaSesiGym, SESI_GYM } from '../inti/jadwal.ts';
import type { CatatanHari, CatatanMinggu, Seed, SesiGym } from '../inti/jenis.ts';
import { catatanTerisi, type GerakanLengkap, type HariLengkap } from '../inti/turunan.ts';
import { formatPace, namaHari } from '../inti/waktu.ts';
import { Isian } from './Isian.tsx';
import { Centang, Pilihan } from './Umum.tsx';

export const teksTarget = (t: string) => t.replace('×', ' × ');
export const teksBeban = (s: GerakanLengkap['saran']) => (s === 'badan' ? 'bodyweight' : `${angka(s, 2)} kg`);
/** "6 kg × 10, 10" */
export const teksHasil = (c: { beban?: number; rep?: (number | null)[] } | undefined) =>
  [c?.beban ? `${angka(c.beban, 2)} kg` : '', repTerisi(c).join(', ')].filter(Boolean).join(' × ');
export const persen = (x: number | null) => (x === null ? '–' : `${Math.floor(x * 100 + 0.5)}%`);

/** Alamat bagian Panduan yang judulnya cocok. Judulnya sendiri datang dari data, bukan dari kode. */
export const kePanduan = (seed: Seed, pola: RegExp) => {
  const b = seed.panduan.bagian.find((x) => pola.test(x.judul));
  return b ? `#/panduan/${slug(b.judul)}` : '#/panduan';
};

export function TargetLari({ h }: { h: HariLengkap }) {
  if (!h.lari) return null;
  return (
    <dl className="target-lari">
      {h.km !== null && <div><dt>Jarak</dt><dd>{angka(h.km)} km</dd></div>}
      {h.targetPace && <div><dt>Pace, perkiraan</dt><dd>{h.targetPace}</dd></div>}
      {h.targetHR && <div><dt>Target HR</dt><dd>{h.targetHR}</dd></div>}
    </dl>
  );
}

export function Evaluasi({ h, seed }: { h: HariLengkap; seed: Seed }) {
  if (!h.evaluasi) return null;
  const tautan = h.evaluasi === KALIMAT.nyeri ? [kePanduan(seed, /nyeri/i), 'Panduan nyeri'] : h.evaluasi === KALIMAT.terlewat ? [kePanduan(seed, /berantakan/i), 'Cara melanjutkan'] : null;
  return (
    <p className={`evaluasi nada-${nadaEvaluasi(h.evaluasi)}`} role="status">
      <span>{h.evaluasi}</span>{tautan && <a href={tautan[0]} className="tautan">{tautan[1]}</a>}
    </p>
  );
}

const isianHari = (h: HariLengkap, isi: CatatanHari) => {
  const id = idHari(h.tanggal);
  const s = <K extends keyof CatatanHari>(k: K) => (n: CatatanHari[K]) => simpan(id, [k], n as never);
  return {
    rpe: <Isian key="rpe" label="RPE, 1–10" jenis="angka" min={1} maks={10} contoh="–" nilai={isi.rpe} simpan={s('rpe')} />,
    nyeri: <Isian key="nyeri" label="Nyeri, 0–10" jenis="angka" min={0} maks={10} contoh="–" nilai={isi.nyeri} simpan={s('nyeri')} />,
    catatan: <Isian key="catatan" label="Catatan" jenis="panjang" lebar nilai={isi.catatan} simpan={s('catatan')} />,
    km: <Isian key="km" label="Km" jenis="angka" desimal={2} min={0} maks={200} contoh={h.km ? angka(h.km, 2) : '0'} nilai={isi.km} simpan={s('km')} />,
    durasi: <Isian key="durasi" label="Durasi" jenis="durasi" contoh="42:30" nilai={isi.durasiDetik} simpan={s('durasiDetik')} />,
    hr: <Isian key="hr" label="HR rata-rata" jenis="angka" min={40} maks={230} contoh="–" nilai={isi.hr} simpan={s('hr')} />,
  };
};

export function CatatanLari({ h, isi, seed }: { h: HariLengkap; isi: CatatanHari; seed: Seed }) {
  const f = isianHari(h, isi);
  return (
    <>
      <Centang teks="Lari selesai" lari nilai={!!isi.lari} ubah={(n) => simpan(idHari(h.tanggal), ['lari'], n || undefined)} />
      <div className="isian">{f.km}{f.durasi}{f.hr}{f.rpe}{f.nyeri}{f.catatan}</div>
      {h.paceAktual && <p className="redup pace-aktual">Pace kamu {formatPace(h.paceAktual)} per km</p>}
      <Evaluasi h={h} seed={seed} />
    </>
  );
}

/** RPE dan nyeri sudah ada di catatan lari kalau hari itu juga ada lari. */
export function CatatanGym({ h, isi, seed }: { h: HariLengkap; isi: CatatanHari; seed: Seed }) {
  const f = isianHari(h, isi);
  return (
    <>
      <Centang teks="Gym selesai" nilai={!!isi.gym} ubah={(n) => simpan(idHari(h.tanggal), ['gym'], n || undefined)} />
      {!h.lari && (isi.gym || isi.rpe !== undefined || isi.nyeri !== undefined || isi.catatan) && <div className="isian isian-gym">{f.rpe}{f.nyeri}{f.catatan}</div>}
      {!h.lari && <Evaluasi h={h} seed={seed} />}
    </>
  );
}

/** Hilang begitu "Gym selesai" dicentang. Sesudah itu set dibetulkan lewat daftar gerakan. */
export function TombolSesi({ tanggal, gerakan, selesai }: { tanggal: string; gerakan: GerakanLengkap[]; selesai: boolean }) {
  if (selesai) return null;
  if (gerakan.length && gerakan.every((g) => setLengkap(g.target, g.catatan)))
    return <button type="button" className="tombol" onClick={(e) => {
      const wadah = e.currentTarget.parentElement; simpan(idHari(tanggal), ['gym'], true);
      // Tombolnya hilang, jadi fokus keyboard pindah ke centang atau sesi berikutnya.
      requestAnimationFrame(() => wadah?.querySelector<HTMLElement>('input, a')?.focus());
    }}>Selesaikan sesi gym</button>;
  return <a className="tombol" href={`#/gym/sesi/${tanggal}`}>{gerakan.some((g) => g.catatan?.rep) ? 'Lanjutkan sesi gym' : 'Mulai sesi gym'}</a>;
}

export function PilihRabu({ h, isi, seed }: { h: HariLengkap; isi: CatatanHari; seed: Seed }) {
  if (h.asli.jenis !== 'Rumah' || isi.sesiPengganti) return null;
  return (
    <div className="pilih-rabu">
      <Pilihan nama="Tempat latihan" nilai={isi.versiRabu ?? 'rumah'} pilihan={[['rumah', 'Rumah'], ['gym', 'Gym, Rp15.000']]}
        ubah={(n) => simpan(idHari(h.tanggal), ['versiRabu'], n === 'gym' ? 'gym' : undefined)} />
      {isi.versiRabu === 'gym' && <p className="redup kecil">{seed.program.rabuGym.keterangan}</p>}
    </div>
  );
}

export function DaftarGerakan({ gerakan, tanggal, seed }: { gerakan: GerakanLengkap[]; tanggal: string; seed: Seed }) {
  return (
    <>
      <ul className="gerakan">
        {gerakan.map((g, i) => (
          <li key={g.kunci}>
            <a href={`#/gym/sesi/${tanggal}/${i + 1}`}>
              <span className="nama">{istilah(g.gerakan)}{g.asalnya && <small>Ganti dari {istilah(g.asalnya)}</small>}</span><span className="alat">{g.alat}</span>
              <span className="redup">{teksTarget(g.target)}</span><span className="beban">{g.saran === 'badan' ? <small>{teksBeban(g.saran)}</small> : teksBeban(g.saran)}</span>
              {catatanTerisi(g.catatan) && <span className="hasil"><strong>{teksHasil(g.catatan)}</strong>{g.hasil && ` ${g.hasil}`}</span>}
            </a>
          </li>
        ))}
      </ul>
      <p className="perkiraan redup kecil">{seed.program.aturan[1]?.replace(/^\d+\.\s*/, '')}</p>
    </>
  );
}

/** Berat dan resting HR dicatat Senin pagi, refleksi ditulis Minggu malam. */
export function CatatanMingguan({ minggu, isi, apa }: { minggu: number; isi: CatatanMinggu; apa: 'timbang' | 'refleksi' | 'semua' }) {
  const id = idMinggu(minggu);
  return (
    <div className="isian isian-dua">
      {apa !== 'refleksi' && <>
        <Isian label="Berat, kg" jenis="angka" desimal={1} min={30} maks={150} contoh="–" nilai={isi.berat} simpan={(n) => simpan(id, ['berat'], n)} />
        <Isian label="Resting HR" jenis="angka" min={30} maks={120} contoh="–" nilai={isi.hrIstirahat} simpan={(n) => simpan(id, ['hrIstirahat'], n)} />
      </>}
      {apa !== 'timbang' && <Isian label="Refleksi satu kalimat" jenis="panjang" lebar nilai={isi.refleksi} simpan={(n) => simpan(id, ['refleksi'], n)} />}
    </div>
  );
}

type PilihanSesi = 'asli' | SesiGym;
export function UbahJadwal({ h, isi, seed }: { h: HariLengkap; isi: CatatanHari; seed: Seed }) {
  const id = idHari(h.tanggal);
  const u = isi.ubah ?? {};
  // Nilai yang sama dengan rencana asli tidak perlu dicatat sebagai perubahan.
  const ubah = (k: 'sesi' | 'km' | 'detail', n: string | number | undefined) => simpan(id, ['ubah', k], n === undefined || n === h.asli[k] ? undefined : n);
  const kembali: Perubahan[] = [[['ubah'], undefined], [['sesiPengganti'], undefined], [['versiRabu'], undefined]];
  const asliGym = h.asli.gym ? 'Sesuai rencana' : 'Tanpa gym';
  return (
    <div className="ubah-jadwal">
      <p className="redup kecil">Rencana asli tetap tersimpan: {h.asli.sesi}{h.asli.km ? `, ${angka(h.asli.km)} km` : ''}. <a className="tautan" href={kePanduan(seed, /berantakan/i)}>Aturan kalau jadwal berantakan</a></p>
      <Pilihan<PilihanSesi> tampilNama nama={`Sesi gym hari ${namaHari(h.tanggal)} ini`} nilai={isi.sesiPengganti ?? 'asli'}
        pilihan={[['asli', asliGym], ...SESI_GYM.map((s) => [s, namaSesiGym(s)] as const)]}
        ubah={(n) => simpan(id, ['sesiPengganti'], n === 'asli' ? undefined : n)} />
      <div className="isian isian-dua">
        <Isian label="Nama sesi" jenis="teks" lebar nilai={u.sesi ?? h.sesi} simpan={(n) => ubah('sesi', n)} />
        <Isian label="Target km" jenis="angka" desimal={2} min={0} maks={200} contoh="0" nilai={h.km ?? undefined} simpan={(n) => ubah('km', n)} />
        <Isian label="Detail" jenis="panjang" lebar nilai={h.detail} simpan={(n) => ubah('detail', n)} />
      </div>
      {(h.diubah || isi.versiRabu) && <button type="button" className="tombol tombol-garis" onClick={() => simpanBanyak(id, kembali)}>Kembalikan rencana asli</button>}
    </div>
  );
}
