// Pose awal dan akhir tiap gerakan, dan alatnya. Satuannya meter dan derajat; x positif sisi kiri badan, z ke depan.
// Posenya mengikuti "Cara melakukan" di Kamus. Yang tidak ditulis dihitung oleh rangka.ts.
import type { Alat } from './alat.ts';
import type { Titik } from './otot.ts';
import type { Kaki, Pose, Tangan } from './rangka.ts';

export interface Peragaan {
  pose: [Pose, Pose, ...Pose[]]; alat?: Alat[];
  /** Arah kamera: 0 dari depan, 90 dari sisi kiri badan. Lalu tingginya. */
  arah: number; tinggi?: number;
  /** Detik untuk tiap perpindahan pose, dan berhenti di ujungnya. */
  tempo?: number[]; tahan?: number[];
  busur?: number;
}

const ubah = (p: Pose, x: Partial<Pose>): Pose => ({ ...p, ...x });
const pijak = (x: number, z = -0.02, l: Partial<Kaki> = {}): Kaki => ({ di: [x, 0, z], ...l });
const gantung = (di: Titik, l: Partial<Kaki> = {}): Kaki => ({ di, gantung: true, ikut: true, ...l });
const tangan = (di: Titik, siku?: Titik, jempol?: Titik): Tangan => ({ di, ...(siku && { siku }), ...(jempol && { jempol }) });
const DALAM: Titik = [-1, 0, 0]; const LUAR: Titik = [1, 0, 0.15]; const ATAS: Titik = [0, 1, 0];
const SIKU_DIAM: Titik = [0.215, 1.172, -0.01];
const curl = (x: number, jempol?: Titik): [Pose, Pose] => [ubah(TEGAK, { tangan: { ...tangan([x + 0.03, 0.845, 0.065], [0.1, -0.3, -1], jempol), poros: SIKU_DIAM } }), ubah(TEGAK, { tangan: tangan([x, 1.43, 0.195], [0.1, -1, -0.1], jempol) })];
const PINGGANG: Tangan = { di: [0.215, 1.0, 0.05], siku: [1, 0, -0.5], jempol: [0, 0.4, -1], dada: true };
const DUDUK = pijak(0.17, 0.42, { lutut: [0.15, 1, 1] });

// Perabot yang dipakai beberapa gerakan
const kaki4 = (x: number, y: number, z1: number, z2: number): Alat[] => [z1, z2].flatMap((z) => [-x, x].map((s): Alat => ({ batang: 0.018, dari: [s, 0, z], ke: [s, y, z] })));
const MATRAS = (z = 0, p = 1.9): Alat => ({ kotak: [0.66, 0.02, p], di: [0, -0.011, z], lengkung: 0.01 });
const BANGKU: Alat[] = [{ kotak: [0.28, 0.08, 1.14], di: [0, 0.38, -0.2] }, ...kaki4(0.1, 0.34, -0.65, 0.25)];
const KURSI_MESIN: Alat[] = [{ kotak: [0.36, 0.08, 0.38], di: [0, 0.385, 0.08] }, { kotak: [0.34, 0.66, 0.07], di: [0, 0.95, -0.165], miring: -6 }, { kotak: [0.08, 0.36, 0.08], di: [0, 0.18, 0.05], bahan: 'rangka' }, { kotak: [0.09, 1.5, 0.09], di: [0, 0.75, -0.28], bahan: 'rangka' }];
/** Tuas mesin dari poros di bawah kursi, supaya tidak menutupi wajah dan dada. */
const TUAS = (x: number, y: number, z: number): Alat[] => [{ batang: 0.024, dari: [-x, y, z], ke: [x, y, z] }, { batang: 0.02, dari: [x, y, z], ke: 'kiri' }, { batang: 0.02, dari: [-x, y, z], ke: 'kanan' }];
const MENARA = (z: number, y = 2.1): Alat => ({ kotak: [0.14, y, 0.1], di: [0, y / 2, z], bahan: 'rangka' });
const KURSI = (z: number): Alat[] => [{ kotak: [0.44, 0.04, 0.42], di: [0, 0.43, z] }, { kotak: [0.44, 0.34, 0.03], di: [0, 0.74, z - 0.2] }, ...kaki4(0.19, 0.42, z - 0.18, z + 0.18), ...[-0.19, 0.19].map((x): Alat => ({ batang: 0.016, dari: [x, 0.42, z - 0.2], ke: [x, 0.62, z - 0.2] }))];
const RANSEL_DADA: Alat[] = [{ kotak: [0.3, 0.4, 0.16], di: [0, 1.2, 0.215], lekat: 'dada', lengkung: 0.06 }, { kotak: [0.22, 0.16, 0.05], di: [0, 1.11, 0.3], lekat: 'dada', lengkung: 0.03, bahan: 'besi' }];
const RANSEL_TANGAN: Alat[] = [{ kotak: [0.3, 0.38, 0.17], di: [0, -0.22, 0], lekat: 'tengah', lengkung: 0.06 }, { kotak: [0.22, 0.15, 0.05], di: [0, -0.29, 0.09], lekat: 'tengah', lengkung: 0.03, bahan: 'besi' }];
const PELUK: Tangan = { di: [0.085, 1.22, 0.315], siku: [1, -0.5, 0.1], jempol: [-0.3, 1, 0], dada: true };
const PALANG: Alat[] = [{ batang: 0.017, dari: [-0.62, 2.22, 0.08], ke: [0.62, 2.22, 0.08], bahan: 'besi' }, { batang: 0.026, dari: [-0.62, 0, 0.08], ke: [-0.62, 2.25, 0.08] }, { batang: 0.026, dari: [0.62, 0, 0.08], ke: [0.62, 2.25, 0.08] }];


// Pose dasar
const TEGAK: Pose = { pinggul: [0, 0.94, -0.01], condong: 0, kaki: pijak(0.13), tangan: tangan([0.26, 0.85, 0.04]) };
const jongkok = (t: Tangan): [Pose, Pose] => [
  { pinggul: [0, 0.935, -0.01], condong: 2, kaki: pijak(0.17, -0.02, { keluar: 18, lutut: [0.35, 0, 1] }), tangan: t },
  { pinggul: [0, 0.475, -0.22], condong: 33, kepala: -18, kaki: pijak(0.17, -0.02, { keluar: 18, lutut: [0.5, 0, 1] }), tangan: t },
];
const rdl = (x: number): [Pose, Pose] => [
  { pinggul: [0, 0.935, -0.02], condong: 2, kaki: pijak(0.12), tangan: tangan([x, 0.84, 0.115], [0.35, 0, -1], DALAM) },
  { pinggul: [0, 0.885, -0.24], condong: 74, kepala: -14, kaki: pijak(0.12), tangan: tangan([x, 0.43, 0.13], [0.6, 0.2, -1], DALAM) },
];
const split = (t: Tangan, turunTangan: Tangan): [Pose, Pose] => {
  const belakang = gantung([0.1, 0.53, -0.7], { jinjit: 165, ikut: false, keluar: 0, lutut: [0, -1, 0.5] });
  return [{ pinggul: [0, 0.855, -0.05], condong: 6, kaki: pijak(0.1, 0.27, { keluar: 3 }), kakiKanan: belakang, tangan: t }, { pinggul: [0, 0.53, -0.1], condong: 16, kepala: -8, kaki: pijak(0.1, 0.27, { keluar: 3 }), kakiKanan: belakang, tangan: turunTangan }];
};
const jinjit = (kaki: (j: number) => Kaki, t: [Tangan, Tangan], kanan?: [Partial<Pose>, Partial<Pose>]): [Pose, Pose] => [
  { pinggul: [0, 0.998, 0.01], condong: 0, kaki: kaki(-18), tangan: t[0], ...kanan?.[0] }, { pinggul: [0, 1.103, 0.085], condong: 0, kaki: kaki(38), tangan: t[1], ...kanan?.[1] },
];
const TELENTANG: Pose = { pinggul: [0, 0.53, 0.25], condong: -90, kaki: pijak(0.25, 0.62, { keluar: 15, lutut: [0.3, 1, 0.6] }), tangan: tangan([0.34, 0.68, -0.13], [0.75, -0.7, 0.35], DALAM) };
const MIRING: Pose = { pinggul: [0, 0.5, 0.12], condong: -60, kaki: pijak(0.22, 0.6, { keluar: 15, lutut: [0.3, 1, 0.6] }), tangan: tangan([0.36, 0.92, -0.22], [0.8, -0.8, 0.2], DALAM) };
const DUDUK_TEGAK: Pose = { pinggul: [0, 0.53, 0], condong: -6, kaki: DUDUK, tangan: tangan([0.27, 0.94, 0.18], [0.9, -0.5, -0.4], DALAM) };
const TUMPU = (z: number, y = 0): Kaki => ({ di: [0.09, y, z], jinjit: 72, keluar: 0, lutut: [0, -1, 0.2] });
const papan = (pinggul: Titik, condong: number, t: Tangan, kaki: Kaki, kepala = -8): Pose => ({ pinggul, condong, kepala, kaki, tangan: t });
const BARING: Pose = { pinggul: [0, 0.115, 0], condong: -90, kaki: pijak(0.13, 0.4, { lutut: [0.1, 1, 0] }), tangan: tangan([0.3, 0.05, 0.03], [1, 0.3, 0], DALAM) };
const JEMBATAN: Partial<Pose> = { pinggul: [0, 0.345, -0.035], condong: -114, kepala: 24 };
const BERGANTUNG: Pose = { pinggul: [0, 1.07, 0.04], condong: 2, kaki: gantung([0.08, 0.23, 0.02], { jinjit: 30 }), tangan: tangan([0.3, 2.22, 0.08], [0.8, -0.3, 0.3], DALAM) };

export const PERAGAAN: Record<string, Peragaan> = {
  'Goblet squat': { pose: jongkok({ di: [0.062, 1.32, 0.2], siku: [0.3, -1, 0], jempol: [-0.15, 1, 0.1], dada: true }), arah: 42,
    alat: [{ batang: 0.06, dari: [0, 1.315, 0.215], ke: [0, 1.37, 0.215], lekat: 'dada', bahan: 'besi' }, { batang: 0.016, dari: [0, 1.15, 0.215], ke: [0, 1.33, 0.215], lekat: 'dada' }, { batang: 0.06, dari: [0, 1.13, 0.215], ke: [0, 1.185, 0.215], lekat: 'dada', bahan: 'besi' }] },
  'Leg press': { arah: 66, tinggi: 12, pose: [
    { pinggul: [0, 0.42, -0.3], condong: -45, kaki: gantung([0.15, 0.97, 0.25], { ikut: false, jinjit: -135, keluar: 0, lutut: [0.25, 0.7, -0.7] }), tangan: tangan([0.27, 0.42, -0.2], [0.5, 0, -1], [0, 0.7, 0.7]) },
    { pinggul: [0, 0.42, -0.3], condong: -45, kaki: gantung([0.15, 0.77, 0.05], { ikut: false, jinjit: -135, keluar: 0, lutut: [0.35, 0.7, -0.7] }), tangan: tangan([0.27, 0.42, -0.2], [0.5, 0, -1], [0, 0.7, 0.7]) }],
    alat: [{ kotak: [0.38, 0.78, 0.07], di: [0, 1.27, -0.16], lekat: 'panggul' }, { kotak: [0.38, 0.07, 0.3], di: [0, 0.8, 0.0], lekat: 'panggul' }, { kotak: [0.56, 0.035, 0.36], di: [0, -0.02, 0.05], lekat: 'kaki', bahan: 'rangka' }, { gagang: 'dua' },
      ...[-0.3, 0.3].flatMap((x): Alat[] => [{ batang: 0.022, dari: [x, 0.3, -0.25], ke: [x, 1.35, 0.8] }, { batang: 0.022, dari: [x, 0, 0.75], ke: [x, 1.35, 0.8] }, { batang: 0.022, dari: [x, 0.02, -0.75], ke: [x, 0.02, 0.75] }, { batang: 0.022, dari: [x, 0, -0.25], ke: [x, 0.3, -0.25] }])] },
  'Barbell back squat': { arah: 42, alat: [{ barbel: 'lurus', piring: 0.21 }],
    pose: jongkok({ di: [0.37, 1.475, -0.095], siku: [0.35, -1, -0.5], jempol: DALAM, dada: true }) },
  'Romanian deadlift dumbbell': { pose: rdl(0.17), arah: 68, alat: [{ dumbel: 'dua' }] },
  'Romanian deadlift barbel': { pose: rdl(0.25), arah: 58, alat: [{ barbel: 'lurus', piring: 0.21 }] },
  'Bulgarian split squat dumbbell': { arah: 62, pose: split(tangan([0.27, 0.77, 0]), tangan([0.27, 0.46, 0.05])), alat: [{ dumbel: 'dua' }, { kotak: [0.7, 0.08, 0.3], di: [0, 0.42, -0.78] }, ...kaki4(0.28, 0.4, -0.88, -0.68)] },
  'Step-up dumbbell': { arah: 62, busur: 0.3, tempo: [1.5, 1.5], pose: [
    { pinggul: [0, 0.9, 0.06], condong: 14, kaki: { di: [0.1, 0.38, 0.36] }, kakiKanan: pijak(0.1, -0.1, { jinjit: 12 }), tangan: tangan([0.27, 0.8, 0.14]) },
    { pinggul: [0, 1.315, 0.37], condong: 2, kaki: { di: [0.1, 0.38, 0.36] }, kakiKanan: { di: [0.1, 0.38, 0.36] }, tangan: tangan([0.26, 1.23, 0.42]) }], alat: [{ dumbel: 'dua' }, { kotak: [0.62, 0.38, 0.42], di: [0, 0.19, 0.43], bahan: 'rangka' }] },
  'Leg curl': { arah: 62, tinggi: 14, tempo: [1, 1.7], tahan: [0.2, 0.6], pose: [[-0.855, 0.6], [-0.3, 1.0]].map(([z = 0, y = 0], i): Pose => ({ pinggul: [0, 0.625, 0], condong: 90, kepala: -14, kaki: gantung([0.13, y, z], { jinjit: 0, lutut: [0, -1, 0], ...(!i && { poros: [0.12, 0.62, -0.425] }) }), tangan: tangan([0.25, 0.44, 0.74], [1, 0.2, -0.4], [0, 0, 1]) })) as [Pose, Pose],
    alat: [{ kotak: [0.36, 0.08, 1.3], di: [0, 0.475, 0.33] }, ...kaki4(0.12, 0.44, -0.2, 0.85), { gagang: 'dua' }, { batang: 0.048, dari: [-0.2, 0.15, -0.118], ke: [0.24, 0.15, -0.118], lekat: 'betis', bahan: 'bantalan' }, { batang: 0.02, dari: [0.27, 0.515, 0], ke: [0.27, 0.15, -0.118], lekat: 'betis' }, { batang: 0.022, dari: [0.27, 0, -0.43], ke: [0.27, 0.62, -0.43] }] },
  'Hip thrust': { arah: 66, tinggi: 12, tempo: [1, 1.3], tahan: [0.25, 0.8], pose: [
    { pinggul: [0, 0.27, -0.01], condong: -50, kepala: 20, kaki: pijak(0.17, 0.46, { lutut: [0.25, 1, 0.3] }), tangan: tangan([0.33, 0.385, 0.07], [1, -0.2, -0.3], DALAM) },
    { pinggul: [0, 0.53, 0.04], condong: -90, kepala: 30, kaki: pijak(0.17, 0.46, { lutut: [0.25, 1, 0.3] }), tangan: tangan([0.33, 0.675, 0.03], [1, -0.2, -0.3], DALAM) }], alat: [{ barbel: 'lurus', piring: 0.21 }, { kotak: [0.95, 0.09, 0.34], di: [0, 0.37, -0.54] }, ...kaki4(0.38, 0.34, -0.65, -0.43)] },
  'Calf raise berdiri': { arah: 120, tempo: [1.1, 1.6], tahan: [0.25, 0.7], alat: [{ dumbel: 'kanan', besar: 1.1 }, { kotak: [0.7, 0.1, 0.34], di: [0, 0.05, 0.235], bahan: 'rangka' }, { batang: 0.02, dari: [0.42, 0, 0.36], ke: [0.42, 1.6, 0.36] }],
    pose: jinjit((j) => ({ di: [0.11, 0.1, 0], jinjit: j, keluar: 4 }), [tangan([0.42, 1.25, 0.36], [0.6, -1, -0.3], ATAS), tangan([0.42, 1.25, 0.36], [0.6, -1, -0.3], ATAS)], [{ tanganKanan: tangan([0.27, 0.91, 0.05], undefined, [0, 0, 1]) }, { tanganKanan: tangan([0.27, 1.015, 0.12], undefined, [0, 0, 1]) }]) },
  'Calf raise mesin': { arah: 128, tempo: [1.1, 1.6], tahan: [0.2, 0.6], pose: jinjit((j) => ({ di: [0.11, 0.1, 0], jinjit: j, keluar: 4 }), [{ di: [0.25, 1.5, 0.2], siku: [0.5, -1, 0], jempol: DALAM, dada: true }, { di: [0.25, 1.5, 0.2], siku: [0.5, -1, 0], jempol: DALAM, dada: true }]),
    alat: [{ kotak: [0.7, 0.1, 0.34], di: [0, 0.05, 0.235], bahan: 'rangka' }, MENARA(0.62, 1.9), ...['belikat', 'belikat kanan'].map((l, i): Alat => ({ kotak: [0.12, 0.07, 0.24], di: [i ? -0.155 : 0.155, 1.56, 0], lekat: l, lengkung: 0.03 })), ...[-0.25, 0.25].map((x): Alat => ({ batang: 0.02, dari: [x * 0.62, 1.58, 0.1], ke: [x, 1.5, 0.27], lekat: 'dada' })), { batang: 0.02, dari: [-0.25, 1.5, 0.27], ke: [0.25, 1.5, 0.27], lekat: 'dada' }, { batang: 0.022, dari: [0, 1.5, 0.27], ke: [0, 1.48, 0.62], lekat: 'dada' }] },
  'Calf raise 1 kaki': { arah: 120, tempo: [1.1, 1.8], tahan: [0.25, 0.7], alat: [{ kotak: [0.8, 0.1, 0.3], di: [0, 0.05, 0.215], bahan: 'rangka' }, { kotak: [0.8, 0.28, 0.3], di: [0, 0.14, 0.515], bahan: 'rangka' }, { batang: 0.02, dari: [0.42, 0, 0.3], ke: [0.42, 1.3, 0.3] }, { batang: 0.022, dari: [0.42, 1.22, 0.05], ke: [0.42, 1.4, 0.7] }],
    pose: jinjit((j) => ({ di: [0.05, 0.1, 0], jinjit: j, keluar: 4 }), [tangan([0.42, 1.28, 0.28], [0.6, -1, -0.3], [0, 0.3, 1]), tangan([0.42, 1.28, 0.28], [0.6, -1, -0.3], [0, 0.3, 1])], [{ kakiKanan: gantung([0.1, 0.5, -0.36], { jinjit: 35 }), tanganKanan: PINGGANG }, { kakiKanan: gantung([0.1, 0.605, -0.285], { jinjit: 35 }), tanganKanan: PINGGANG }]) },
  'Dumbbell bench press': { arah: 62, tinggi: 20, pose: [TELENTANG, ubah(TELENTANG, { tangan: tangan([0.2, 1.1, -0.24], [0.75, -0.7, 0.35], DALAM) })], alat: [...BANGKU, { dumbel: 'dua' }] },
  'Barbell bench press': { arah: 62, tinggi: 20, pose: [ubah(TELENTANG, { tangan: tangan([0.34, 1.07, -0.22], [0.75, -0.7, 0.35], DALAM) }), ubah(TELENTANG, { tangan: tangan([0.35, 0.685, -0.12], [0.75, -0.7, 0.35], DALAM) })],
    alat: [...BANGKU, { barbel: 'lurus', piring: 0.21 }, ...[-0.5, 0.5].map((x): Alat => ({ batang: 0.024, dari: [x, 0, -0.42], ke: [x, 1.02, -0.42] }))] },
  'Chest press mesin': { arah: 52, pose: [DUDUK_TEGAK, ubah(DUDUK_TEGAK, { tangan: tangan([0.2, 0.98, 0.5], [0.9, -0.5, -0.4], DALAM) })],
    alat: [...KURSI_MESIN, { gagang: 'dua' }, ...TUAS(0.42, 0.28, 0.06)] },
  'Incline dumbbell press': { arah: 62, tinggi: 14, pose: [MIRING, ubah(MIRING, { tangan: tangan([0.2, 1.33, -0.28], [0.8, -0.8, 0.2], DALAM) })],
    alat: [{ dumbel: 'dua' }, { kotak: [0.28, 0.82, 0.07], di: [0, 1.32, -0.155], lekat: 'panggul' }, { kotak: [0.28, 0.07, 0.32], di: [0, 0.35, 0.2] }, { batang: 0.024, dari: [0, 0, 0.25], ke: [0, 0.34, 0.25] }, { batang: 0.024, dari: [0, 0, -0.45], ke: [0, 0.62, -0.36] }, { batang: 0.024, dari: [0, 0.03, -0.45], ke: [0, 0.03, 0.25] }, { batang: 0.024, dari: [-0.2, 0.02, -0.45], ke: [0.2, 0.02, -0.45] }] },
  'Pec deck': { arah: 22, tinggi: 12, tempo: [1.1, 1.4], tahan: [0.25, 0.7], pose: [ubah(DUDUK_TEGAK, { tangan: { ...tangan([0.66, 1.0, 0.2], [0.2, -0.5, -1], ATAS), poros: [0.19, 1.02, -0.04] } }), ubah(DUDUK_TEGAK, { tangan: tangan([0.05, 1.0, 0.54], [1, -0.4, 0.1], ATAS) })],
    alat: [...KURSI_MESIN, { gagang: 'dua', panjang: 0.2 }, ...TUAS(0.36, 0.28, 0.06)] },
  'Shoulder press duduk': { arah: 38, pose: [ubah(DUDUK_TEGAK, { tangan: tangan([0.36, 1.15, 0.0], [0.7, -1, 0.25], DALAM) }), ubah(DUDUK_TEGAK, { tangan: tangan([0.17, 1.63, -0.05], [0.9, -0.2, 0.25], DALAM) })], alat: [{ dumbel: 'dua' }, ...KURSI_MESIN.slice(0, 3)] },
  'Shoulder press mesin': { arah: 38, pose: [ubah(DUDUK_TEGAK, { tangan: tangan([0.32, 1.14, 0.06], [0.6, -1, 0.1], [0, 0.1, 1]) }), ubah(DUDUK_TEGAK, { tangan: tangan([0.24, 1.6, 0.0], [0.9, -0.2, 0.1], [0, 0.1, 1]) })],
    alat: [...KURSI_MESIN, { gagang: 'dua' }, { batang: 0.02, dari: [0.42, 1.2, -0.32], ke: 'kiri' }, { batang: 0.02, dari: [-0.42, 1.2, -0.32], ke: 'kanan' }, { batang: 0.024, dari: [-0.42, 1.2, -0.32], ke: [0.42, 1.2, -0.32] }] },
  'Lateral raise': { arah: 18, tempo: [1.1, 1.5], alat: [{ dumbel: 'dua', besar: 0.85 }], pose: [ubah(TEGAK, { condong: 4, tangan: { ...tangan([0.27, 0.855, 0.07], [0.3, 0, -1], [0, 0, 1]), poros: [0.19, 1.45, 0] } }), ubah(TEGAK, { condong: 4, tangan: tangan([0.745, 1.44, 0.13], [0.2, 0.1, -1], [0, -0.1, 1]) })] },
  'Triceps pushdown': { arah: 62, alat: [{ tali: [0, 2, 0.6] }, MENARA(0.72)], pose: [{ pinggul: [0, 0.93, -0.06], condong: 11, kaki: pijak(0.12), tangan: { ...tangan([0.07, 1.27, 0.33], [0.2, -1, -0.4]), poros: [0.2, 1.15, 0.04] } }, { pinggul: [0, 0.93, -0.06], condong: 11, kaki: pijak(0.12), tangan: tangan([0.14, 0.88, 0.2], [0.2, -0.1, -1]) }] },
  'Triceps overhead extension': { arah: 72, alat: [{ tali: [0, 1.55, -0.85] }, MENARA(-0.95, 1.8)], pose: [[0.05, 1.6, -0.2], [0.09, 1.98, 0.24]].map((t, i): Pose => ({ pinggul: [0, 0.895, 0], condong: 13, kepala: 4, kaki: pijak(0.11, 0.24, { keluar: 3 }), kakiKanan: pijak(0.11, -0.3, { jinjit: 25 }), tangan: { ...tangan(t as Titik, [0.25, 0.7, 0.9]), ...(!i && { poros: [0.16, 1.72, 0.13] }) } })) as [Pose, Pose] },
  'Lat pulldown': { arah: 150, tinggi: 10, pose: [ubah(DUDUK_TEGAK, { condong: -4, tangan: tangan([0.43, 1.59, 0.1], [0.9, -0.6, 0.2], DALAM) }), ubah(DUDUK_TEGAK, { condong: -15, kepala: -4, tangan: tangan([0.4, 1.15, 0.13], [0.55, -1, -0.15], DALAM) })],
    alat: [{ barbel: 'gagang', lebar: 1.1, piring: 0 }, { batang: 0.005, dari: 'tengah', ke: [0, 2.15, 0.2] }, { kotak: [0.1, 0.08, 0.66], di: [0, 2.18, 0.47], bahan: 'rangka' }, MENARA(0.75, 2.2), { kotak: [0.4, 0.08, 0.38], di: [0, 0.385, 0.05] }, { kotak: [0.08, 0.36, 0.08], di: [0, 0.18, 0.05], bahan: 'rangka' }, { batang: 0.055, dari: [-0.26, 0.675, 0.3], ke: [0.26, 0.675, 0.3], bahan: 'bantalan' }, { batang: 0.02, dari: [0, 0.675, 0.3], ke: [0, 0.675, 0.72] }] },
  'Pull-up dibantu': { arah: 148, tinggi: 4, pose: [
    { pinggul: [0, 1.07, 0.04], condong: 2, kaki: gantung([0.1, 0.645, -0.36], { jinjit: 60, lutut: [0, -0.6, 1] }), tangan: tangan([0.32, 2.22, 0.08], [0.9, -0.5, 0.2], DALAM) },
    { pinggul: [0, 1.56, -0.09], condong: -6, kepala: -6, kaki: gantung([0.1, 1.135, -0.49], { jinjit: 60, lutut: [0, -0.6, 1] }), tangan: tangan([0.32, 2.22, 0.08], [0.6, -1, -0.1], DALAM) }],
    alat: [...PALANG, { kotak: [0.42, 0.34, 0.05], di: [0, 0.34, 0.07], lekat: 'betis' }, { batang: 0.022, dari: [0.2, 0.34, 0.09], ke: [0.48, 0.34, 0.09], lekat: 'betis' }] },
  'Seated cable row': { arah: 118, tinggi: 10, tempo: [1, 1.5], tahan: [0.2, 0.7], pose: [
    { pinggul: [0, 0.36, 0], condong: 13, kepala: -8, kaki: gantung([0.13, 0.34, 0.77], { ikut: false, jinjit: -82, keluar: 0, lutut: [0.2, 1, 0] }), tangan: tangan([0.05, 0.74, 0.69], [0.5, -0.5, -1]) },
    { pinggul: [0, 0.36, 0], condong: -5, kaki: gantung([0.13, 0.34, 0.77], { ikut: false, jinjit: -82, keluar: 0, lutut: [0.2, 1, 0] }), tangan: tangan([0.06, 0.62, 0.23], [0.35, -0.3, -1]) }],
    alat: [{ tali: [0, 0.6, 1.14] }, MENARA(1.24, 1.5), { kotak: [0.38, 0.07, 0.52], di: [0, 0.22, 0.06] }, { kotak: [0.08, 0.2, 0.08], di: [0, 0.1, 0.06], bahan: 'rangka' }, { kotak: [0.52, 0.32, 0.04], di: [0, 0.36, 0.895], miring: -8, bahan: 'rangka' }, { kotak: [0.08, 0.05, 1.2], di: [0, 0.04, 0.6], bahan: 'rangka' }] },
  'Row dumbbell 1 tangan': { arah: -66, tinggi: 14, alat: [{ dumbel: 'kanan', besar: 1.15 }, { kotak: [0.28, 0.08, 1.3], di: [0.13, 0.41, -0.1] }, ...[-0.6, 0.4].flatMap((z) => [0.03, 0.23].map((x): Alat => ({ batang: 0.018, dari: [x, 0, z], ke: [x, 0.38, z] })))],
    pose: [[[0.2, 0.44, 0.24], [0.2, 0.3, -1]], [[0.25, 0.86, -0.04], [0.25, 0.9, -0.7]]].map(([t, s]): Pose => ({ pinggul: [0, 0.93, -0.3], condong: 78, kepala: -16, kaki: gantung([0.13, 0.5, -0.72], { jinjit: 55, lutut: [0, -1, 0.7] }), kakiKanan: gantung([0.2, 0.085, -0.24], { jinjit: 0, ikut: false, lutut: [0.1, 0, 1] }), tangan: tangan([0.18, 0.5, 0.3], [0.5, 0, -1], DALAM), tanganKanan: tangan(t as Titik, s as Titik) })) as [Pose, Pose] },
  'Chest-supported row': { arah: 128, tinggi: 16, alat: [{ dumbel: 'dua' }, { kotak: [0.28, 0.66, 0.07], di: [0, 1.2, 0.17], lekat: 'panggul' }, { batang: 0.026, dari: [0, 0, 0.1], ke: [0, 0.72, 0.02] }, { batang: 0.026, dari: [0, 0.03, -0.5], ke: [0, 0.03, 0.2] }, { batang: 0.026, dari: [0, 0.03, -0.42], ke: [0, 0.5, -0.16] }, { batang: 0.024, dari: [-0.22, 0.02, 0.2], ke: [0.22, 0.02, 0.2] }],
    pose: [[[0.21, 0.44, 0.14], [0.4, 0.2, -1]], [[0.29, 0.83, -0.05], [0.6, 0.9, -0.6]]].map(([t, s]): Pose => ({ pinggul: [0, 0.69, -0.3], condong: 50, kepala: -12, kaki: { di: [0.17, 0, -1.0], jinjit: 45, keluar: 4 }, tangan: tangan(t as Titik, s as Titik) })) as [Pose, Pose] },
  'Face pull': { arah: 142, tempo: [1, 1.4], tahan: [0.2, 0.6], alat: [{ tali: [0, 1.6, 1.05] }, MENARA(1.17)], pose: [
    { pinggul: [0, 0.92, -0.04], condong: -2, kaki: pijak(0.12, 0.14), kakiKanan: pijak(0.12, -0.2), tangan: tangan([0.05, 1.5, 0.56], [1, -0.2, -0.1], ATAS) },
    { pinggul: [0, 0.92, -0.04], condong: -5, kaki: pijak(0.12, 0.14), kakiKanan: pijak(0.12, -0.2), tangan: tangan([0.24, 1.6, 0.17], [1, 0.05, -0.55], [-0.2, 1, -0.5]) }] },
  'Bicep curl': { arah: 35, tempo: [1.1, 1.8], alat: [{ dumbel: 'dua' }], pose: curl(0.235, LUAR) },
  'EZ bar curl': { arah: 35, tempo: [1.1, 1.8], alat: [{ barbel: 'ez', lebar: 1.05, piring: 0.11 }], pose: curl(0.175, [1, 0.35, 0]) },
  'Hammer curl': { arah: 42, tempo: [1.1, 1.7], alat: [{ dumbel: 'dua' }], pose: curl(0.225) },
  Plank: { arah: 72, tinggi: 10, tempo: [1.1, 1.4], tahan: [0.5, 3], alat: [MATRAS(-0.1, 2)], pose: [
    papan([0, 0.13, 0.02], 68, tangan([0.13, 0.05, 0.83], [0.25, -1, -0.4], ATAS), TUMPU(-1.0), -30), papan([0, 0.285, 0.0], 84, tangan([0.13, 0.05, 0.83], [0.25, -1, -0.4], ATAS), TUMPU(-1.0), -4)] },
  'Side plank': { arah: 62, tinggi: 10, tempo: [1.1, 1.4], tahan: [0.5, 3], alat: [MATRAS(-0.1, 2)], pose: [[0.165, 50, 0.045], [0.37, 75, 0]].map(([y = 0, c = 0, z = 0]): Pose => ({ pinggul: [0, y, z], condong: c, gulir: 90,
    kaki: gantung([0, 0.145, -0.8], { lutut: [1, 0, 0], jinjit: 0 }), kakiKanan: gantung([-0.02, 0.05, -0.8], { lutut: [-1, 0, 0], jinjit: 0 }),
    tangan: tangan([0.07, y + 0.2, z + 0.02], [-0.5, 1, 0.5], [0, 0, -1]), tanganKanan: tangan([-0.3, 0.045, 0.47], [0.9, -1, 0], ATAS) })) as [Pose, Pose] },
  'Dead bug': { arah: 70, tinggi: 16, tempo: [1.3, 1.1, 1.3, 1.1], tahan: [0.2, 0.4, 0.2, 0.4], alat: [MATRAS(-0.05, 2)], pose: (() => {
    const t: Tangan = { ...tangan([0.19, 0.73, -0.5], [1, 0, 0.4], DALAM), poros: [0.19, 0.13, -0.51] }; const jauh: Tangan = tangan([0.2, 0.24, -1.1], [1, 0.6, 0.4], DALAM); const k = gantung([0.1, 0.55, 0.43], { lutut: [0, 1, -0.2] }); const lurus = gantung([0.1, 0.17, 0.84], { lutut: [0, 1, 0], jinjit: 15 });
    const a: Pose = { pinggul: [0, 0.115, 0], condong: -90, kaki: k, kakiKanan: k, tangan: t, tanganKanan: t }; return [a, ubah(a, { tangan: jauh, kakiKanan: lurus }), a, ubah(a, { tanganKanan: jauh, kaki: lurus })] as [Pose, Pose, ...Pose[]]; })() },
  'Hanging knee raise': { arah: 48, tinggi: 2, tempo: [1.1, 1.4], alat: PALANG, pose: [BERGANTUNG, ubah(BERGANTUNG, { pinggul: [0, 1.09, 0.09], condong: -16, bungkuk: 10, kaki: gantung([0.08, 0.98, 0.47], { jinjit: 20, lutut: [0, 1, 0.3] }) })] },
  'Push-up': { arah: 66, tinggi: 14, alat: [MATRAS(-0.1, 2.1)], pose: [papan([0, 0.42, 0], 70, tangan([0.27, 0.045, 0.5], [0.7, 0.2, -0.8], DALAM), TUMPU(-0.99), -2), papan([0, 0.19, 0.02], 86.5, tangan([0.27, 0.045, 0.5], [0.7, 0.3, -0.8], DALAM), TUMPU(-0.99), -14)] },
  'Push-up kaki di kursi': { arah: 66, tinggi: 14, alat: [MATRAS(0.15, 1.5), ...KURSI(-1.02)], pose: [papan([0, 0.59, -0.02], 88, tangan([0.27, 0.045, 0.52], [0.7, 0.2, -0.8], DALAM), TUMPU(-1.02, 0.45), -10), papan([0, 0.41, 0.0], 105, tangan([0.27, 0.045, 0.52], [0.7, 0.3, -0.8], DALAM), TUMPU(-1.02, 0.45), -24)] },
  'Pike push-up': { arah: 74, tinggi: 10, alat: [MATRAS(0.05, 1.9)], pose: [
    { pinggul: [0, 0.92, -0.08], condong: 137, kepala: 8, kaki: { di: [0.11, 0, -0.66], jinjit: 42, keluar: 0 }, tangan: tangan([0.26, 0.045, 0.6], [0.8, 0.3, -0.6], DALAM) },
    { pinggul: [0, 0.8, 0.02], condong: 149, kepala: -8, kaki: { di: [0.11, 0, -0.66], jinjit: 48, keluar: 0 }, tangan: tangan([0.26, 0.045, 0.6], [0.9, 0.5, -0.6], DALAM) }] },
  'Row ransel': { arah: 118, tempo: [1, 1.5], tahan: [0.2, 0.7], alat: RANSEL_TANGAN, pose: [[[0.1, 0.66, 0.25], [0.5, 0.2, -1]], [[0.12, 0.96, 0.17], [0.6, 0.7, -0.8]]].map(([t, s]): Pose => ({ pinggul: [0, 0.87, -0.22], condong: 47, kepala: -12, kaki: pijak(0.13), tangan: tangan(t as Titik, s as Titik, DALAM) })) as [Pose, Pose] },
  'Squat ransel': { arah: 42, tempo: [1.9, 1], pose: jongkok(PELUK), alat: RANSEL_DADA },
  'Bulgarian split squat ransel': { arah: 62, pose: split(PELUK, PELUK), alat: [...RANSEL_DADA, ...KURSI(-0.8)] },
  'Split squat tanpa beban': { arah: 62, alat: [MATRAS(-0.1, 1.7)], pose: [[0.8, 48], [0.485, 62]].map(([y = 0, j = 0]): Pose => ({ pinggul: [0, y, -0.06], condong: 4, kaki: pijak(0.1, 0.36, { keluar: 3 }), kakiKanan: pijak(0.1, -0.54, { jinjit: j, keluar: 0, lutut: [0, -1, 0.7] }), tangan: PINGGANG })) as [Pose, Pose] },
  'Glute bridge': { arah: 70, tinggi: 14, tempo: [1, 1.2], tahan: [0.3, 1.6], alat: [MATRAS(-0.15, 1.9)], pose: [BARING, ubah(BARING, JEMBATAN)] },
  'Glute bridge 1 kaki': { arah: 70, tinggi: 14, tempo: [1, 1.2], tahan: [0.3, 0.9], alat: [MATRAS(-0.15, 1.9)], pose: [ubah(BARING, { kakiKanan: gantung([0.1, 0.42, 0.79], { lutut: [0, 1, 0] }) }), ubah(BARING, { ...JEMBATAN, kakiKanan: gantung([0.1, 0.68, 0.74], { lutut: [0, 1, 0] }) })] },
  'Romanian deadlift 1 kaki': { arah: 64, alat: RANSEL_TANGAN, tempo: [1.5, 1.2], pose: [
    { pinggul: [0, 0.935, -0.02], condong: 3, kaki: pijak(0.05, -0.02, { keluar: 2 }), kakiKanan: gantung([0.11, 0.135, -0.11], { jinjit: 8 }), tangan: tangan([0.11, 0.83, 0.17], [0.5, 0, -1], DALAM) },
    { pinggul: [0, 0.91, -0.1], condong: 80, kepala: -14, kaki: pijak(0.05, -0.02, { keluar: 2 }), kakiKanan: gantung([0.1, 0.97, -0.94], { jinjit: 8, lutut: [0, -1, 0.3] }), tangan: tangan([0.11, 0.45, 0.35], [0.7, 0.1, -1], DALAM) }] },
  'Pogo jump': { arah: 48, tempo: [0.24, 0.24], tahan: [0.05, 0.02], pose: [
    { pinggul: [0, 0.915, -0.02], condong: 4, kaki: pijak(0.1, -0.02, { jinjit: 6 }), tangan: tangan([0.27, 1.12, 0.22], [0.3, -0.2, -1]) }, { pinggul: [0, 1.15, -0.02], condong: 2, kaki: { di: [0.1, 0.15, -0.06], jinjit: 42 }, tangan: tangan([0.27, 1.4, 0.22], [0.3, -0.2, -1]) }] },
};
