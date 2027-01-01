import { jumlah } from './angka.ts';
import type { CatatanTes, Checkpoint, IsiPace, IsiRace } from './jenis.ts';
import { KM_MARATHON } from './pace.ts';

export interface HasilCheckpoint extends Checkpoint { hasilDetik: number | null; status: 'Lulus' | 'Belum' | 'Nanti' | 'Belum diisi' }
/** Hasil tes lari dan tes aerobik diambil dari halaman Pace, jadi cukup diisi sekali. */
export function checkpoint(daftar: Checkpoint[], pace: IsiPace, tes: CatatanTes, hasilMarathonDetik: number | null, tanggalRace: string, hariIni: string): HasilCheckpoint[] {
  return daftar.map((k) => {
    const hasilDetik = (k.tanggal === tanggalRace ? hasilMarathonDetik
      : pace.aerobik.some((a) => a.tanggal === k.tanggal) ? tes.aerobik[k.tanggal]?.paceDetik
        : tes.lari[k.tanggal]) ?? null;
    const status = hasilDetik ? (hasilDetik <= k.patokanDetik ? 'Lulus' : 'Belum') : k.tanggal < hariIni ? 'Belum diisi' : 'Nanti';
    return { ...k, hasilDetik, status };
  });
}

const SELISIH = [6, -1, -1, -1, 0];
/** Segmen terakhir menutup sisa waktu, jadi totalnya tepat sama dengan target. */
export function splitMarathon(split: IsiRace['split'], targetDetik: number) {
  const dasar = targetDetik / KM_MARATHON;
  let kumulatif = 0;
  return split.map((s, i) => {
    const akhir = i === split.length - 1;
    const sisaKm = KM_MARATHON - jumlah(split.slice(0, i).map((x) => x.km));
    const paceDetik = akhir ? (targetDetik - kumulatif) / sisaKm : dasar + SELISIH[i]!;
    kumulatif = akhir ? targetDetik : kumulatif + paceDetik * s.km;
    return { ...s, paceDetik, kumulatifDetik: kumulatif };
  });
}
