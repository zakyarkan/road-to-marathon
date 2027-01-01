import { describe, expect, it } from 'vitest';
import type { AktivitasStrava } from '../src/inti/jenis.ts';
import { lariBersih, lariPerBulan, ukuranTahun } from '../src/inti/strava.ts';

const a = (waktu: string, ubah: Partial<AktivitasStrava> = {}): AktivitasStrava =>
  ({ waktu: `${waktu}T05:30:00`, jenis: 'Lari', nama: 'uji', km: 10, detik: 4800, hr: 150, hrMaks: null, elevasi: null, cadence: null, dihitung: true, catatan: null, link: '', ...ubah }) as AktivitasStrava;
const data = [a('2025-01-02'), a('2025-01-20', { km: 20, detik: 10800, hr: 170 }), a('2025-03-01', { hr: null }), a('2025-03-02', { jenis: 'Jalan' }), a('2025-03-03', { dihitung: false }), a('2026-01-01', { km: 5, detik: 2000 })];

describe('riwayat strava', () => {
  it('hanya menghitung lari yang ditandai dihitung', () => expect(lariBersih(data)).toHaveLength(4));
  it('tujuh ukuran per tahun, pace dibobot jarak, HR kosong diabaikan', () => {
    const [jumlah, km, pace, terjauh, panjang, hr, keras] = ukuranTahun(data, 2025);
    expect([jumlah, km, terjauh, panjang, hr, keras]).toEqual([3, 40, 20, 1, 160, 0.5]);
    expect(pace).toBeCloseTo((4800 + 10800 + 4800) / 40);
  });
  it('tahun tanpa lari tidak membagi dengan nol', () => expect(ukuranTahun(data, 2024)).toEqual([0, 0, null, 0, 0, null, null]));
  it('dua belas bulan, termasuk yang kosong', () => {
    const b = lariPerBulan(data, 2025);
    expect(b.map((x) => x.km)).toEqual([30, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(b[1]).toEqual({ km: 0, jumlah: 0, pace: null, hr: null, terjauh: 0 });
  });
});
