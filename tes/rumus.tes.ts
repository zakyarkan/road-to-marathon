// Tes kecil dengan data karangan. Jalan di mana saja, termasuk CI.
import { describe, expect, it } from 'vitest';
import { bulat } from '../src/inti/angka.ts';
import { evaluasi, KALIMAT } from '../src/inti/evaluasi.ts';
import { bacaTarget, hitungGym, tahapGym, type EntriGym } from '../src/inti/gym.ts';
import type { HariRencana, IsiRace } from '../src/inti/jenis.ts';
import { tabelPace, targetPace, zonaHR } from '../src/inti/pace.ts';
import { splitMarathon } from '../src/inti/race.ts';
import { ringkasMinggu, statusHari, streakHarian } from '../src/inti/ringkasan.ts';
import { bacaDurasi, formatDurasi, hariIniJakarta, tambahHari } from '../src/inti/waktu.ts';

describe('waktu', () => {
  it('membaca tiga bentuk durasi', () => {
    expect(['42,5', '42.5', '42:30', '1:15:30', '90'].map(bacaDurasi)).toEqual([2550, 2550, 2550, 4530, 5400]);
  });
  it('menolak durasi yang tidak masuk akal', () => {
    expect(['', 'abc', '42:75', '1:75:00', '0', '-5'].map(bacaDurasi)).toEqual([null, null, null, null, null, null]);
  });
  it('bolak-balik format durasi', () => { expect([2550, 4530, 59].map(formatDurasi)).toEqual(['42:30', '1:15:30', '0:59']); });
  it('hari ini menurut Jakarta', () => {
    expect(hariIniJakarta(new Date('2027-01-01T16:59:59Z'))).toBe('2027-01-01');
    expect(hariIniJakarta(new Date('2027-01-01T17:00:00Z'))).toBe('2027-01-02');
  });
  it('tambah hari melewati akhir bulan', () => { expect(tambahHari('2027-02-27', 2)).toBe('2027-03-01'); });
});

it('pembulatan setengah ke atas', () => { expect([0.5, 1.5, 2.5, 2.49].map(bulat)).toEqual([1, 2, 3, 2]); });

describe('pace', () => {
  const tes = [{ tanggal: '2026-12-31', nama: 'a', km: 5, hasilDetik: 1800 }, { tanggal: '2027-02-01', nama: 'b', km: 5, hasilDetik: null }];
  const tabel = tabelPace(tes, {}, 18000);
  it('tes tanpa hasil memakai VDOT sebelumnya', () => { expect(tabel[1]!.vdotDipakai).toBe(tabel[0]!.vdotDipakai); });
  it('hari tes masih memakai tes sebelumnya', () => {
    expect(targetPace('easy', '2027-02-01', tabel)).toBe(tabel[0]!.teks.easy);
    expect(targetPace('easy', '2027-02-02', tabel)).toBe(tabel[1]!.teks.easy);
  });
  it('teks bebas dibiarkan', () => { expect(targetPace('Pakai RPE 8', '2027-02-02', tabel)).toBe('Pakai RPE 8'); });
});

describe('evaluasi', () => {
  const z = zonaHR(190); // easy ≤147, long ≤152
  const hari = (jenis: HariRencana['jenis'], zonaPace: string | null = null) => ({ jenis, zonaPace, tanggal: '2027-03-01' });
  const e = (j: HariRencana['jenis'], c: object, hariIni = '2027-03-02', zona: string | null = null) => evaluasi(hari(j, zona), c, z, hariIni);
  it('batas HR easy dan long run', () => {
    expect(e('Easy', { lari: true, hr: 147 })).toBe(KALIMAT.terkendali);
    expect(e('Easy', { lari: true, hr: 155 })).toBe(KALIMAT.cepat);
    expect(e('Easy', { lari: true, hr: 156 })).toBe(KALIMAT.keras);
    expect(e('Long run', { lari: true, hr: 152 })).toBe(KALIMAT.terkendali);
  });
  it('nyeri mengalahkan semuanya kecuali kalimat gym di hari lari', () => {
    expect(e('Easy', { lari: true, nyeri: 4 })).toBe(KALIMAT.nyeri);
    expect(e('Long run', { gym: true, nyeri: 5, rpe: 7 })).toBe(KALIMAT.gymTercatat);
  });
  it('tes aerobik dinilai seperti easy, tes lain sesi kunci', () => {
    expect(e('Tes', { lari: true }, undefined, 'easy')).toBe(KALIMAT.isiHR);
    expect(e('Tes', { lari: true }, undefined, 'Secepat yang stabil')).toBe(KALIMAT.kunci);
  });
  it('terlewat hanya kalau harinya sudah lewat, dan tidak untuk jalan atau istirahat', () => {
    expect(e('Gym', {}, '2027-03-01')).toBe('');
    expect(e('Gym', {})).toBe(KALIMAT.terlewat);
    expect([e('Jalan', {}), e('Istirahat', {})]).toEqual(['', '']);
  });
});

describe('saran beban', () => {
  const sesi = (tahap: EntriGym['tahap'], beban?: number, rep?: number[], gerakan = 'Leg press'): EntriGym =>
    ({ tanggal: '', gerakan, target: '2×8–10', badan: false, tahap, catatan: { beban, rep } });
  const saran = (x: EntriGym[]) => hitungGym(x).map((h) => h.saran);
  it('membaca target', () => {
    expect(bacaTarget('3×8–12')).toEqual({ set: 3, rep: 12, satuan: 'rep', perSisi: false });
    expect(bacaTarget('2×20 dtk/sisi')).toEqual({ set: 2, rep: 20, satuan: 'dtk', perSisi: true });
  });
  it('naik hanya kalau semua set mencapai target', () => {
    expect(saran([sesi(1, 30, [10, 10]), sesi(1, 35, [10, 9]), sesi(1)])).toEqual([30, 35, 35]);
  });
  it('sesi kosong meneruskan saran', () => { expect(saran([sesi(1, 30, [10, 10]), sesi(1), sesi(1)])).toEqual([30, 35, 35]); });
  it('tahap 5 ringan dan tidak menjadi acuan', () => {
    expect(saran([sesi(4, 60, [10, 10]), sesi(4), sesi(5, 42, [10, 10]), sesi(4)])).toEqual([30, 65, 42, 65]);
  });
  it('masuk tahap 6 turun 15% sekali saja', () => { expect(saran([sesi(4, 60, [9, 9]), sesi(6), sesi(6)])).toEqual([30, 51, 51]); });
  it('pull-up dibantu: bantuan berkurang, lalu +5 di tahap 6', () => {
    const p = 'Pull-up dibantu';
    expect(hitungGym([sesi(3, 30, [10, 10], p), sesi(3, undefined, undefined, p), sesi(6, undefined, undefined, p)]))
      .toEqual([{ saran: 30, hasil: 'Kurangi bantuan berikutnya' }, { saran: 27.5, hasil: '' }, { saran: 32.5, hasil: '' }]);
  });
  it('tahap menurut minggu, dengan pengecualian sesi Rumah', () => {
    expect([0, 4, 5, 12, 13, 27, 28, 42, 43, 47, 48, 52].map((m) => tahapGym(m, 'Kaki'))).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    expect([16, 24, 38].map((m) => [tahapGym(m, 'Rumah'), tahapGym(m, 'Kaki')])).toEqual([[5, 3], [5, 3], [5, 4]]);
  });
});

it('streak berhenti di minggu yang gagal dan kosong untuk minggu berjalan', () => {
  const minggu = [0, 1, 2].map((n) => ({ minggu: n, mulai: tambahHari('2027-01-04', n * 7), fokus: '', targetBerat: 1, fase: '' }));
  const rencana = minggu.map((m) => ({ tanggal: m.mulai, minggu: m.minggu, jenis: 'Gym', lari: false, gym: true, km: null }) as HariRencana);
  const r = ringkasMinggu(rencana, minggu, { '2027-01-04': { gym: true } }, '2027-01-19');
  expect(r.map((x) => [x.kepatuhan, x.streak])).toEqual([[1, 1], [0, 0], [0, null]]);
});

describe('streak harian', () => {
  // Jumat rest day, lalu gym, lari + gym, rest day, lari, gym.
  const pola = [[0, 0], [0, 1], [1, 1], [0, 0], [1, 0], [0, 1]];
  const rencana = pola.map(([lari, gym], i) => ({ tanggal: tambahHari('2027-01-01', i), lari: !!lari, gym: !!gym }) as HariRencana);
  const c = { '2027-01-02': { gym: true }, '2027-01-03': { lari: true, gym: true }, '2027-01-05': { lari: true } };
  const streak = (hari: string, catatan: Parameters<typeof streakHarian>[1] = c) => streakHarian(rencana, catatan, hari);
  it('rest day ikut dihitung, mulai 1 Januari', () => { expect(['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-04'].map((t) => streak(t))).toEqual([0, 1, 2, 4]); });
  it('hari ini yang belum dikerjakan belum memutus, kemarin yang terlewat memutus', () => {
    expect([streak('2027-01-06'), streak('2027-01-07')]).toEqual([5, 0]);
    expect(['2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05'].map((t) => streak(t, {}))).toEqual([1, 0, 1, 1]);
  });
  it('mengisi yang terlewat menyambung lagi', () => { expect(streak('2027-01-07', { ...c, '2027-01-06': { gym: true } })).toBe(6); });
  it('baru sebagian: tidak memutus, tetapi belum selesai', () => {
    const s = { ...c, '2027-01-03': { lari: true } };
    expect([statusHari(rencana[2]!, s, '2027-01-04'), streak('2027-01-04', s)]).toEqual(['sebagian', 4]);
  });
  it('sesi tambahan di rest day tidak memutus kalau batal', () => {
    const tambahan = { ...rencana[0]!, gym: true, gymTambahan: true };
    expect([{}, { '2027-01-01': { gym: true } }].map((x) => statusHari(tambahan, x, '2027-01-02'))).toEqual(['istirahat', 'selesai']);
  });
  it('keadaan tiap hari', () => { expect(rencana.map((h) => statusHari(h, { '2027-01-02': { gym: true } }, '2027-01-05'))).toEqual(['istirahat', 'selesai', 'terlewat', 'istirahat', 'belum', 'belum']); });
});

it('split marathon berjumlah tepat sama dengan target', () => {
  const split: IsiRace['split'] = [5, 5, 11, 9, 7, 5.195].map((km) => ({ segmen: '', km, gel: '', pikiran: '' }));
  const hasil = splitMarathon(split, 17940);
  expect(hasil.at(-1)!.kumulatifDetik).toBe(17940);
  expect(hasil.reduce((a, s) => a + s.km * s.paceDetik, 0)).toBeCloseTo(17940, 6);
  expect(hasil[0]!.paceDetik - hasil[4]!.paceDetik).toBeCloseTo(6, 6);
});
