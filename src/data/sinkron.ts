// Sinkron dengan Firestore: satu ruang, marathon/{uid}. Tidak menyentuh koleksi lain.
import {
  collection, deleteField, doc, getDocFromCache, getDocFromServer, getDocsFromCache, getDocsFromServer, onSnapshot, query, serverTimestamp, setDoc, Timestamp, where, writeBatch,
  type DocumentData, type DocumentSnapshot, type Firestore,
} from 'firebase/firestore';
import { denganAntre, isiAntre, jumlahAntre, tambahAntre, ubahAntre } from './antre.ts';
import { POLA_ID, type Dok, type KumpulanDok, type Nilai, type Perubahan } from './bentuk.ts';
import { atur, lihat, simpan, simpanBanyak, type Belakang, type Sinkron } from './gudang.ts';
import { ingat, ingatan } from './ingatan.ts';
import { pecahSeed, rakitSeed, type MetaIsi } from './isi.ts';
import { tulisSalinan } from './salinan.ts';

/** Catatan yang berubah sedikit sebelum batas terakhir ikut diambil lagi, untuk tulisan yang datangnya tidak berurutan. */
const TUMPANG = 600;
/** Setelah selama ini tanpa kabar dari server, statusnya ditulis offline walau browser merasa tersambung. */
const SABAR = 10_000;
const jamKini = () => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date());

function susun(perubahan: Perubahan[]): DocumentData {
  const hasil: DocumentData = {};
  for (const [jalur, nilai] of perubahan) {
    let d = hasil;
    for (const k of jalur.slice(0, -1)) d = d[k] ??= {};
    d[jalur.at(-1)!] = nilai === undefined ? deleteField() : nilai;
  }
  return hasil;
}
const ambil = (d: Dok | undefined, jalur: string[]): Nilai => jalur.reduce<Nilai>((x, k) => (x && typeof x === 'object' && !Array.isArray(x) ? x[k] : undefined), d);
/** Urutan kunci di dalam peta tidak berarti apa-apa, jadi diurutkan sebelum dibandingkan. */
const teks = (n: Nilai) => JSON.stringify(n, (_, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
/** Cadangan ditulis kolom demi kolom, jadi kolom yang tidak ada di cadangan tetap. */
export function ratakan(d: Dok, jalur: string[] = []): Perubahan[] {
  return Object.entries(d).flatMap(([k, n]): Perubahan[] => (n && typeof n === 'object' && !Array.isArray(n) ? ratakan(n, [...jalur, k]) : n === undefined ? [] : [[[...jalur, k], n]]));
}

export async function mulaiSinkron(db: Firestore, uid: string): Promise<Omit<Belakang, 'masuk' | 'keluar'> & { henti(): void }> {
  const isi = collection(db, 'marathon', uid, 'isi'); const catatan = collection(db, 'marathon', uid, 'catatan');
  const LENGKAP = `marathon-lengkap:${uid}`;
  let server: KumpulanDok = {};
  const diubah = new Map<string, number>(); const menunggu = new Set<string>(); const sesiIni = new Set<string>();
  let terakhir = 0; let tersambung = false; let ditolak = false; let galat = ''; let jam = jamKini(); let stabil = Date.now();
  let henti: (() => void)[] = []; let sedangAmbil = ''; let mati = false; let tundaSalinan: ReturnType<typeof setTimeout> | undefined;

  // ── Ke layar ──
  const terbit = () => {
    atur({ dok: denganAntre(uid, server) });
    clearTimeout(tundaSalinan); tundaSalinan = setTimeout(salin, 800);
  };
  const salin = () => { clearTimeout(tundaSalinan); if (!mati && lihat().isi) void tulisSalinan(uid, 'dok', lihat().dok); };
  const status = () => {
    if (mati) return;
    const n = jumlahAntre(uid);
    if (tersambung && !n) stabil = Date.now();
    const s: Sinkron = ditolak ? { jenis: 'ditolak' } : galat ? { jenis: 'galat', pesan: galat }
      : !navigator.onLine || Date.now() - stabil > SABAR ? { jenis: 'offline', menunggu: n }
      : !tersambung ? { jenis: 'menyambung' } : n ? { jenis: 'menyimpan' } : { jenis: 'tersinkron', jam };
    if (JSON.stringify(s) !== JSON.stringify(lihat().sinkron)) atur({ sinkron: s });
    if (lihat().tahap === 'memuat') { const pesan = s.jenis === 'offline' ? 'Rencanamu belum ada di perangkat ini. Sambungkan ke internet sekali untuk mengambilnya.' : s.jenis === 'galat' ? s.pesan : ''; if (pesan !== lihat().pesan) atur({ pesan }); }
  };
  const gagal = (e: { code?: string }) => {
    tersambung = false;
    if (e.code === 'permission-denied') { ditolak = true; if (!lihat().isi) atur({ tahap: 'ditolak' }); }
    else if (e.code === 'resource-exhausted') galat = 'Kuota gratis hari ini habis. Catatanmu aman di perangkat ini dan dikirim besok.';
    else if (e.code !== 'unavailable') galat = 'Sinkron berhenti. Catatanmu aman di perangkat ini.';
    status();
  };

  // ── Ke server ──
  const kirim = (id: string, perubahan: Perubahan[], w: number) => {
    const tanda = (jalur: string[]) => `${id}|${JSON.stringify(jalur)}|${w}`;
    const milikKiriman = new Set(perubahan.map(([j]) => JSON.stringify(j)));
    const cocok = (j: string[], b: { w: number }) => b.w === w && milikKiriman.has(JSON.stringify(j));
    for (const [j] of perubahan) sesiIni.add(tanda(j));
    setDoc(doc(catatan, id), { ...susun(perubahan), diubah: serverTimestamp() }, { merge: true }).then(
      () => { ubahAntre(uid, id, cocok, () => null); jam = jamKini(); status(); },
      (e: { code?: string }) => { for (const [j] of perubahan) sesiIni.delete(tanda(j)); ubahAntre(uid, id, cocok, (b) => ({ ...b, x: 1 })); gagal(e); terbit(); },
    );
  };
  const tulis = (id: string, perubahan: Perubahan[]) => { kirim(id, perubahan, tambahAntre(uid, id, perubahan, true)); status(); };

  /** Sisa antrean dari sesi sebelumnya: kirim yang belum pernah sampai, lupakan yang sudah. */
  const cocokkanAntre = () => {
    for (const { id, butir } of isiAntre(uid)) {
      if (menunggu.has(id)) continue; // Firestore masih memegang kirimannya.
      for (const { jalur, b } of butir) {
        if (sesiIni.has(`${id}|${JSON.stringify(jalur)}|${b.w}`)) continue;
        const sama = teks(ambil(server[id], jalur)) === teks(b.n);
        if (!sama && (!b.t || b.x || b.w > (diubah.get(id) ?? 0))) {
          ubahAntre(uid, id, (j, c) => c.w === b.w && teks(j) === teks(jalur), (c) => ({ n: c.n, w: c.w, t: 1 }));
          kirim(id, [[jalur, b.n]], b.w);
        } else ubahAntre(uid, id, (j, c) => c.w === b.w && teks(j) === teks(jalur), () => null);
      }
    }
  };

  // ── Dari server ──
  const catat = (d: DocumentSnapshot) => {
    if (!d.exists()) { delete server[d.id]; menunggu.delete(d.id); return; }
    const { diubah: t, ...sisa } = d.data() as DocumentData;
    server[d.id] = sisa as Dok;
    if (d.metadata.hasPendingWrites) menunggu.add(d.id); else menunggu.delete(d.id);
    if (t instanceof Timestamp && !d.metadata.hasPendingWrites) { diubah.set(d.id, t.toMillis()); terakhir = Math.max(terakhir, t.seconds); }
  };
  const pakaiIsi = (meta: MetaIsi, docs: DocumentSnapshot[]) => {
    const s = rakitSeed(meta, Object.fromEntries(docs.map((d) => [d.id, d.data() as { versi: string; json: string }])));
    if (s) { atur({ isi: s, tahap: 'siap' }); void tulisSalinan(uid, 'isi', s); }
    return !!s;
  };
  const ambilIsi = async (meta: MetaIsi) => {
    if (sedangAmbil === meta.versi) return;
    sedangAmbil = meta.versi;
    try { if (!pakaiIsi(meta, (await getDocsFromServer(isi)).docs)) galat = 'Isi rencana di server belum lengkap. Impor ulang dari Pengaturan.'; }
    catch (e) { gagal(e as { code?: string }); } finally { sedangAmbil = ''; status(); }
  };
  const dengarkan = () => {
    henti.forEach((f) => f()); ditolak = false; galat = ''; stabil = Date.now();
    let utuh = terakhir === 0;
    henti = [
      // Satu baca: cukup untuk tahu apakah isi rencana berubah.
      onSnapshot(doc(isi, 'meta'), { includeMetadataChanges: true }, (d) => {
        if (d.metadata.fromCache || d.metadata.hasPendingWrites) return;
        if (!d.exists()) { if (!lihat().isi) atur({ tahap: 'kosong' }); return; }
        const meta = d.data() as MetaIsi;
        if (meta.versi !== lihat().isi?.versi) void ambilIsi(meta);
      }, gagal),
      // Hanya catatan yang berubah sejak terakhir kali. Tulisan yang masih menunggu selalu ikut.
      onSnapshot(query(catatan, where('diubah', '>', new Timestamp(Math.max(0, terakhir - TUMPANG), 0))), { includeMetadataChanges: true }, (s) => {
        const keluar: string[] = [];
        for (const c of s.docChanges({ includeMetadataChanges: true })) if (c.type === 'removed') keluar.push(c.doc.id); else catat(c.doc);
        // Keluar dari daftar berarti tulisannya ditolak dan dokumennya kembali ke bentuk lama.
        for (const id of keluar) getDocFromCache(doc(catatan, id)).then(catat, () => { delete server[id]; menunggu.delete(id); }).then(terbit);
        tersambung = !s.metadata.fromCache;
        // Ambilan penuh pertama: yang tidak ada di server dibuang dari salinan lama.
        if (tersambung && utuh) { utuh = false; const ada = new Set(s.docs.map((d) => d.id)); for (const id of Object.keys(server)) if (!ada.has(id)) delete server[id]; }
        if (tersambung) { jam = jamKini(); ingat(LENGKAP, String(Object.keys(server).length)); cocokkanAntre(); }
        terbit(); status();
      }, gagal),
    ];
    status();
  };

  // ── Mulai dari yang sudah ada di perangkat ──
  const kosong = { docs: [] as DocumentSnapshot[] };
  const [isiLama, catatanLama] = await Promise.all([lihat().isi ? kosong : getDocsFromCache(isi).catch(() => kosong), getDocsFromCache(catatan).catch(() => kosong)]);
  const meta = isiLama.docs.find((d) => d.id === 'meta')?.data() as MetaIsi | undefined;
  if (meta) pakaiIsi(meta, isiLama.docs);
  const tercatat = Number(ingatan(LENGKAP));
  if (tercatat && catatanLama.docs.length >= tercatat) { catatanLama.docs.forEach(catat); terbit(); }
  else { catatanLama.docs.forEach((d) => d.metadata.hasPendingWrites && menunggu.add(d.id)); server = { ...lihat().dok }; }

  const cobaLagi = () => { if (!mati) dengarkan(); };
  const terlihat = () => { if (document.visibilityState === 'hidden') salin(); else if (ditolak || galat) cobaLagi(); };
  const jaga = setInterval(status, 3000);
  for (const n of ['online', 'offline', 'storage']) addEventListener(n, status);
  document.addEventListener('visibilitychange', terlihat); addEventListener('pagehide', salin);
  dengarkan();

  return {
    tulis, cobaLagi,
    async impor(seed, lapor) {
      if (!navigator.onLine) throw Object.assign(new Error('offline'), { code: 'unavailable' });
      const { meta: m, bagian } = pecahSeed(seed); const total = m.bagian.length + 1;
      lapor(0, total);
      // Satu kiriman utuh: semuanya masuk atau tidak sama sekali.
      const b = writeBatch(db);
      for (const [id, json] of Object.entries(bagian)) b.set(doc(isi, id), { versi: m.versi, json });
      b.set(doc(isi, 'meta'), { ...m, diimpor: serverTimestamp() });
      await b.commit();
      lapor(total, total);
      atur({ isi: seed, tahap: 'siap' }); void tulisSalinan(uid, 'isi', seed);
      for (const [n, { berat }] of Object.entries(seed.awal.mingguan)) if (!(await getDocFromServer(doc(catatan, `minggu-${n}`))).exists()) simpan(`minggu-${n}`, ['berat'], berat);
    },
    async pulihkan(dok) { for (const [id, d] of Object.entries(dok)) if (d && POLA_ID.test(id)) { const p = ratakan(d); if (p.length) simpanBanyak(id, p); } },
    henti() {
      mati = true; henti.forEach((f) => f()); clearInterval(jaga); clearTimeout(tundaSalinan);
      for (const n of ['online', 'offline', 'storage']) removeEventListener(n, status);
      document.removeEventListener('visibilitychange', terlihat); removeEventListener('pagehide', salin);
    },
  };
}
