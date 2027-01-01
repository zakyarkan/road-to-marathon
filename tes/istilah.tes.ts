// Istilah Inggris hanya untuk tampilan. Catatan lama harus tetap ketemu lewat nama aslinya.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { slug } from '../src/inti/gym.ts';
import { denganIstilah, istilah, namaJenis } from '../src/inti/istilah.ts';
import type { Seed } from '../src/inti/jenis.ts';
import { hitung, type Catatan } from '../src/inti/turunan.ts';

describe('istilah', () => {
  it.each([
    ['Gym Dorong', 'Push day'], ['Long run 8 km + Gym Tarik', 'Long run 8 km + Pull day'], ['Gym Kaki', 'Leg day'], ['Jumat · Kaki', 'Jumat · Leg day'], ['baru gym Tarik sore', 'baru pull day sore'],
    ['Istirahat + timbang', 'Rest day + timbang'], ['Istirahat total', 'Full rest day'], ['Tanjakan 8×45 dtk', 'Hill repeats 8×45 dtk'], ['6 km di pace Marathon', '6 km di marathon pace'],
    ['ukur HR istirahat', 'ukur resting HR'], ['HR istirahat', 'Resting HR'], ['Romanian deadlift 1 kaki', 'Single-leg Romanian deadlift'], ['Row ransel 1 tangan', 'Single-arm backpack row'], ['Mesin kabel + tali', 'Cable machine + rope'],
  ])('%s menjadi %s', (lama, baru) => { expect(istilah(lama)).toBe(baru); expect(istilah(baru)).toBe(baru); });
  it.each(['Tarik napas dulu. Dorong pelan.', 'Kaki masih istirahat.', 'Kaki, punggung', 'Sudah selesai. Istirahat.', 'Tanjakan: pelan saja', 'Berat badan naik pelan', 'Barbell back squat'])('kalimat biasa dibiarkan: %s', (t) => expect(istilah(t)).toBe(t));
  it('jenis sesi', () => expect([namaJenis('Istirahat'), namaJenis('Kualitas'), namaJenis('Easy')]).toEqual(['Rest day', 'Quality run', 'Easy']));
});

const berkas = new URL('../data-pribadi/seed.json', import.meta.url);
describe.skipIf(!existsSync(berkas))('istilah di rencana asli', () => {
  if (!existsSync(berkas)) return;
  const lama = JSON.parse(readFileSync(berkas, 'utf8')) as Seed; const salinan = structuredClone(lama); const baru = denganIstilah(lama);
  it('yang tersimpan tidak berubah, dan kuncinya sama', () => {
    expect(lama).toEqual(salinan);
    expect(baru.logGym.map((b) => [b.gerakan, b.sesi, b.target])).toEqual(lama.logGym.map((b) => [b.gerakan, b.sesi, b.target]));
    expect(baru.kamus.map((k) => [k.gerakan, k.pengganti])).toEqual(lama.kamus.map((k) => [k.gerakan, k.pengganti]));
    expect(baru.race.checklist.map((c) => c.tugas)).toEqual(lama.race.checklist.map((c) => c.tugas)); expect(baru.strava).toBe(lama.strava);
    expect(new Set(lama.kamus.map((k) => istilah(k.gerakan))).size).toBe(lama.kamus.length);
  });
  it('catatan yang sudah ada menghasilkan saran dan riwayat yang sama', () => {
    // Setiap gerakan diberi catatan di kemunculan pertamanya, disimpan dengan kunci lama.
    const hari: Catatan['hari'] = {}; const sudah = new Set<string>();
    for (const b of lama.logGym) if (!sudah.has(b.gerakan)) { sudah.add(b.gerakan); const h = (hari[b.tanggal] ??= { gym: true }); (h.gerakan ??= {})[slug(b.gerakan)] = { beban: 41, rep: [15, 15, 15, 15] }; }
    const catatan: Catatan = { hari, minggu: {}, tes: { lari: {}, aerobik: {} }, race: { event: {}, checklist: {} }, pengaturan: {} };
    const [a, b] = [lama, baru].map((s) => hitung(s, catatan, '2027-06-01')); const inti = (t: typeof a) => [...t!.riwayat].map(([n, r]) => [n, r.map((g) => [g.tanggal, g.kunci, g.saran, g.hasil, g.catatan?.beban])]);
    expect(inti(b)).toEqual(inti(a)); expect(b!.dasbor).toEqual(a!.dasbor); expect(inti(b).flatMap((x) => x[1] as unknown[][]).filter((g) => g[4] === 41)).toHaveLength(45);
  });
});
