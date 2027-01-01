import { bulat, bulatKe, rataRata } from './angka.ts';
import type { CatatanMinggu, MingguRencana, Pengaturan } from './jenis.ts';
import type { RingkasanMinggu } from './ringkasan.ts';
import { awalBulanBerikut, tambahHari } from './waktu.ts';

export const bmi = (berat: number, tinggiCm: number) => berat / (tinggiCm / 100) ** 2;
export const beratMinimalNormal = (tinggiCm: number) => 18.5 * (tinggiCm / 100) ** 2;

export interface MakanFase { fase: string; lariPerMinggu: number; berat: number; kebutuhan: number; surplus: number; target: number; protein: number; karbo: number; lemak: number }
export function makanPerFase(
  fase: { fase: string; surplus: number }[], minggu: MingguRencana[], ringkasan: RingkasanMinggu[],
  p: Pick<Pengaturan, 'tinggi' | 'umur' | 'faktorAktivitas' | 'surplus'>,
): MakanFase[] {
  const rk = new Map(ringkasan.map((r) => [r.minggu, r]));
  return fase.map((f) => {
    const m = minggu.filter((x) => x.fase === f.fase);
    const berat = rataRata(m.map((x) => x.targetBerat)) ?? 0;
    const km = rataRata(m.map((x) => rk.get(x.minggu)?.kmTarget ?? 0)) ?? 0;
    const gym = rataRata(m.map((x) => rk.get(x.minggu)?.gymTarget ?? 0)) ?? 0;
    const surplus = p.surplus?.[f.fase] ?? f.surplus;
    const kebutuhan = bulatKe((10 * berat + 6.25 * p.tinggi - 5 * p.umur + 5) * p.faktorAktivitas + (km * berat) / 7 + (gym * 200) / 7, 10);
    const target = bulatKe(kebutuhan + surplus, 10);
    const protein = bulat(2 * berat);
    const lemak = bulat((0.27 * target) / 9);
    return { fase: f.fase, lariPerMinggu: km, berat, kebutuhan, surplus, target, protein, lemak, karbo: bulat((target - 4 * protein - 9 * lemak) / 4) };
  });
}

export interface Timbangan { bulan: number; target: number; berat: number | null; selisih: number | null; saran: string }
export function timbanganBulanan(minggu: MingguRencana[], c: Record<number, CatatanMinggu | undefined>, hariIni: string): Timbangan[] {
  return Array.from({ length: 12 }, (_, i) => {
    const akhir = awalBulanBerikut(2027, i + 1);
    const target = minggu.findLast((m) => m.mulai <= akhir)!.targetBerat;
    const dari = tambahHari(akhir, -14);
    const berat = rataRata(minggu.filter((m) => m.mulai >= dari && m.mulai < akhir).map((m) => c[m.minggu]?.berat ?? 0).filter((b) => b > 0));
    const selisih = berat === null ? null : berat - target;
    const saran = selisih === null ? (akhir <= hariIni ? 'Belum ditimbang' : '')
      : selisih < -0.7 ? 'Tambah 250 kkal per hari' : selisih > 1.5 ? 'Terlalu cepat, kurangi surplus 150 kkal' : 'Sesuai jalur';
    return { bulan: i + 1, target, berat, selisih, saran };
  });
}
