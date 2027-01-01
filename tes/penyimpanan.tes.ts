import { beforeEach, describe, expect, it } from 'vitest';
import { denganAntre, isiAntre, jumlahAntre, tambahAntre, ubahAntre } from '../src/data/antre.ts';
import { terapkanPerubahan } from '../src/data/bentuk.ts';
import { pecahSeed, rakitSeed } from '../src/data/isi.ts';
import type { Seed } from '../src/inti/jenis.ts';
import { bacaCadangan } from '../src/layar/Cadangan.tsx';

const simpanan = new Map<string, string>(); let penuh = false;
beforeEach(() => {
  simpanan.clear(); penuh = false;
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => simpanan.get(k) ?? null, setItem: (k: string, v: string) => { if (penuh) throw new Error('penuh'); simpanan.set(k, v); }, removeItem: (k: string) => simpanan.delete(k) } });
});

describe('antrean', () => {
  it('menimpa tampilan sampai diakui, kolom lain tetap', () => {
    tambahAntre('u', 'hari-2027-01-05', [[['km'], 4], [['gerakan', 'a', 'rep'], [8, null]]], true);
    expect(jumlahAntre('u')).toBe(2);
    expect(denganAntre('u', { 'hari-2027-01-05': { km: 1, hr: 150, gerakan: { a: { beban: 5 } } } })).toEqual({ 'hari-2027-01-05': { km: 4, hr: 150, gerakan: { a: { beban: 5, rep: [8, null] } } } });
  });
  it('pengakuan untuk nilai lama tidak menghapus ketikan yang lebih baru', () => {
    const w1 = tambahAntre('u', 'tes', [[['a'], 1]], true); tambahAntre('u', 'tes', [[['a'], 2]], true);
    ubahAntre('u', 'tes', (_, b) => b.w === w1, () => null); expect(denganAntre('u', {})).toEqual({ tes: { a: 2 } });
  });
  it('mengosongkan satu kelompok membatalkan isinya, yang ditulis sesudahnya tetap berlaku', () => {
    tambahAntre('u', 'd', [[['ubah', 'km'], 3]], false); tambahAntre('u', 'd', [[['ubah'], undefined]], false); expect(jumlahAntre('u')).toBe(1);
    tambahAntre('u', 'd', [[['ubah', 'sesi'], 'x']], false); expect(denganAntre('u', { d: { ubah: { km: 9, detail: 'y' } } })).toEqual({ d: { ubah: { sesi: 'x' } } });
  });
  it('tetap bekerja di memori kalau penyimpanan browser penuh', () => { penuh = true; tambahAntre('p', 'd', [[['km'], 3]], false); expect(isiAntre('p')[0]!.butir[0]!.b.n).toBe(3); });
});

it('mengubah satu kolom tidak mengubah dokumen asalnya', () => {
  const asal = { gerakan: { a: { beban: 5 } } }; const baru = terapkanPerubahan(asal, [[['gerakan', 'a', 'beban'], undefined]]);
  expect(asal).toEqual({ gerakan: { a: { beban: 5 } } }); expect(baru).toEqual({ gerakan: { a: {} } });
});

describe('isi rencana', () => {
  const seed = { versi: 'v', kontrol: { a: 1 }, awal: { mingguan: {} }, rencana: [{ tanggal: '2027-01-31' }, { tanggal: '2027-02-01' }], logGym: [{ tanggal: '2027-02-03' }], program: {}, kamus: [], makan: {}, mingguan: [], fokusBulan: ['x'], pace: {}, race: {}, panduan: {}, analisis: {}, strava: [{ waktu: '2022-09-01T05:00:00' }, { waktu: '2025-01-01T05:00:00' }] } as unknown as Seed;
  const { meta, bagian } = pecahSeed(seed); const simpan = Object.fromEntries(Object.entries(bagian).map(([id, json]) => [id, { versi: 'v', json }]));
  it('dipecah per bulan dan per tahun, lalu kembali sama', () => { expect(Object.keys(bagian)).toEqual(expect.arrayContaining(['rencana-2027-01', 'rencana-2027-02', 'loggym-2027-02', 'strava-2022', 'strava-2025'])); expect(rakitSeed(meta, simpan)).toEqual(seed); });
  it('bagian yang hilang atau dari versi lain tidak pernah dipakai', () => { expect(rakitSeed(meta, { ...simpan, pace: undefined })).toBeNull(); expect(rakitSeed(meta, { ...simpan, pace: { versi: 'lama', json: '{}' } })).toBeNull(); });
});

it('cadangan hanya menerima dokumen catatan yang dikenal', () => {
  const buat = (catatan: unknown, jenis = 'catatan-marathon') => JSON.stringify({ jenis, catatan });
  expect(bacaCadangan(buat({ 'hari-2027-01-05': { km: 4 }, tes: {} }))).toHaveProperty('tes');
  for (const x of [buat({ 'biz/meta': {} }), buat({ tes: [] }), buat({}, 'lain'), '[]', '{']) expect(() => bacaCadangan(x)).toThrow();
});
