// xlsx -> data-pribadi/seed.json. Hanya jalan di laptop; berkas masukan dan hasilnya tidak pernah masuk repo.
// seed-spreadsheet.json sama persis dengan spreadsheet, dipakai tes rumus. seed.json sudah memuat data-pribadi/ubahan.json, kalau ada.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { periksaSeed } from '../src/inti/kontrol.ts';

const berkas = (n) => fileURLToPath(new URL(`../data-pribadi/${n}`, import.meta.url));
const buku = XLSX.read(readFileSync(berkas('road-to-marathon-2027.xlsx')), { cellDates: false, cellFormula: true });
const tab = (nama) => {
  const ws = buku.Sheets[nama];
  if (!ws) throw new Error(`Tab "${nama}" tidak ada`);
  const sel = (a) => ws[a];
  return {
    sel,
    teks: (a) => { const v = sel(a)?.v; return v === undefined || v === null ? '' : String(v); },
    angka: (a) => { const v = sel(a)?.v; return typeof v === 'number' ? v : null; },
    rumus: (a) => sel(a)?.f ?? null,
  };
};
const rentang = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const waktu = (seri) => new Date(Math.round((Date.UTC(1899, 11, 30) + seri * 86400000) / 1000) * 1000).toISOString();
const tanggal = (seri) => waktu(seri).slice(0, 10);
const detik = (hari) => (hari === null ? null : Math.round(hari * 86400));
const wajib = (x, apa) => { if (x === null || x === undefined || x === '') throw new Error(`Kosong: ${apa}`); return x; };

// ── Plan Harian
const ph = tab('Plan Harian');
const KOLOM_PACE = { G: 'easy', H: 'long', I: 'marathon', J: 'tempo', K: 'interval' };
const zonaPace = (a) => {
  const f = ph.rumus(a);
  if (!f) return ph.teks(a) || null;
  return wajib(KOLOM_PACE[f.match(/INDEX\('Pace HR'!\$([G-K])\$11/)?.[1]], `zona pace ${a}: ${f}`);
};
const zonaHR = (a) => {
  const f = ph.rumus(a);
  if (!f) return ph.teks(a) || null;
  const s = [...f.matchAll(/\$([BC])\$(2[2-6])/g)].map((m) => m[1] + m[2]).join('-');
  return wajib({ C22: 'easy', C23: 'long', 'B24-C24': 'marathon', 'B25-C25': 'tempo', 'B26-C26': 'interval', 'B25-C26': 'tempo-interval' }[s], `zona HR ${a}: ${f}`);
};
const rencana = rentang(2, 366).map((r) => ({
  tanggal: tanggal(wajib(ph.angka(`A${r}`), `tanggal A${r}`)),
  jenis: ph.teks(`B${r}`), sesi: ph.teks(`C${r}`), km: ph.angka(`D${r}`),
  lari: ph.sel(`E${r}`)?.v === false, gym: ph.sel(`F${r}`)?.v === false,
  detail: ph.teks(`G${r}`), gerakan: ph.teks(`H${r}`),
  zonaPace: zonaPace(`I${r}`), zonaHR: zonaHR(`J${r}`),
  info: ph.teks(`S${r}`), minggu: ph.angka(`T${r}`), fase: ph.teks(`U${r}`),
}));

// ── Log Gym
const lg = tab('Log Gym');
const logGym = rentang(2, 1141).map((r) => ({
  tanggal: tanggal(lg.angka(`B${r}`)), gerakan: lg.teks(`A${r}`), sesi: lg.teks(`C${r}`),
  target: lg.teks(`D${r}`), badan: lg.sel(`E${r}`)?.v === 'badan', alat: lg.teks(`L${r}`),
}));

// ── Program Gym
const pg = tab('Program Gym');
const tabelProgram = (mulai) => {
  const isi = []; let sesi = '';
  for (let r = mulai; pg.teks(`C${r}`); r++) {
    sesi = pg.teks(`B${r}`) || sesi;
    isi.push({ sesi, gerakan: pg.teks(`C${r}`), alat: pg.teks(`D${r}`), target: pg.teks(`E${r}`), bebanAwal: pg.teks(`F${r}`) });
  }
  return isi;
};
const program = {
  judul: pg.teks('B2'), pengantar: pg.teks('B3'),
  pembagian: rentang(7, 13).map((r) => ({ hari: pg.teks(`B${r}`), sesi: pg.teks(`C${r}`), tempat: pg.teks(`D${r}`), otot: pg.teks(`E${r}`), alasan: pg.teks(`F${r}`) })),
  aturan: rentang(16, 22).map((r) => pg.teks(`B${r}`)),
  tahap: [24, 53, 84, 113, 137, 157].map((r) => {
    const adaTabel = pg.teks(`B${r + 2}`) === 'Sesi';
    return { judul: pg.teks(`B${r}`), keterangan: pg.teks(`B${r + 1}`), tabel: adaTabel ? tabelProgram(r + 3) : [], catatan: adaTabel ? '' : pg.teks(`B${r + 2}`) };
  }),
  rabuGym: { judul: pg.teks('B161'), keterangan: pg.teks('B162'), tabel: tabelProgram(164) },
  alatRumah: { judul: pg.teks('B172'), butir: [173, 174].map((r) => pg.teks(`B${r}`)) },
};

// ── Kamus
const kg = tab('Kamus Gerakan');
const kamus = rentang(2, 47).map((r) => ({
  gerakan: kg.teks(`A${r}`), otot: kg.teks(`B${r}`), alat: kg.teks(`C${r}`), bebanAwal: kg.teks(`D${r}`),
  cara: kg.teks(`E${r}`), pengganti: kg.teks(`F${r}`), diRumah: kg.teks(`G${r}`),
}));

// ── Makan dan Berat
const mb = tab('Makan dan Berat');
let jam = '';
const makan = {
  judul: mb.teks('B2'), pengantar: mb.teks('B3'),
  bawaan: { tinggi: mb.angka('C7'), umur: mb.angka('C8'), faktorAktivitas: mb.angka('C9') },
  keterangan: { berat: mb.teks('D6'), umur: mb.teks('D8'), faktorAktivitas: mb.teks('D9'), bmi: mb.teks('D10'), beratMinimal: mb.teks('D11'), targetBerat: mb.teks('D12') },
  fase: rentang(16, 22).map((r) => ({ fase: mb.teks(`B${r}`), surplus: mb.angka(`F${r}`) })),
  catatanKebutuhan: mb.teks('B23'), catatanTimbangan: mb.teks('B39'), judulMenu: mb.teks('B41'),
  menu: rentang(43, 56).map((r) => { jam = mb.teks(`B${r}`) || jam; return { jam, makanan: mb.teks(`C${r}`), kkal: mb.angka(`E${r}`), protein: mb.angka(`F${r}`), karbo: mb.angka(`G${r}`), lemak: mb.angka(`H${r}`) }; }),
  catatanMenu: mb.teks('B58'),
  penambah: rentang(62, 68).map((r) => ({ nama: mb.teks(`B${r}`), kkal: mb.angka(`D${r}`) })),
  aturan: rentang(71, 77).map((r) => mb.teks(`B${r}`)),
};

// ── Mingguan. K2 adalah catatan berat awal, bukan isi rencana.
const mg = tab('Mingguan');
const mingguan = rentang(2, 54).map((r) => ({ minggu: mg.angka(`A${r}`), mulai: tanggal(mg.angka(`B${r}`)), fokus: mg.teks(`C${r}`), targetBerat: mg.angka(`J${r}`), fase: mg.teks(`R${r}`) }));
const awal = { mingguan: { '00': { berat: wajib(mg.angka('K2'), 'berat awal Mingguan K2') } } };

// ── Pace HR
const pr = tab('Pace HR');
const pace = {
  bawaan: { hrMaks: pr.angka('B4'), targetMarathonDetik: detik(pr.angka('B5')) },
  catatan: { pembuka: pr.teks('A2'), hrMaks: pr.teks('C4'), target: pr.teks('C5'), easy: pr.teks('A7'), format: pr.teks('A38') },
  tes: rentang(11, 17).map((r) => ({ tanggal: tanggal(pr.angka(`A${r}`)), nama: pr.teks(`B${r}`), km: pr.angka(`C${r}`), hasilDetik: detik(pr.angka(`D${r}`)) })),
  zona: rentang(21, 26).map((r) => ({ nama: pr.teks(`A${r}`), rasa: pr.teks(`D${r}`), porsi: pr.teks(`G${r}`) })),
  judulAerobik: pr.teks('A29'),
  aerobik: rentang(31, 36).map((r) => ({ tanggal: pr.angka(`A${r}`) === null ? null : tanggal(pr.angka(`A${r}`)), keterangan: pr.teks(`B${r}`), paceDetik: detik(pr.angka(`C${r}`)), hr: pr.angka(`D${r}`) })),
};

// ── Race
const rc = tab('Race');
const race = {
  target: rentang(6, 8).map((r) => ({ nama: rc.teks(`B${r}`), waktuDetik: rc.rumus(`C${r}`) ? null : detik(rc.angka(`C${r}`)), arti: rc.teks(`E${r}`) })),
  checkpoint: rentang(13, 21).map((r) => ({ tanggal: tanggal(rc.angka(`B${r}`)), tes: rc.teks(`C${r}`), patokanDetik: detik(rc.angka(`D${r}`)), kalauBelum: rc.teks(`G${r}`) })),
  event: rentang(26, 30).map((r) => ({ tanggal: tanggal(rc.angka(`B${r}`)), nama: rc.teks(`C${r}`), pakaiUntuk: rc.teks(`D${r}`), status: rc.teks(`E${r}`), ikut: rc.sel(`F${r}`)?.v === true, catatan: rc.teks(`G${r}`) })),
  split: rentang(35, 40).map((r) => ({ segmen: rc.teks(`B${r}`), km: rc.angka(`C${r}`), gel: rc.teks(`F${r}`), pikiran: rc.teks(`G${r}`) })),
  checklist: rentang(45, 53).map((r) => ({ tugas: rc.teks(`C${r}`), kapan: rc.teks(`D${r}`), siap: rc.sel(`B${r}`)?.v === true })),
};

// ── Panduan: baris yang hanya berisi kolom B adalah judul bagian
const pn = tab('Panduan');
const panduan = { judul: pn.teks('B2'), bagian: [] };
for (const r of rentang(3, 88)) {
  const b = pn.teks(`B${r}`), c = pn.teks(`C${r}`);
  if (b && !c) panduan.bagian.push({ judul: b, butir: [] });
  else if (b) panduan.bagian.at(-1).butir.push({ judul: b, isi: c });
}

// ── Analisis dan data Strava
const an = tab('Analisis Strava');
const JARAK = { '5 km': 5, '10 km': 10, 'Half marathon': 21.0975, '30 km': 30 };
const analisis = {
  judul: an.teks('B2'), pengantar: an.teks('B3'),
  temuan: rentang(5, 11).map((r) => ({ judul: an.teks(`B${r}`), isi: an.teks(`D${r}`) })),
  ukuran: rentang(15, 21).map((r) => an.teks(`B${r}`)),
  rekor: rentang(25, 28).map((r) => ({ jarak: an.teks(`B${r}`), km: wajib(JARAK[an.teks(`B${r}`)], `jarak rekor B${r}`), detik: detik(an.angka(`C${r}`)), tanggal: tanggal(an.angka(`E${r}`)), catatan: an.teks(`F${r}`) })),
};
const ds = tab('Data Strava');
const strava = rentang(2, 296).map((r) => ({
  waktu: waktu(ds.angka(`A${r}`)).slice(0, 19), jenis: ds.teks(`B${r}`), nama: ds.teks(`C${r}`), km: ds.angka(`D${r}`), detik: detik(ds.angka(`E${r}`)),
  hr: ds.angka(`G${r}`), hrMaks: ds.angka(`H${r}`), elevasi: ds.angka(`I${r}`), cadence: ds.angka(`J${r}`),
  dihitung: ds.teks(`K${r}`) === 'Ya', catatan: ds.teks(`L${r}`), link: ds.teks(`M${r}`),
}));

const db = tab('Dashboard');
const fokusBulan = rentang(78, 89).map((r) => db.teks(`D${r}`));

const isi = {
  kontrol: JSON.parse(readFileSync(berkas('angka-kontrol.json'), 'utf8')),
  awal, rencana, logGym, program, kamus, makan, mingguan, fokusBulan, pace, race, panduan, analisis, strava,
};
const beriVersi = (x) => ({ versi: createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 12), ...x });
function tulis(nama, seed) {
  const hasil = periksaSeed(seed);
  const gagal = hasil.filter((h) => !h.cocok);
  for (const h of gagal) console.error(`TIDAK COCOK  ${h.nama}\n  harus ${h.harus}\n  dapat ${h.dapat}`);
  if (gagal.length) { console.error(`\nekstrak berhenti: ${gagal.length} dari ${hasil.length} angka kontrol tidak cocok. ${nama} tidak ditulis.`); process.exit(1); }
  writeFileSync(berkas(nama), JSON.stringify(seed));
  console.log(`${nama}: ${hasil.length} dari ${hasil.length} angka kontrol cocok. Versi ${seed.versi}.`);
}

// ── Perubahan sesudah spreadsheet dibuat: { beratAwal, teks: [{ dari, jadi }] }
const satuDesimal = (x) => Math.round(x * 10) / 10;
function denganUbahan(isi, { beratAwal, teks = [] }) {
  const baru = structuredClone(isi);
  if (beratAwal) {
    // Semua target bergeser sama besar, jadi laju naik per minggunya tetap seperti rencana.
    const geser = beratAwal - isi.awal.mingguan['00'].berat;
    baru.awal.mingguan['00'].berat = beratAwal;
    for (const m of baru.mingguan) m.targetBerat = satuDesimal(m.targetBerat + geser);
    const k = baru.kontrol;
    Object.assign(k, { beratAwal: satuDesimal(k.beratAwal + geser), beratAkhir: satuDesimal(k.beratAkhir + geser), jumlahTargetBerat: satuDesimal(k.jumlahTargetBerat + geser * isi.mingguan.length) });
  }
  for (const { dari, jadi } of teks) {
    let kena = 0;
    const ganti = (x) => { for (const [k, v] of Object.entries(x)) if (typeof v === 'string') { if (v.includes(dari)) { kena++; x[k] = v.replace(dari, () => jadi); } } else if (v && typeof v === 'object') ganti(v); };
    ganti(baru);
    if (kena !== 1) throw new Error(`ubahan.json: teks "${dari.slice(0, 30)}…" ditemukan ${kena} kali, seharusnya sekali`);
  }
  return baru;
}

tulis('seed-spreadsheet.json', beriVersi(isi));
tulis('seed.json', beriVersi(existsSync(berkas('ubahan.json')) ? denganUbahan(isi, JSON.parse(readFileSync(berkas('ubahan.json'), 'utf8'))) : isi));
