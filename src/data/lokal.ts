// Hanya untuk pengembangan: membaca data-pribadi/ lewat server dev di laptop. Tidak ikut ke hasil build.
import { slug } from '../inti/gym.ts';
import type { CatatanGerakan, Seed } from '../inti/jenis.ts';
import type { Catatan } from '../inti/turunan.ts';
import { hariIniJakarta } from '../inti/waktu.ts';

const ambil = async (n: string) => {
  const r = await fetch(`${import.meta.env.BASE_URL}__lokal/${n}`);
  if (!r.ok) throw new Error(`${n} tidak ada. Jalankan npm run ekstrak dulu.`);
  return r.json();
};

/** `?hari=2027-01-02` mengganti tanggal hari ini. `?isi=uji` memakai catatan karangan dari uji-rumus.json. */
export async function muatLokal(): Promise<{ seed: Seed; catatan: Catatan; hariIni: string }> {
  const q = new URLSearchParams(location.search);
  const seed: Seed = await ambil('seed.json');
  const catatan: Catatan = { hari: {}, minggu: { 0: seed.awal.mingguan['00']! }, tes: { lari: {}, aerobik: {} }, pengaturan: {} };
  if (q.get('isi') === 'uji') {
    const { masukan: m } = await ambil('uji-rumus.json');
    for (const [t, { durasiMenit, ...x }] of Object.entries<Record<string, number>>(m.harian))
      catatan.hari[t] = { ...x, ...(durasiMenit ? { durasiDetik: durasiMenit * 60 } : {}) };
    for (const [t, g] of Object.entries<Record<string, CatatanGerakan>>(m.logGym))
      catatan.hari[t] = { ...catatan.hari[t], gerakan: Object.fromEntries(Object.entries(g).map(([n, c]) => [slug(n), c])) };
    catatan.minggu = m.mingguan;
    catatan.tes = { lari: m.tes, aerobik: m.tesAerobik };
  }
  return { seed, catatan, hariIni: q.get('hari') ?? hariIniJakarta() };
}
