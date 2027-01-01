// Piring yang salah hitung berarti beban yang salah di badan, jadi tiap beban yang bisa dipilih diperiksa.
import { describe, expect, it } from 'vitest';
import { BARBEL, BATANG, BEBAN, isiBarbel, PIRING } from '../src/inti/gym.ts';

const total = (piring: number[]) => BATANG + 2 * piring.reduce((a, b) => a + b, 0);

describe('piring barbel', () => {
  it('memakai piring terbesar dulu', () => {
    expect(isiBarbel(42.5)).toEqual({ piring: [10, 1.25], jadi: 42.5 });
    expect(isiBarbel(60).piring).toEqual([20]);
    expect(isiBarbel(97.5).piring).toEqual([20, 15, 2.5, 1.25]);
    expect(isiBarbel(105).piring).toEqual([20, 20, 2.5]);
  });
  it('tepat untuk semua kelipatan 2,5 kg', () => {
    for (let b = BATANG; b <= 300; b += 2.5) {
      const { piring, jadi } = isiBarbel(b);
      expect(jadi).toBe(b); expect(total(piring)).toBe(b);
      expect(piring).toEqual([...piring].sort((x, y) => y - x));
      expect(piring.every((p) => PIRING.includes(p))).toBe(true);
    }
  });
  it('mencari yang terdekat kalau bebannya tidak bisa dipasang, dan yang lebih ringan kalau seri', () => {
    expect(isiBarbel(37).jadi).toBe(37.5);
    expect(isiBarbel(36).jadi).toBe(35);
    expect(isiBarbel(36.25).jadi).toBe(35);
    for (let b = 20; b <= 120; b += 0.25) { const { piring, jadi } = isiBarbel(b); expect(total(piring)).toBe(jadi); expect(Math.abs(jadi - b)).toBeLessThanOrEqual(1.25); }
  });
  it('batang kosong untuk 20 kg ke bawah', () => {
    for (const b of [0, 13, 20]) expect(isiBarbel(b)).toEqual({ piring: [], jadi: 20 });
  });
  it('hanya empat gerakan, dan semuanya dikenal', () => {
    expect([...BARBEL].filter((g) => !(g in BEBAN))).toEqual([]); expect(BARBEL.size).toBe(4);
  });
});
