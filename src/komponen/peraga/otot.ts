// Daftar otot dan tulang yang dipakai bersama oleh pembuat tubuh (skrip/tubuh.ts) dan peraganya. Urutannya tersimpan di tubuh.bin.
export const OTOT = [
  'dasar', 'rambut', 'dada', 'dada atas', 'bahu depan', 'bahu samping', 'bahu belakang', 'biceps', 'triceps', 'lengan bawah', 'pundak', 'punggung tengah',
  'punggung lebar', 'punggung bawah', 'perut', 'perut samping', 'bokong', 'pinggul', 'paha depan', 'hamstring', 'paha dalam', 'betis', 'tulang kering', 'leher',
] as const;
export type Otot = (typeof OTOT)[number];

/** Tulang tengah dulu, lalu sisi kiri badan (x positif). Sisi kanan memakai urutan yang sama sesudahnya. */
export const TENGAH = ['panggul', 'pinggang', 'dada', 'leher', 'kepala'] as const;
export const SISI = ['belikat', 'bahu', 'lenganAtas', 'siku', 'lenganBawah', 'pergelangan', 'tangan', 'pinggul', 'paha', 'lutut', 'betis', 'kaki', 'jari'] as const;
export const JUMLAH_TULANG = TENGAH.length + 2 * SISI.length;

export type Titik = [x: number, y: number, z: number];
/** Letak sendi saat tubuh dibentuk, dalam meter: berdiri, lengan 45° ke samping. Menghadap z positif. */
export const SENDI = {
  panggul: [0, 0.945, 0], pinggang: [0, 1.06, -0.02], dada: [0, 1.2, -0.02], leher: [0, 1.49, -0.03], kepala: [0, 1.585, -0.005],
  belikat: [0.03, 1.44, 0], bahu: [0.19, 1.455, -0.015], siku: [0.3915, 1.2535, -0.02], pergelangan: [0.572, 1.073, -0.012], genggam: [0.6135, 1.0035, -0.01],
  pinggul: [0.092, 0.945, 0], lutut: [0.125, 0.515, 0.005], tumit: [0.15, 0.085, -0.025], bola: [0.16, 0.02, 0.1],
} satisfies Record<string, Titik>;
