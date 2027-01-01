// Hanya untuk pengembangan: membaca data-pribadi/ lewat server dev di laptop. Tidak ikut ke hasil build.
import { slug } from '../inti/gym.ts';
import type { CatatanGerakan, Seed } from '../inti/jenis.ts';
import type { Dok, KumpulanDok } from './bentuk.ts';
import { idHari, idMinggu } from './bentuk.ts';
import { atur, pakaiBelakang } from './gudang.ts';

const ambil = async (n: string) => {
  const r = await fetch(`${import.meta.env.BASE_URL}__lokal/${n}`);
  if (!r.ok) throw new Error(`${n} tidak ada. Jalankan npm run ekstrak dulu.`);
  return r.json();
};

/** `?isi=uji` memakai catatan karangan dari uji-rumus.json. Perubahan hanya hidup di memori. */
export async function mulaiLokal() {
  pakaiBelakang({
    tulis: () => {}, cobaLagi: () => {}, masuk: async () => {}, keluar: async () => atur({ tahap: 'keluar' }),
    impor: async (isi, lapor) => { lapor(1, 1); atur({ isi, tahap: 'siap' }); }, pulihkan: async (dok) => atur({ dok }),
  });
  const q = new URLSearchParams(location.search);
  if (q.get('versi') === 'baru') atur({ versiBaru: () => location.reload() });
  if (q.get('isi') === 'ditolak') return atur({ tahap: 'ditolak', akun: 'contoh@contoh.test', sinkron: { jenis: 'ditolak' } });
  if (q.get('isi') === 'keluar') return atur({ tahap: 'keluar' });
  if (q.get('isi') === 'kosong') return atur({ tahap: 'kosong', sinkron: { jenis: 'contoh' } });
  const seed: Seed = await ambil('seed.json');
  const dok: KumpulanDok = { [idMinggu(0)]: seed.awal.mingguan['00']! as unknown as Dok };
  if (q.get('isi') === 'uji') {
    const { masukan: m } = await ambil('uji-rumus.json');
    for (const [t, { durasiMenit, ...x }] of Object.entries<Record<string, number>>(m.harian))
      dok[idHari(t)] = { ...x, ...(durasiMenit ? { durasiDetik: durasiMenit * 60 } : {}) };
    for (const [t, g] of Object.entries<Record<string, CatatanGerakan>>(m.logGym))
      dok[idHari(t)] = { ...dok[idHari(t)], gerakan: Object.fromEntries(Object.entries(g).map(([n, c]) => [slug(n), c as Dok])) };
    for (const [n, c] of Object.entries<Dok>(m.mingguan)) dok[idMinggu(Number(n))] = c;
    dok.tes = { lari: m.tes, aerobik: m.tesAerobik };
  }
  atur({ tahap: 'siap', isi: seed, dok, sinkron: { jenis: 'contoh' } });
}
