import { useEffect, useMemo, useRef, useState } from 'react';
import { idHari } from '../data/bentuk.ts';
import { simpan, simpanBanyak } from '../data/gudang.ts';
import { ingat, ingatan, lupakan } from '../data/ingatan.ts';
import { pergi } from '../data/rute.ts';
import { Barbel } from '../komponen/Barbel.tsx';
import { DetailGerakan } from '../komponen/DetailGerakan.tsx';
import { teksBeban, teksHasil, teksTarget } from '../komponen/Hari.tsx';
import { Ikon } from '../komponen/Ikon.tsx';
import { Isian } from '../komponen/Isian.tsx';
import { StatusSinkron } from '../komponen/Kepala.tsx';
import { Lembar } from '../komponen/Lembar.tsx';
import { Peraga } from '../komponen/Peraga.tsx';
import { angka } from '../inti/angka.ts';
import { bacaTarget, BARBEL, BEBAN, jedaBawaan, repTerisi, setLengkap } from '../inti/gym.ts';
import { istilah } from '../inti/istilah.ts';
import type { GerakanLengkap } from '../inti/turunan.ts';
import { formatPace, tanggalPendek } from '../inti/waktu.ts';
import type { PropsLayar } from './HariIni.tsx';

function Setelan({ nama, nilai, satuan, ubah }: { nama: string; nilai: number; satuan: string; ubah: (arah: 1 | -1) => void }) {
  return (
    <div className="setelan" role="group" aria-label={nama}>
      <button type="button" onClick={() => ubah(-1)} aria-label={`Kurangi ${nama.toLowerCase()}`}><Ikon nama="kurang" ukuran={28} /></button>
      <output aria-live="polite">{angka(nilai, 2)}<small>{satuan}</small></output>
      <button type="button" onClick={() => ubah(1)} aria-label={`Tambah ${nama.toLowerCase()}`}><Ikon nama="tambah" ukuran={28} /></button>
    </div>
  );
}

/** Posisi dan hitung mundur tinggal di perangkat ini, supaya sesi bisa dilanjutkan setelah aplikasi tertutup. */
interface Sesi { tanggal: string; posisi: number; jeda: { sampai: number; lama: number } | null; lama: Record<string, number> }
const KUNCI_SESI = 'marathon-sesi';
function bacaSesi(tanggal: string): Sesi | null {
  try { const s = JSON.parse(ingatan(KUNCI_SESI) ?? 'null') as Sesi | null; return s?.tanggal === tanggal ? s : null; } catch { return null; }
}

function useLayarMenyala() {
  useEffect(() => {
    let kunci: WakeLockSentinel | undefined; let selesai = false;
    const minta = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try { const k = await navigator.wakeLock.request('screen'); if (selesai) void k.release(); else kunci = k; } catch { /* Ditolak saat baterai hemat. Sesi tetap jalan. */ }
    };
    void minta();
    document.addEventListener('visibilitychange', minta);
    return () => { selesai = true; document.removeEventListener('visibilitychange', minta); void kunci?.release(); };
  }, []);
}

const beres = (g: GerakanLengkap) => setLengkap(g.target, g.catatan);

export function ModeGym({ seed, t, catatan, tanggal, mulai }: PropsLayar & { tanggal: string; mulai: number | null }) {
  const daftar = t.gym.get(tanggal)!;
  const id = idHari(tanggal);
  const hariIni = tanggal === t.hariIni;
  const hari = t.hari.find((h) => h.tanggal === tanggal)!;
  const lalu = useMemo(() => bacaSesi(tanggal), [tanggal]);
  const batas = (n: number) => Math.min(Math.max(0, n), daftar.length - 1);
  const [posisi, setPosisi] = useState(() => { const belum = daftar.findIndex((g) => !beres(g)); return batas(mulai ?? lalu?.posisi ?? Math.max(0, belum)); });
  const [jeda, setJeda] = useState(() => (lalu?.jeda && lalu.jeda.sampai > Date.now() && mulai === null ? lalu.jeda : null));
  const [lamaJeda, setLamaJeda] = useState<Record<string, number>>(lalu?.lama ?? {});
  const [ubahan, setUbahan] = useState<Record<string, { beban?: number; rep?: number }>>({});
  const [arah, setArah] = useState<'maju' | 'mundur'>();
  const [sunting, setSunting] = useState<number | null>(null);
  const [lembar, setLembar] = useState<'cara' | 'alat' | null>(null);
  const [sekarang, setSekarang] = useState(() => Date.now());
  useLayarMenyala();
  useEffect(() => { ingat(KUNCI_SESI, JSON.stringify({ tanggal, posisi, jeda, lama: lamaJeda } satisfies Sesi)); }, [tanggal, posisi, jeda, lamaJeda]);

  const g = daftar[batas(posisi)]!;
  const target = bacaTarget(g.target);
  const rep = Array.from({ length: target.set }, (_, k) => g.catatan?.rep?.[k] ?? null);
  const setKini = sunting ?? rep.findIndex((r) => r === null);
  const semuaSet = setKini < 0;
  const badan = g.saran === 'badan';
  const u = ubahan[g.kunci] ?? {};
  const beban = u.beban ?? g.catatan?.beban ?? (g.saran === 'badan' ? 0 : g.saran);
  const repKini = u.rep ?? (sunting !== null ? rep[sunting] : null) ?? target.rep;
  const langkahBeban = Math.abs(BEBAN[g.gerakan]?.[1] ?? 2.5) >= 2.5 ? 2.5 : 1;
  const langkahRep = target.satuan === 'dtk' ? 5 : 1;
  const satuan = (target.satuan === 'dtk' ? 'dtk' : 'rep') + (target.perSisi ? '/sisi' : '');
  const berikut = [...daftar.keys()].map((k) => (posisi + 1 + k) % daftar.length).find((k) => k !== posisi && !beres(daftar[k]!));
  const kamus = seed.kamus.find((k) => k.gerakan === g.gerakan);

  const berjalan = jeda !== null;
  useEffect(() => {
    if (!berjalan) return;
    const jam = setInterval(() => setSekarang(Date.now()), 250);
    return () => clearInterval(jam);
  }, [berjalan]);
  const sisa = jeda ? Math.max(0, Math.ceil((jeda.sampai - sekarang) / 1000)) : 0;
  const habis = berjalan && sisa === 0;
  useEffect(() => { if (habis) { navigator.vibrate?.(200); setJeda(null); } }, [habis]);

  const pindah = (k: number) => { if (k < 0 || k >= daftar.length || k === posisi) return; setArah(k > posisi ? 'maju' : 'mundur'); setPosisi(k); setJeda(null); setSunting(null); };
  const ubah = (apa: 'beban' | 'rep', nilai: number) => setUbahan({ ...ubahan, [g.kunci]: { ...u, [apa]: Math.max(0, nilai) } });
  const tulisSet = (k: number, nilai: number | null) => {
    const baru = Array.from({ length: Math.max(target.set, g.catatan?.rep?.length ?? 0) }, (_, i) => (i === k ? nilai : g.catatan?.rep?.[i] ?? null));
    const kosong = baru.every((r) => r === null);
    simpanBanyak(id, [[['gerakan', g.kunci, 'beban'], kosong || badan ? undefined : beban], [['gerakan', g.kunci, 'rep'], kosong ? undefined : baru]]);
    setUbahan({ ...ubahan, [g.kunci]: badan || kosong ? {} : { beban } });
    return baru;
  };
  const selesaikan = () => {
    const baru = tulisSet(setKini, repKini);
    if (sunting !== null) { setSunting(null); return; }
    if (!hariIni || (baru.slice(0, target.set).every((r) => r !== null) && berikut === undefined)) return;
    const lama = (lamaJeda[g.kunci] ?? jedaBawaan(g.tahap, g.alat)) * 1000;
    setSekarang(Date.now());
    setJeda({ sampai: Date.now() + lama, lama });
  };
  /** Jeda yang diubah dipakai lagi untuk set berikutnya di gerakan ini. */
  const geserJeda = (detik: number) => {
    if (!jeda) return;
    const lama = Math.max(15000, jeda.lama + detik * 1000);
    setLamaJeda({ ...lamaJeda, [g.kunci]: lama / 1000 });
    setJeda({ sampai: jeda.sampai + (lama - jeda.lama), lama });
  };
  const tutup = hariIni ? '#/' : `#/rencana/${tanggal}`;
  const akhiri = () => { simpan(id, ['gym'], true); lupakan(KUNCI_SESI); location.hash = tutup; };
  const gantiGerakan = (nama: string | undefined) => {
    simpanBanyak(id, [[['gerakan', g.kunci, 'ganti'], nama], [['gerakan', g.kunci, 'beban'], undefined], [['gerakan', g.kunci, 'rep'], undefined]]);
    setUbahan({ ...ubahan, [g.kunci]: {} }); setSunting(null); setLembar(null);
  };

  const sentuh = useRef<{ x: number; y: number; datar?: boolean } | null>(null);
  const lepas = (e: React.TouchEvent<HTMLElement>) => { sentuh.current = null; e.currentTarget.style.transition = ''; e.currentTarget.style.transform = ''; };
  const geser = {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => { const p = e.touches[0]!; if (e.touches.length === 1) sentuh.current = { x: p.clientX, y: p.clientY }; else lepas(e); },
    onTouchMove: (e: React.TouchEvent<HTMLElement>) => {
      const a = sentuh.current; const p = e.touches[0]!;
      if (!a) return;
      const [dx, dy] = [p.clientX - a.x, p.clientY - a.y];
      if (a.datar === undefined) { if (Math.hypot(dx, dy) < 8) return; a.datar = Math.abs(dx) > Math.abs(dy); }
      if (!a.datar) return;
      // Di ujung daftar isinya masih ikut, tetapi berat, supaya terasa tidak ada lanjutannya.
      const ujung = daftar[posisi + (dx < 0 ? 1 : -1)] === undefined;
      e.currentTarget.style.transition = 'none'; e.currentTarget.style.transform = `translateX(${ujung ? dx / 5 : dx}px)`;
    },
    onTouchCancel: lepas,
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      const a = sentuh.current; const p = e.changedTouches[0]!; lepas(e);
      if (!a) return;
      const [dx, dy] = [p.clientX - a.x, p.clientY - a.y];
      if (Math.abs(dx) > 56 && Math.abs(dx) > 1.5 * Math.abs(dy)) pindah(posisi + (dx < 0 ? 1 : -1));
    },
  };

  return (
    <main className="gym">
      <header className="gym-kepala">
        <a href={tutup} aria-label="Tutup mode gym"><Ikon nama="tutup" /></a>
        <p>{hari.sesi.replace(/^.*\+ /, '')}{!hariIni && `, ${tanggalPendek(tanggal)}`}<StatusSinkron /></p>
        <span className="redup" aria-label={`Gerakan ${posisi + 1} dari ${daftar.length}`}>{posisi + 1}/{daftar.length}</span>
        <div className="gym-langkah" aria-hidden="true">
          {daftar.map((x, k) => <i key={x.kunci} data-status={beres(x) ? 'selesai' : k === posisi ? 'kini' : undefined} />)}
        </div>
      </header>

      <ol className="gym-daftar">
        {daftar.map((x, k) => (
          <li key={x.kunci}>
            <button type="button" aria-current={k === posisi ? 'step' : undefined} onClick={() => pindah(k)}>
              <strong>{istilah(x.gerakan)}</strong><span>{beres(x) ? <><Ikon nama="cek" ukuran={20} /><span className="sr">Selesai</span></> : teksBeban(x.saran)}</span>
              <span className="redup kecil">{repTerisi(x.catatan).length ? teksHasil(x.catatan) : teksTarget(x.target)}</span>
            </button>
          </li>
        ))}
      </ol>

      <section key={g.kunci} className="gym-isi" data-arah={arah} {...geser}>
        <div>
          <h1 tabIndex={-1}>{istilah(g.gerakan)}</h1>
          <p className="redup">{g.asalnya ? `Ganti dari ${istilah(g.asalnya)}${g.alat ? `. ${g.alat}` : ''}` : g.alat}</p>
          <div className="gym-bantuan"><button type="button" onClick={() => setLembar('cara')}>Cara</button><button type="button" onClick={() => setLembar('alat')}>Alat dipakai orang</button></div>
        </div>
        <dl className="gym-fakta">
          <div><dt>Target</dt><dd>{teksTarget(g.target)}</dd></div>
          <div><dt>Saran, perkiraan</dt><dd>{badan ? 'Bodyweight' : g.saran ? teksBeban(g.saran) : 'Isi sendiri'}</dd></div>
          <div><dt>{g.terakhir ? tanggalPendek(g.terakhir.tanggal) : 'Terakhir'}</dt><dd>{g.terakhir ? teksHasil(g.terakhir.catatan) : 'Belum ada'}</dd></div>
        </dl>
        <ol className="gym-set" aria-label="Set">
          {rep.map((r, k) => {
            const teks = <>Set {k + 1}<strong>{r === null ? `${target.rep} ${satuan}` : badan ? `${r} ${satuan}` : `${angka(g.catatan?.beban ?? beban, 2)} × ${r}`}</strong></>;
            return (
              <li key={k} data-status={k === setKini ? 'kini' : r !== null ? 'selesai' : undefined}>
                {r === null ? <div>{teks}</div> : <button type="button" aria-pressed={sunting === k} aria-label={`Ubah set ${k + 1}, ${badan ? '' : `${angka(g.catatan?.beban ?? beban, 2)} kg, `}${r} ${satuan}`} onClick={() => { setSunting(sunting === k ? null : k); setJeda(null); setUbahan({ ...ubahan, [g.kunci]: { beban } }); }}>{teks}</button>}
              </li>
            );
          })}
        </ol>
        {/* Kanvasnya satu, jadi yang di sini mengalah selama lembarnya terbuka. */}
        {BARBEL.has(g.gerakan) ? <Barbel beban={beban} /> : lembar === 'cara' ? <div className="peraga-sekilas" /> : <Peraga nama={g.gerakan} buka={() => setLembar('cara')} />}
      </section>

      <section className="gym-kendali" aria-label="Isi set">
        {jeda && sisa > 0 ? (
          <div className="jeda">
            <p>{semuaSet ? 'Gerakan selesai. Istirahat' : `Istirahat sebelum set ${setKini + 1}`}</p>
            <output role="timer">{formatPace(sisa)}</output>
            {/* Tujuannya sisa detik berikutnya, jadi garisnya sampai tepat saat angkanya berganti. */}
            <div className="jeda-sisa"><i style={{ transform: `scaleX(${Math.min(1, ((sisa - 1) * 1000) / jeda.lama)})` }} /></div>
            <div className="jeda-tombol">
              <button type="button" className="tombol tombol-garis" aria-label="Kurangi istirahat 15 detik" onClick={() => geserJeda(-15)}>−15</button>
              <button type="button" className="tombol tombol-garis" aria-label="Tambah istirahat 15 detik" onClick={() => geserJeda(15)}>+15</button>
              <button type="button" className="tombol" onClick={() => { setJeda(null); if (semuaSet && berikut !== undefined) pindah(berikut); }}>{semuaSet ? 'Lanjut' : 'Lewati'}</button>
            </div>
          </div>
        ) : semuaSet ? (
          <div className="gym-selesai">
            <p className="redup">{g.hasil}</p>
            {berikut !== undefined
              ? <button type="button" className="tombol" onClick={() => pindah(berikut)}>Lanjut: {istilah(daftar[berikut]!.gerakan)}</button>
              : <button type="button" className="tombol" onClick={akhiri}>{catatan.hari[tanggal]?.gym ? 'Selesai' : 'Selesaikan sesi'}</button>}
          </div>
        ) : (
          <>
            <div className="pasangan">
              {!badan && <Setelan nama={g.gerakan === 'Pull-up dibantu' ? 'Bantuan' : 'Beban'} nilai={beban} satuan="kg" ubah={(a) => ubah('beban', beban + a * langkahBeban)} />}
              <Setelan nama={target.satuan === 'dtk' ? 'Durasi' : 'Rep'} nilai={repKini} satuan={satuan} ubah={(a) => ubah('rep', repKini + a * langkahRep)} />
            </div>
            <button type="button" className="tombol" onClick={selesaikan}>{sunting !== null ? `Simpan set ${setKini + 1}` : `Set ${setKini + 1} selesai`}</button>
          </>
        )}
        {sunting !== null
          ? <div className="gym-pindah"><button type="button" onClick={() => setSunting(null)}>Batal</button><button type="button" onClick={() => { tulisSet(sunting, null); setSunting(null); }}>Hapus set {sunting + 1}</button></div>
          : <div className="gym-pindah">
              <button type="button" disabled={posisi === 0} onClick={() => pindah(posisi - 1)}>Sebelumnya</button>
              <button type="button" disabled={posisi === daftar.length - 1} onClick={() => pindah(posisi + 1)}>Berikutnya</button>
            </div>}
      </section>

      {lembar === 'cara' && (
        <Lembar judul={istilah(g.gerakan)} atas="Cara" tutup={() => setLembar(null)}>
          <Peraga nama={g.gerakan} />
          <div className="isian"><Isian key={g.kunci} label="Catatan untuk gerakan ini" jenis="panjang" lebar nilai={g.catatan?.catatan} simpan={(n) => simpan(id, ['gerakan', g.kunci, 'catatan'], n)} /></div>
          <DetailGerakan nama={g.gerakan} kamus={kamus} t={t} ringkas />
        </Lembar>
      )}
      {lembar === 'alat' && <AlatDipakai g={g} seed={seed} ganti={gantiGerakan} tutup={() => setLembar(null)} />}
    </main>
  );
}

function AlatDipakai({ g, seed, ganti, tutup }: { g: GerakanLengkap; seed: PropsLayar['seed']; ganti: (nama: string | undefined) => void; tutup: () => void }) {
  const asli = seed.kamus.find((k) => k.gerakan === (g.asalnya ?? g.gerakan));
  const otot = (o: string) => o.toLowerCase().split(/,\s*/);
  const searah = asli ? seed.kamus.filter((k) => k.gerakan !== asli.gerakan && k.gerakan !== asli.pengganti && otot(k.otot)[0] === otot(asli.otot)[0]) : [];
  const saran = asli && asli.pengganti !== 'Sama' ? [asli.pengganti] : [];
  const diKamus = new Map(seed.kamus.map((k) => [k.gerakan, k]));
  const pilihan = [...saran, ...searah.map((k) => k.gerakan)].filter((n) => n !== g.gerakan);
  return (
    <Lembar judul="Alat dipakai orang" atas={asli && istilah(asli.gerakan)} tutup={tutup}>
      {asli && <dl className="kamus-isi"><div><dt>Penggantinya</dt><dd>{istilah(asli.pengganti)}</dd></div><div><dt>Kalau di rumah</dt><dd>{asli.diRumah}</dd></div></dl>}
      <div>
        <h3 className="subjudul">Ganti gerakan</h3>
        <p className="redup kecil">Set yang sudah diisi untuk gerakan ini dikosongkan. Bebannya dicatat atas nama gerakan pengganti.</p>
      </div>
      <ul className="daftar">
        {g.asalnya && <li><button type="button" onClick={() => ganti(undefined)}><span className="nama">{istilah(g.asalnya)}<small>Kembali ke gerakan semula</small></span></button></li>}
        {pilihan.map((n, i) => <li key={n}><button type="button" onClick={() => ganti(n)}><span className="nama">{istilah(n)}<small>{diKamus.get(n)?.alat ?? (i === 0 ? 'Saran dari Kamus' : '')}</small></span></button></li>)}
      </ul>
    </Lembar>
  );
}

/** Tanggal atau nomor gerakan yang tidak ada di rencana dikembalikan ke halaman Gym. */
export function PintuModeGym({ rute, ...p }: PropsLayar & { rute: string[] }) {
  const tanggal = rute[2] ?? [...p.t.gym.keys()].find((x) => x >= p.t.hariIni);
  const ada = !!tanggal && p.t.gym.has(tanggal);
  useEffect(() => { if (!ada) pergi('/gym'); }, [ada]);
  return ada ? <ModeGym key={tanggal} {...p} tanggal={tanggal} mulai={rute[3] ? Number(rute[3]) - 1 || 0 : null} /> : null;
}
