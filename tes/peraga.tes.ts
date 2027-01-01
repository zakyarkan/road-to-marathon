import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { namaPeraga, OTOT_GERAKAN } from '../src/komponen/peraga/daftar.ts';
import { PERAGAAN } from '../src/komponen/peraga/gerakan.ts';
import { OTOT } from '../src/komponen/peraga/otot.ts';
import { campur, susunRangka, type Pose } from '../src/komponen/peraga/rangka.ts';

const semua = Object.entries(PERAGAAN);
/** Pose awal, akhir, dan tiga titik di antaranya, untuk tiap perpindahan. */
const jalan = (pose: Pose[], busur?: number) => pose.flatMap((p, i) => [0, 0.25, 0.5, 0.75].map((t) => campur(p, pose[(i + 1) % pose.length]!, t, busur)));

describe('peraga gerakan', () => {
  it('tiap gerakan punya pose dan daftar otot, dan ototnya ada di tubuh', () => {
    expect(Object.keys(OTOT_GERAKAN).toSorted()).toEqual(Object.keys(PERAGAAN).toSorted());
    for (const [utama, bantu] of Object.values(OTOT_GERAKAN)) { expect(utama.length).toBeGreaterThan(0); for (const o of [...utama, ...bantu]) expect(OTOT).toContain(o); expect(new Set([...utama, ...bantu]).size).toBe(utama.length + bantu.length); }
  });

  it('nama lain hanya untuk gerakan yang sama persis', () => {
    expect(namaPeraga('RDL dumbbell')).toBe('Romanian deadlift dumbbell');
    expect(namaPeraga('Gerakan yang tidak ada')).toBeUndefined();
  });

  it.each(semua)('%s: tangan dan kaki sampai ke tempatnya', (_, { pose }) => {
    for (const p of pose) {
      const { genggam, tulang } = susunRangka(p);
      for (const m of tulang) expect(m.elements.every(Number.isFinite)).toBe(true);
      const tangan = [p.tangan, p.tanganKanan ?? p.tangan] as const;
      tangan.forEach((t, i) => { if (!t.dada) expect(Math.hypot(genggam[i]!.di.x - (i ? -1 : 1) * t.di[0], genggam[i]!.di.y - t.di[1], genggam[i]!.di.z - t.di[2])).toBeLessThan(0.03); });
    }
  });

  it.each(semua)('%s: tidak ada bagian badan yang menembus lantai', (_, { pose, busur }) => {
    for (const p of jalan(pose, busur)) for (const { p: t } of susunRangka(p).titik) expect(t.y).toBeGreaterThan(0.005);
  });

  const seed = new URL('../data-pribadi/seed.json', import.meta.url);
  it.runIf(existsSync(seed))('semua gerakan di Kamus punya peraga', () => {
    const { kamus } = JSON.parse(readFileSync(seed, 'utf8')) as { kamus: { gerakan: string }[] };
    expect(kamus.filter((k) => !namaPeraga(k.gerakan)).map((k) => k.gerakan)).toEqual([]);
  });
});
