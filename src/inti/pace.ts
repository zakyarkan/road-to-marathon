import { bulat } from './angka.ts';
import { formatPace } from './waktu.ts';
import type { NamaZonaHR, TesLari, ZonaPace } from './jenis.ts';

export const KM_MARATHON = 42.195;

export function vdot(km: number, detik: number): number {
  const t = detik / 60;
  const v = (km * 1000) / t;
  return (-4.6 + 0.182258 * v + 0.000104 * v * v)
    / (0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t));
}
/** Detik per km pada fraksi `f` dari VDOT. */
export function paceDari(nilaiVdot: number, f: number): number {
  const x = f * nilaiVdot;
  return 60000 / (29.54 + 5.000663 * x - 0.007546 * x * x);
}

export interface BarisPace { tanggal: string; nama: string; km: number; hasilDetik: number | null; vdotHasil: number | null; vdotDipakai: number; teks: Record<ZonaPace, string> }

/** Tabel tes: tes tanpa hasil memakai VDOT tes sebelumnya. Tes pertama memakai fraksi yang lebih pelan. */
export function tabelPace(tes: TesLari[], hasil: Record<string, number | undefined>, targetMarathonDetik: number): BarisPace[] {
  let terakhir = 0;
  return tes.map((t, i) => {
    const hasilDetik = hasil[t.tanggal] ?? t.hasilDetik;
    const vdotHasil = hasilDetik ? vdot(t.km, hasilDetik) : null;
    terakhir = vdotHasil ?? terakhir;
    const p = (f: number) => formatPace(paceDari(terakhir, f));
    const easy = i === 0 ? [0.62, 0.53] : [0.69, 0.57];
    const long = i === 0 ? [0.6, 0.52] : [0.66, 0.57];
    return {
      tanggal: t.tanggal, nama: t.nama, km: t.km, hasilDetik: hasilDetik ?? null, vdotHasil, vdotDipakai: terakhir,
      teks: {
        easy: `${p(easy[0]!)}–${p(easy[1]!)}`, long: `${p(long[0]!)}–${p(long[1]!)}`,
        marathon: formatPace(targetMarathonDetik / KM_MARATHON), tempo: p(0.86), interval: p(0.97),
      },
    };
  });
}

const ZONA_PACE: readonly string[] = ['easy', 'long', 'marathon', 'tempo', 'interval'];
/** Memakai tes terakhir yang tanggalnya sebelum hari itu. */
export function targetPace(zona: string | null, tanggal: string, tabel: BarisPace[]): string | null {
  if (!zona || !ZONA_PACE.includes(zona)) return zona;
  return tabel.findLast((b) => b.tanggal < tanggal)?.teks[zona as ZonaPace] ?? null;
}

const FRAKSI_HR: Record<NamaZonaHR, [number, number]> = {
  pemulihan: [0.55, 0.7], easy: [0.65, 0.775], long: [0.65, 0.8], marathon: [0.81, 0.87], tempo: [0.87, 0.92], interval: [0.92, 0.97],
};
export type ZonaHR = Record<NamaZonaHR, [number, number]>;
export const zonaHR = (hrMaks: number): ZonaHR =>
  Object.fromEntries(Object.entries(FRAKSI_HR).map(([n, [a, b]]) => [n, [bulat(a * hrMaks), bulat(b * hrMaks)]])) as ZonaHR;

export function targetHR(zona: string | null, z: ZonaHR): string | null {
  switch (zona) {
    case 'easy': case 'long': return `≤${z[zona][1]}`;
    case 'marathon': case 'tempo': case 'interval': return `${z[zona][0]}–${z[zona][1]}`;
    case 'tempo-interval': return `${z.tempo[0]}–${z.interval[1]}`;
    default: return zona;
  }
}
export const paceAktual = (km?: number, detik?: number) => (km && detik ? detik / km : null);
