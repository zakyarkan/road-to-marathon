// Rencana yang berlaku = rencana asli + perubahan yang dicatat pengguna. Rencana asli tidak pernah ditimpa.
import { BEBAN, slug, tahapGym } from './gym.ts';
import { istilah } from './istilah.ts';
import type { BarisLog, CatatanHari, HariRencana, JenisHari, Seed, SesiGym } from './jenis.ts';
import { selisihHari } from './waktu.ts';

export type HariEfektif = HariRencana & { asli: HariRencana; diubah: boolean; lariTambahan: boolean; gymTambahan: boolean };
/** `kunci` menandai tempat catatan disimpan, jadi tetap sama walau gerakannya diganti. */
export type BarisEfektif = BarisLog & { kunci: string; asalnya: string | null };

export const SESI_GYM: SesiGym[] = ['Kaki', 'Dorong', 'Tarik', 'Rumah'];
export const namaSesiGym = (s: SesiGym) => (s === 'Rumah' ? 'Full Body rumah' : istilah(`Gym ${s}`));
const BAGIAN_GYM = new RegExp([...SESI_GYM.map(namaSesiGym), 'Full Body di gym'].join('|'));
/** "Long run 8 km + Pull day" menjadi "Pull day". Nama yang ditulis sendiri dibiarkan utuh. */
export const bagianGym = (sesi: string) => sesi.match(BAGIAN_GYM)?.[0] ?? sesi;

export function terapkan(seed: Seed, catatan: Record<string, CatatanHari | undefined>): { hari: HariEfektif[]; log: BarisEfektif[] } {
  const perTanggal = new Map<string, BarisLog[]>();
  for (const b of seed.logGym) perTanggal.set(b.tanggal, [...(perTanggal.get(b.tanggal) ?? []), b]);
  const mingguDari = new Map(seed.rencana.map((h) => [h.tanggal, h.minggu]));
  const kamus = new Map(seed.kamus.map((k) => [k.gerakan, k]));

  /** Daftar gerakan untuk sesi pengganti: dari tanggal terdekat yang tahapnya sama. */
  const daftarSesi = (sesi: SesiGym, tanggal: string, minggu: number): BarisLog[] => {
    const jarak = (t: string) => Math.abs(selisihHari(tanggal, t)) + (tahapGym(mingguDari.get(t) ?? 0, sesi) === tahapGym(minggu, sesi) ? 0 : 1000);
    const calon = [...perTanggal].filter(([, b]) => b[0]!.sesi === sesi).map(([t]) => t);
    const t = calon.reduce((a, b) => (jarak(b) < jarak(a) ? b : a));
    return perTanggal.get(t)!.map((b) => ({ ...b, tanggal }));
  };

  const log: BarisEfektif[] = [];
  const hari = seed.rencana.map((h): HariEfektif => {
    const c = catatan[h.tanggal];
    const asli = perTanggal.get(h.tanggal) ?? [];
    const pengganti = c?.sesiPengganti && c.sesiPengganti !== asli[0]?.sesi ? c.sesiPengganti : null;
    const rabuGym = !pengganti && asli[0]?.sesi === 'Rumah' && c?.versiRabu === 'gym';
    const baris: BarisLog[] = pengganti ? daftarSesi(pengganti, h.tanggal, h.minggu)
      : rabuGym ? seed.program.rabuGym.tabel.map((g) => ({ tanggal: h.tanggal, gerakan: g.gerakan, sesi: 'Rumah', target: g.target.replace(/\s*×\s*/, '×'), badan: !(g.gerakan in BEBAN), alat: g.alat }))
        : asli;
    const efektif = baris.map((b): BarisEfektif => {
      const kunci = slug(b.gerakan);
      const ganti = c?.gerakan?.[kunci]?.ganti;
      if (!ganti || ganti === b.gerakan) return { ...b, kunci, asalnya: null };
      const k = kamus.get(ganti);
      return { ...b, gerakan: ganti, alat: k?.alat ?? '', badan: !!k && !(ganti in BEBAN), kunci, asalnya: b.gerakan };
    });
    log.push(...efektif);

    const u = c?.ubah ?? {};
    const gym = h.gym || !!pengganti;
    const lariTambahan = !h.lari && !!u.km;
    const lari = h.lari || lariTambahan;
    let sesi = h.sesi;
    if (pengganti) sesi = h.gym ? h.sesi.replace(BAGIAN_GYM, namaSesiGym(pengganti)) : h.lari ? `${h.sesi} + ${namaSesiGym(pengganti)}` : namaSesiGym(pengganti);
    else if (rabuGym) sesi = h.sesi.replace('Full Body rumah', 'Full Body di gym');
    const jenis: JenisHari = lariTambahan ? 'Easy' : pengganti && !h.lari ? (pengganti === 'Rumah' ? 'Rumah' : 'Gym') : h.jenis;
    return {
      ...h, jenis, gym, lari, sesi: u.sesi ?? sesi, km: u.km ?? h.km, detail: u.detail ?? h.detail,
      gerakan: pengganti || rabuGym ? baris.map((b) => `${istilah(b.gerakan)} ${b.target}`).join('\n') : h.gerakan,
      zonaPace: h.zonaPace ?? (lariTambahan ? 'easy' : null), zonaHR: h.zonaHR ?? (lariTambahan ? 'easy' : null),
      asli: h, diubah: u.sesi !== undefined || u.km !== undefined || u.detail !== undefined || !!pengganti,
      lariTambahan, gymTambahan: !h.gym && gym,
    };
  });
  return { hari, log };
}
