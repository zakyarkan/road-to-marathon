// Repo ini publik, datanya tidak. Memindai berkas yang dilacak git, seluruh riwayatnya, dan dist/.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: akar, maxBuffer: 1 << 30 });
/** Semua isi riwayat lewat satu proses git, bukan satu proses per berkas. */
function* bacaRiwayat(daftar) {
  const b = execFileSync('git', ['cat-file', '--batch'], { cwd: akar, maxBuffer: 1 << 30, input: daftar.map((d) => d.id).join('\n') + '\n' });
  let i = 0;
  for (const d of daftar) {
    const akhir = b.indexOf(10, i); const [, jenis, besar] = b.subarray(i, akhir).toString().split(' ');
    if (!besar) throw new Error(`objek git tidak terbaca: ${d.nama}`);
    const isi = b.subarray(akhir + 1, akhir + 1 + Number(besar)); i = akhir + 2 + Number(besar);
    if (jenis === 'blob') yield [d.nama, isi];
  }
}
const BATAS = 40;

// Ditulis terpotong supaya skrip ini tidak menemukan dirinya sendiri.
const larangan = ['strava.com/' + 'activities'];
const fileEmail = join(akar, 'data-pribadi', 'email.txt');
if (existsSync(fileEmail)) larangan.push(...readFileSync(fileEmail, 'utf8').split(/\s+/).filter(Boolean));
if (process.env.EMAIL_PRIBADI) larangan.push(process.env.EMAIL_PRIBADI);
// Alamat pribadi apa pun dianggap bocor, jadi CI tidak perlu tahu alamat yang mana.
const EMAIL = /[a-z0-9._%+-]+@(?:gmail|googlemail|yahoo|ymail|outlook|hotmail|live|icloud|proton|protonmail)\.[a-z.]{2,}/gi;
const NAMA_TERLARANG = /(^|\/)data-pribadi\/|\.xlsx$|(^|\/)seed[^/]*\.json$|(^|\/)uji-rumus\.json$/i;

const teksSeed = new Set();
for (const fileSeed of ['seed.json', 'seed-spreadsheet.json'].map((n) => join(akar, 'data-pribadi', n)).filter(existsSync)) {
  const jalan = (x) => {
    if (typeof x === 'string') {
      for (const t of [x, ...x.split('\n')]) if (t.trim().length >= BATAS) teksSeed.add(t.trim());
    } else if (x && typeof x === 'object') Object.values(x).forEach(jalan);
  };
  jalan(JSON.parse(readFileSync(fileSeed, 'utf8')));
}

const temuan = new Set();
function periksa(nama, isi) {
  if (NAMA_TERLARANG.test(nama)) temuan.add(`${nama}: berkas data pribadi`);
  const teks = isi.toString('utf8');
  const kecil = teks.toLowerCase();
  for (const l of larangan) if (kecil.includes(l.toLowerCase())) temuan.add(`${nama}: tautan atau alamat terlarang`);
  if (EMAIL.test(teks)) temuan.add(`${nama}: alamat email pribadi`);
  EMAIL.lastIndex = 0;
  // Hasil build bisa menulis teks sebagai escape, jadi bandingkan juga bentuk itu.
  for (const t of teksSeed)
    if (teks.includes(t) || teks.includes(JSON.stringify(t).slice(1, -1))) temuan.add(`${nama}: teks dari seed.json (${t.length} karakter)`);
}

const dilacak = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').toString().split('\0').filter(Boolean);
for (const f of dilacak) if (existsSync(join(akar, f))) periksa(f, readFileSync(join(akar, f)));

let jumlahBuild = 0;
const dist = join(akar, 'dist');
if (existsSync(dist))
  for (const f of readdirSync(dist, { recursive: true })) {
    const p = join(dist, f);
    if (statSync(p).isFile()) { periksa(`dist/${f.replaceAll('\\', '/')}`, readFileSync(p)); jumlahBuild++; }
  }

let jumlahRiwayat = 0;
try {
  const objek = git('rev-list', '--objects', '--all').toString().split('\n').filter((b) => b.includes(' '));
  const daftar = objek.map((b) => ({ id: b.slice(0, b.indexOf(' ')), nama: b.slice(b.indexOf(' ') + 1) })).filter((d) => d.nama);
  for (const [nama, isi] of daftar.length ? bacaRiwayat(daftar) : []) { periksa(`riwayat:${nama}`, isi); jumlahRiwayat++; }
  const penulis = git('log', '--all', '--format=%ae%n%ce%n%B').toString();
  if (EMAIL.test(penulis)) temuan.add('riwayat: alamat email pribadi di data commit');
} catch (e) { if (git('rev-list', '-n', '1', '--all').length) throw e; /* kalau tidak, memang belum ada commit */ }

if (temuan.size) {
  console.error(`cek:privasi GAGAL, ${temuan.size} temuan:\n` + [...temuan].join('\n'));
  process.exit(1);
}
console.log(`cek:privasi lolos: ${dilacak.length} berkas repo, ${jumlahBuild} berkas build, ${jumlahRiwayat} berkas riwayat, ${teksSeed.size ? `${teksSeed.size} teks seed` : 'tanpa seed.json'}.`);
