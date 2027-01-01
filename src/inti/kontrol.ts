// Angka kontrol. Dipakai skrip ekstrak dan layar impor, jadi keduanya memeriksa hal yang sama.
// Angka yang menyangkut berat badan dan Strava datang dari seed.kontrol, bukan dari kode ini.
import type { Seed } from './jenis.ts';

export interface HasilKontrol { nama: string; harus: string; dapat: string; cocok: boolean }

const jumlah = (x: number[]) => x.reduce((a, b) => a + b, 0);
const hitung = <T,>(x: T[], kunci: (t: T) => string) => {
  const h: Record<string, number> = {};
  for (const t of x) h[kunci(t)] = (h[kunci(t)] ?? 0) + 1;
  return h;
};

export function periksaSeed(s: Seed): HasilKontrol[] {
  const hasil: HasilKontrol[] = [];
  const cek = (nama: string, dapat: unknown, harus: unknown) => {
    const a = typeof dapat === 'number' ? String(Math.round(dapat * 100) / 100) : JSON.stringify(dapat);
    const b = typeof harus === 'number' ? String(Math.round(harus * 100) / 100) : JSON.stringify(harus);
    hasil.push({ nama, harus: b, dapat: a, cocok: a === b });
  };
  const k = s.kontrol;

  // Plan Harian
  const r = s.rencana;
  cek('Plan: jumlah hari', r.length, 365);
  cek('Plan: hari berurutan sepanjang 2027',
    r.every((h, i) => h.tanggal === new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)), true);
  cek('Plan: total km', jumlah(r.map((h) => h.km ?? 0)), 1428.9);
  cek('Plan: sesi lari/jalan', r.filter((h) => h.lari).length, 156);
  cek('Plan: sesi gym', r.filter((h) => h.gym).length, 198);
  cek('Plan: baris berisi Info', r.filter((h) => h.info).length, 76);
  const jenis = hitung(r, (h) => h.jenis);
  for (const [nama, n] of Object.entries({
    Gym: 102, Easy: 73, Istirahat: 58, Rumah: 49, 'Long run': 40, Kualitas: 29, Tes: 5, Jalan: 5, Race: 4,
  })) cek(`Plan: jenis ${nama}`, jenis[nama] ?? 0, n);
  cek('Plan: banyak jenis', Object.keys(jenis).length, 9);

  // Log Gym
  const g = s.logGym;
  cek('Log Gym: jumlah baris', g.length, 1140);
  cek('Log Gym: tanggal unik', new Set(g.map((b) => b.tanggal)).size, 198);
  cek('Log Gym: gerakan unik', new Set(g.map((b) => b.gerakan)).size, 45);
  cek('Log Gym: baris badan', g.filter((b) => b.badan).length, 275);
  const sesi = hitung(g, (b) => b.sesi);
  for (const [nama, n] of Object.entries({ Rumah: 311, Dorong: 291, Kaki: 270, Tarik: 268 }))
    cek(`Log Gym: sesi ${nama}`, sesi[nama] ?? 0, n);

  // Plan dan Log harus menyebut gerakan yang sama, urutannya juga
  const perTanggal = new Map<string, string[]>();
  for (const b of g) {
    const baris = perTanggal.get(b.tanggal) ?? [];
    baris.push(`${b.gerakan} ${b.target}`);
    perTanggal.set(b.tanggal, baris);
  }
  let beda = 0;
  for (const h of r) {
    const plan = h.gerakan ? h.gerakan.split('\n') : [];
    const log = perTanggal.get(h.tanggal) ?? [];
    if (plan.length !== log.length) beda += Math.max(plan.length, log.length);
    else plan.forEach((t, i) => { if (t !== log[i] && !t.startsWith(`${log[i]} (`)) beda++; });
  }
  cek('Plan dan Log Gym: gerakan yang tidak cocok', beda, 0);

  // Program Gym
  const p = s.program;
  cek('Program: pembagian minggu', p.pembagian.length, 7);
  cek('Program: aturan', p.aturan.length, 7);
  cek('Program: gerakan per tahap', p.tahap.map((t) => t.tabel.length), [25, 27, 25, 20, 16, 0]);
  cek('Program: Rabu versi gym', p.rabuGym.tabel.length, 7);
  cek('Program: alat rumah', p.alatRumah.butir.length, 2);

  // Kamus
  const kamus = new Set(s.kamus.map((x) => x.gerakan));
  cek('Kamus: jumlah gerakan', s.kamus.length, 46);
  cek('Kamus: gerakan Log yang tidak ada di Kamus', [...new Set(g.map((b) => b.gerakan))].filter((x) => !kamus.has(x)), []);
  const dipakai = new Set(g.map((b) => b.gerakan));
  cek('Kamus: gerakan yang tidak dipakai Log', [...kamus].filter((x) => !dipakai.has(x)), ['Shoulder press mesin']);

  // Makan
  const m = s.makan;
  cek('Makan: baris menu', m.menu.length, 14);
  cek('Makan: jumlah menu (kkal, protein, karbo, lemak)',
    [jumlah(m.menu.map((x) => x.kkal)), jumlah(m.menu.map((x) => x.protein)), jumlah(m.menu.map((x) => x.karbo)), jumlah(m.menu.map((x) => x.lemak))],
    [2745, 127, 383, 78]);
  cek('Makan: penambah kalori', m.penambah.length, 7);
  cek('Makan: aturan main', m.aturan.length, 7);
  cek('Makan: fase', m.fase.length, 7);

  // Mingguan
  const w = s.mingguan;
  cek('Mingguan: jumlah minggu', w.length, 53);
  cek('Mingguan: target berat awal', w[0]?.targetBerat, k.beratAwal);
  cek('Mingguan: target berat akhir', w.at(-1)?.targetBerat, k.beratAkhir);
  cek('Mingguan: jumlah target berat', jumlah(w.map((x) => x.targetBerat)), k.jumlahTargetBerat);

  // Pace HR dan Race
  cek('Pace: tes, zona, tes aerobik', [s.pace.tes.length, s.pace.zona.length, s.pace.aerobik.length], [7, 6, 6]);
  cek('Race: target, checkpoint, event, segmen, checklist',
    [s.race.target.length, s.race.checkpoint.length, s.race.event.length, s.race.split.length, s.race.checklist.length],
    [3, 9, 5, 6, 9]);

  // Panduan, analisis, fokus bulan
  cek('Panduan: bagian', s.panduan.bagian.length, 12);
  cek('Panduan: butir', jumlah(s.panduan.bagian.map((b) => b.butir.length)), 62);
  cek('Analisis: temuan, ukuran, rekor', [s.analisis.temuan.length, s.analisis.ukuran.length, s.analisis.rekor.length], [7, 7, 4]);
  cek('Dashboard: fokus per bulan', s.fokusBulan.filter(Boolean).length, 12);

  // Strava
  const a = s.strava;
  cek('Strava: aktivitas', a.length, k.strava);
  cek('Strava: lari', a.filter((x) => x.jenis === 'Lari').length, k.stravaLari);
  cek('Strava: dihitung', a.filter((x) => x.dihitung).length, k.stravaYa);
  cek('Strava: tidak dihitung', a.filter((x) => !x.dihitung).length, k.stravaTidak);
  cek('Strava: total km', jumlah(a.map((x) => x.km ?? 0)), k.stravaKm);
  cek('Strava: punya HR', a.filter((x) => x.hr !== null).length, k.stravaHR);
  const bersih = (tahun: string) => a.filter((x) => x.jenis === 'Lari' && x.dihitung && x.waktu.startsWith(tahun));
  cek('Strava bersih 2025: lari', bersih('2025').length, k.lari2025);
  cek('Strava bersih 2025: km', jumlah(bersih('2025').map((x) => x.km ?? 0)), k.km2025);
  cek('Strava bersih 2026: lari', bersih('2026').length, k.lari2026);
  cek('Strava bersih 2026: km', jumlah(bersih('2026').map((x) => x.km ?? 0)), k.km2026);
  return hasil;
}
