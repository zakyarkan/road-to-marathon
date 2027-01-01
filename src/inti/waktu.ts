import { bulat } from './angka.ts';

/** Semua tanggal disimpan sebagai teks YYYY-MM-DD dan dihitung di UTC, jadi zona waktu perangkat tidak ikut campur. */
const keMs = (t: string) => Date.parse(`${t}T00:00:00Z`);
const dariMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const tambahHari = (t: string, n: number) => dariMs(keMs(t) + n * 86400000);
export const selisihHari = (dari: string, sampai: string) => Math.round((keMs(sampai) - keMs(dari)) / 86400000);
/** Tanggal 1 bulan berikutnya. `bulan` 1–12. */
export const awalBulanBerikut = (tahun: number, bulan: number) => dariMs(Date.UTC(tahun, bulan, 1));
export const bulanDari = (t: string) => Number(t.slice(5, 7));

/** "Hari ini" selalu menurut Jakarta, walau HP sedang memakai zona waktu lain. */
export const hariIniJakarta = (sekarang: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(sekarang);

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const namaHari = (t: string) => HARI[new Date(keMs(t)).getUTCDay()]!;
export const namaHariPendek = (t: string) => HARI_PENDEK[new Date(keMs(t)).getUTCDay()]!;
/** "Sab, 2 Jan" */
export const tanggalPendek = (t: string) => `${namaHariPendek(t)}, ${Number(t.slice(8))} ${BULAN_PENDEK[bulanDari(t) - 1]}`;
/** "Sabtu, 2 Januari 2027" */
export const tanggalPanjang = (t: string) => `${namaHari(t)}, ${Number(t.slice(8))} ${BULAN[bulanDari(t) - 1]} ${t.slice(0, 4)}`;

const dua = (n: number) => String(n).padStart(2, '0');
/** 473 -> "7:53" */
export const formatPace = (detik: number) => { const d = bulat(detik); return `${Math.floor(d / 60)}:${dua(d % 60)}`; };
/** 2550 -> "42:30", 4530 -> "1:15:30" */
export function formatDurasi(detik: number): string {
  const d = bulat(detik);
  return d < 3600 ? formatPace(d) : `${Math.floor(d / 3600)}:${dua(Math.floor((d % 3600) / 60))}:${dua(d % 60)}`;
}
/** Menerima "42,5" (menit), "42:30", dan "1:15:30". Hasilnya detik, atau null kalau tidak terbaca. */
export function bacaDurasi(teks: string): number | null {
  const t = teks.trim();
  if (/^\d+(?:[.,]\d+)?$/.test(t)) { const d = bulat(Number(t.replace(',', '.')) * 60); return d > 0 ? d : null; }
  const m = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(t);
  if (!m) return null;
  const [jam, menit, detik] = [Number(m[1] ?? 0), Number(m[2]), Number(m[3])];
  if (m[1] !== undefined && menit > 59) return null;
  return jam * 3600 + menit * 60 + detik || null;
}
