// Membandingkan SEMUA nilai di data-pribadi/uji-rumus.json dengan rencana yang sama persis dengan spreadsheet. Di CI berkasnya tidak ada, jadi tes ini dilewati.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CatatanGerakan, CatatanHari, CatatanMinggu, Seed } from '../src/inti/jenis.ts';
import { evaluasi } from '../src/inti/evaluasi.ts';
import { hitungGym, tahapGym } from '../src/inti/gym.ts';
import { makanPerFase, timbanganBulanan } from '../src/inti/makan.ts';
import { paceAktual, tabelPace, targetHR, targetPace, zonaHR } from '../src/inti/pace.ts';
import { checkpoint } from '../src/inti/race.ts';
import { dasbor, ringkasBulan, ringkasMinggu, TANGGAL_RACE } from '../src/inti/ringkasan.ts';
import { bacaDurasi } from '../src/inti/waktu.ts';

const data = (n: string) => new URL(`../data-pribadi/${n}`, import.meta.url);
const ada = existsSync(data('uji-rumus.json')) && existsSync(data('seed-spreadsheet.json'));
if (!ada) console.warn('uji-rumus dilewati: data-pribadi/ tidak ada di mesin ini.');

describe.skipIf(!ada)('uji-rumus.json', () => {
  if (!ada) return;
  const seed = JSON.parse(readFileSync(data('seed-spreadsheet.json'), 'utf8')) as Seed;
  const { masukan: m, harapan } = JSON.parse(readFileSync(data('uji-rumus.json'), 'utf8'));
  const hariIni: string = m.hariIni;
  const c: Record<string, CatatanHari> = Object.fromEntries(Object.entries<CatatanHari & { durasiMenit?: number }>(m.harian)
    .map(([t, { durasiMenit, ...x }]) => [t, { ...x, ...(durasiMenit ? { durasiDetik: durasiMenit * 60 } : {}) }]));
  const cm = m.mingguan as Record<number, CatatanMinggu>;
  const target = bacaDurasi(m.pengaturan.targetMarathon)!;
  const z = zonaHR(m.pengaturan.hrMaks);
  const pace = tabelPace(seed.pace.tes, m.tes, target);
  const rk = ringkasMinggu(seed.rencana, seed.mingguan, c, hariIni);
  const mingguDari = new Map(seed.rencana.map((h) => [h.tanggal, h.minggu]));
  const gym = hitungGym(seed.logGym.map((b) => ({
    ...b, tahap: tahapGym(mingguDari.get(b.tanggal)!, b.sesi), catatan: (m.logGym as Record<string, Record<string, CatatanGerakan>>)[b.tanggal]?.[b.gerakan],
  })));

  const aktual: Record<string, unknown> = {
    dasbor: dasbor(seed.rencana, seed.mingguan, c, cm, hariIni),
    perBulan: ringkasBulan(seed.rencana, c, hariIni),
    mingguan: rk,
    pace: pace.map((p) => ({ ...p, ...p.teks })),
    zonaHR: z,
    checkpoint: checkpoint(seed.race.checkpoint, seed.pace, { lari: m.tes, aerobik: m.tesAerobik }, null, TANGGAL_RACE, hariIni),
    makanPerFase: makanPerFase(seed.makan.fase, seed.mingguan, rk, { tinggi: m.pengaturan.tinggiCm, umur: m.pengaturan.umur, faktorAktivitas: m.pengaturan.faktorAktivitas }),
    timbanganBulanan: timbanganBulanan(seed.mingguan, cm, hariIni),
    harian: seed.rencana.map((h) => ({
      tanggal: h.tanggal, targetPace: targetPace(h.zonaPace, h.tanggal, pace), targetHR: targetHR(h.zonaHR, z),
      paceAktualDetik: paceAktual(c[h.tanggal]?.km, c[h.tanggal]?.durasiDetik), evaluasi: evaluasi(h, c[h.tanggal] ?? {}, z, hariIni),
    })),
    logGym: gym.map((g, i) => ({ tanggal: seed.logGym[i]!.tanggal, gerakan: seed.logGym[i]!.gerakan, ...g })),
  };

  // Berkas uji menyimpan sebagian angka yang sudah dibulatkan. Yang itu dibandingkan pada ketelitian yang sama.
  const KETELITIAN: Record<string, number> = {
    'perBulan.kmAktual': 1, 'perBulan.kmTarget': 1, 'pace.vdotHasil': 0.1, 'pace.vdotDipakai': 0.1,
    'makanPerFase.lariPerMinggu': 0.1, 'makanPerFase.berat': 0.1,
  };
  const beda: string[] = [];
  let jumlahNilai = 0;
  const perBagian: Record<string, number> = {};
  const banding = (h: unknown, a: unknown, jalur: string, bagian: string, kolom: string) => {
    if (h !== null && typeof h === 'object') {
      if (Array.isArray(h) && (!Array.isArray(a) || a.length !== h.length)) beda.push(`${jalur}: panjang berbeda`);
      for (const [k, v] of Object.entries(h)) banding(v, (a as Record<string, unknown> | undefined)?.[k], `${jalur}.${k}`, bagian, Array.isArray(h) ? kolom : k);
      return;
    }
    jumlahNilai++;
    perBagian[bagian] = (perBagian[bagian] ?? 0) + 1;
    const teliti = KETELITIAN[`${bagian}.${kolom}`];
    const nilai = typeof a === 'number' && teliti ? Math.floor(a / teliti + 0.5) * teliti : a;
    const sama = typeof h === 'number' ? typeof nilai === 'number' && Math.abs(nilai - h) <= 0.01 + 1e-9 : nilai === h;
    if (!sama) beda.push(`${jalur}: harus ${JSON.stringify(h)}, dapat ${JSON.stringify(a)}`);
  };
  for (const bagian of Object.keys(harapan)) banding(harapan[bagian], aktual[bagian], bagian, bagian, bagian);

  it('semua bagian harapan diperiksa', () => { expect(Object.keys(harapan).filter((k) => !(k in aktual))).toEqual([]); });
  it(`semua ${jumlahNilai} nilai cocok`, () => {
    if (process.env.LAPOR) writeFileSync(process.env.LAPOR, JSON.stringify({ jumlahNilai, perBagian, beda: beda.length, contoh: beda.slice(0, 40) }, null, 1));
    expect(beda.slice(0, 20), `${beda.length} dari ${jumlahNilai} nilai berbeda`).toEqual([]);
  });
});
