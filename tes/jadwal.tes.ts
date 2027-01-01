// Perubahan jadwal: rencana asli harus selamat, dan rantai saran beban harus mengikuti apa yang benar-benar dikerjakan.
import { describe, expect, it } from 'vitest';
import { terapkanPerubahan } from '../src/data/bentuk.ts';
import { denganIstilah } from '../src/inti/istilah.ts';
import type { BarisLog, HariRencana, Seed } from '../src/inti/jenis.ts';
import { hitung, type Catatan } from '../src/inti/turunan.ts';
import { tambahHari } from '../src/inti/waktu.ts';

const hari = (tanggal: string, minggu: number, x: Partial<HariRencana>): HariRencana => ({
  tanggal, minggu, jenis: 'Istirahat', sesi: 'Istirahat', km: null, lari: false, gym: false, detail: 'd', gerakan: '', zonaPace: null, zonaHR: null, info: '', fase: '1 Uji', ...x,
});
const baris = (tanggal: string, gerakan: string, sesi: BarisLog['sesi'], badan = false): BarisLog => ({ tanggal, gerakan, sesi, target: '2×10', badan, alat: 'alat' });
const A = '2027-01-04';
const t = (n: number) => tambahHari(A, n);
// Senin istirahat, Rabu rumah, Jumat kaki, Sabtu dorong. Dua minggu.
const rencana = [0, 7].flatMap((g) => [0, 1, 2, 3, 4, 5, 6].map((i) => hari(t(g + i), 1 + g / 7,
  i === 2 ? { jenis: 'Rumah', sesi: 'Full Body rumah', gym: true } : i === 4 ? { jenis: 'Gym', sesi: 'Gym Kaki', gym: true } : i === 5 ? { jenis: 'Gym', sesi: 'Gym Dorong', gym: true } : i === 1 ? { jenis: 'Easy', sesi: 'Easy run 3 km', km: 3, lari: true, zonaPace: 'easy', zonaHR: 'easy' } : {})));
const seed = denganIstilah({
  rencana, logGym: [0, 7].flatMap((g) => [baris(t(g + 2), 'Squat ransel', 'Rumah'), baris(t(g + 4), 'Leg press', 'Kaki'), baris(t(g + 4), 'Leg curl', 'Kaki'), baris(t(g + 5), 'Lateral raise', 'Dorong')]),
  kamus: ['Squat ransel', 'Leg press', 'Leg curl', 'Lateral raise', 'Goblet squat', 'Plank'].map((gerakan) => ({ gerakan, alat: `alat ${gerakan}`, otot: '', bebanAwal: '', cara: '', pengganti: '', diRumah: '' })),
  program: { rabuGym: { tabel: [{ gerakan: 'Leg press', alat: 'mesin', target: '3 × 10', sesi: '', bebanAwal: '' }, { gerakan: 'Plank', alat: 'matras', target: '2 × 40 dtk', sesi: '', bebanAwal: '' }] } },
  mingguan: [1, 2].map((m) => ({ minggu: m, mulai: t((m - 1) * 7), fokus: '', targetBerat: 50, fase: '1 Uji' })),
  makan: { bawaan: { tinggi: 170, umur: 30, faktorAktivitas: 1.4 }, fase: [{ fase: '1 Uji', surplus: 0 }] },
  pace: { bawaan: { hrMaks: 200, targetMarathonDetik: 18000 }, tes: [{ tanggal: '2026-12-31', nama: '', km: 5, hasilDetik: 1800 }], aerobik: [] },
  race: { checkpoint: [], split: [{ segmen: '', km: 42.195, gel: '', pikiran: '' }] },
} as unknown as Seed);
const catatan = (h: Catatan['hari']): Catatan => ({ hari: h, minggu: {}, tes: { lari: {}, aerobik: {} }, race: { event: {}, checklist: {} }, pengaturan: {} });
const lihat = (h: Catatan['hari'], tanggal: string, hariIni = t(13)) => { const r = hitung(seed, catatan(h), hariIni); return { h: r.hari.find((x) => x.tanggal === tanggal)!, g: r.gym.get(tanggal) ?? [], r }; };

describe('perubahan jadwal', () => {
  it('tanpa perubahan sama dengan rencana asli', () => {
    const { r } = lihat({}, A);
    expect(r.hari.map(({ sesi, km, gym, lari }) => ({ sesi, km, gym, lari }))).toEqual(seed.rencana.map(({ sesi, km, gym, lari }) => ({ sesi, km, gym, lari })));
    expect([...r.gym.values()].flat().map((g) => g.gerakan)).toEqual(seed.logGym.map((b) => b.gerakan));
    expect(r.hari.some((h) => h.diubah)).toBe(false);
  });
  it('Rabu versi gym mengganti gerakan dan bebannya ikut rantai', () => {
    const { h, g, r } = lihat({ [t(2)]: { versiRabu: 'gym', gym: true, gerakan: { 'leg-press': { beban: 40, rep: [10, 10, 10] } } } }, t(2));
    expect(h.sesi).toBe('Full Body di gym');
    expect(g.map((x) => [x.gerakan, x.target, x.saran])).toEqual([['Leg press', '3×10', 30], ['Plank', '2×40 dtk', 'badan']]);
    expect(r.gym.get(t(4))![0]).toMatchObject({ gerakan: 'Leg press', saran: 45, terakhir: { tanggal: t(2) } });
  });
  it('sesi lain di hari gym mengganti daftar, sesi asli tetap tersimpan', () => {
    const { h, g } = lihat({ [t(5)]: { sesiPengganti: 'Kaki' } }, t(5));
    expect([h.sesi, h.asli.sesi, h.diubah, h.gymTambahan]).toEqual(['Leg day', 'Push day', true, false]);
    expect(g.map((x) => x.gerakan)).toEqual(['Leg press', 'Leg curl']);
  });
  it('sesi tambahan di hari istirahat dihitung selesai tanpa menambah jadwal', () => {
    const { h, r } = lihat({ [A]: { sesiPengganti: 'Dorong', gym: true } }, A);
    expect([h.sesi, h.jenis, h.gymTambahan]).toEqual(['Push day', 'Gym', true]);
    expect([r.dasbor.sesiGymSelesai, r.dasbor.sesiGymTotal, r.minggu[0]!.gymTarget, r.minggu[0]!.gymSelesai]).toEqual([1, 6, 3, 1]);
    expect(r.minggu[0]!.kepatuhan).toBeCloseTo(1 / 4);
  });
  it('kepatuhan tidak pernah lewat 100%', () => {
    const penuh = { [t(1)]: { lari: true }, [t(2)]: { gym: true }, [t(4)]: { gym: true }, [t(5)]: { gym: true }, [A]: { sesiPengganti: 'Kaki' as const, gym: true } };
    expect(lihat(penuh, A).r.minggu[0]!.kepatuhan).toBe(1);
  });
  it('gerakan yang diganti tidak mengotori rantai gerakan aslinya', () => {
    const { g, r } = lihat({ [t(4)]: { gerakan: { 'leg-press': { ganti: 'Goblet squat', beban: 12, rep: [10, 10] } } } }, t(4));
    expect(g[0]).toMatchObject({ gerakan: 'Goblet squat', asalnya: 'Leg press', kunci: 'leg-press', alat: 'alat Goblet squat', saran: 8 });
    expect(r.gym.get(t(11))![0]).toMatchObject({ gerakan: 'Leg press', saran: 30, terakhir: null });
  });
  it('km, sesi, dan detail bisa diubah; lari di hari istirahat dinilai seperti easy run', () => {
    expect(lihat({ [t(1)]: { ubah: { km: 2, sesi: 'Lari pendek' } } }, t(1)).h).toMatchObject({ km: 2, sesi: 'Lari pendek', detail: 'd', asli: { km: 3 } });
    const { h, r } = lihat({ [A]: { ubah: { km: 4 }, lari: true, hr: 150 } }, A);
    expect([h.lari, h.lariTambahan, h.targetHR, h.evaluasi]).toEqual([true, true, '≤155', 'HR terkendali. Ini kuncinya.']);
    expect(r.minggu[0]!.kmTarget).toBe(7);
  });
});

describe('simpan per kolom', () => {
  it('kolom lain di dokumen yang sama tidak tersentuh, dan undefined mengosongkan', () => {
    const awal = { km: 5, gerakan: { a: { beban: 6, rep: [1, null] }, b: { beban: 2 } } };
    expect(terapkanPerubahan(awal, [[['gerakan', 'a', 'beban'], 7], [['hr'], 150], [['km'], undefined]])).toEqual({ hr: 150, gerakan: { a: { beban: 7, rep: [1, null] }, b: { beban: 2 } } });
    expect(awal.gerakan.a.beban).toBe(6);
  });
});
