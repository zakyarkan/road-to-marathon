// Dari pose yang ringkas ke letak semua tulang. Yang ditulis hanya pinggul, punggung, serta letak tangan dan kaki; siku dan lutut dihitung.
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { SENDI, SISI, TENGAH, type Titik } from './otot.ts';

export interface Tangan {
  /** Titik genggaman. Ditulis untuk tangan kiri (x positif); tangan kanan dicerminkan. */
  di: Titik;
  /** Arah siku menonjol. */
  siku?: Titik;
  /** Arah jempol, sejajar gagang yang digenggam. Kosong berarti telapak menghadap badan. */
  jempol?: Titik;
  /** Letak dan arahnya menempel di dada, ditulis seperti saat berdiri tegak. */
  dada?: boolean;
  /** Sendi yang diam selama bergerak. Tangannya lalu melengkung mengitarinya, bukan lurus. Ditulis di pose awal. */
  poros?: Titik;
}
export interface Kaki {
  /** Letak tumit di lantai atau pijakan. Kalau `gantung`, letak pergelangannya. */
  di: Titik;
  lutut?: Titik;
  /** Derajat: telapak menghadap keluar, dan jari menunjuk ke bawah (jinjit). */
  keluar?: number;
  jinjit?: number;
  gantung?: boolean;
  /** `jinjit` dihitung dari tulang kering, bukan dari lantai. */
  ikut?: boolean;
  poros?: Titik;
}
export interface Pose {
  pinggul: Titik;
  /** Derajat. Condong: badan ke depan, 90 tengkurap, −90 telentang. Gulir: berputar di sumbu badan. */
  condong: number; gulir?: number;
  /** Dada terhadap pinggul, lalu kepala terhadap dada. Positif menunduk. */
  bungkuk?: number; kepala?: number;
  kaki: Kaki; kakiKanan?: Kaki; tangan: Tangan; tanganKanan?: Tangan;
}

const v = (t: Titik) => new Vector3(...t);
const R = Object.fromEntries(Object.entries(SENDI).map(([k, t]) => [k, v(t)])) as Record<keyof typeof SENDI, Vector3>;
const cermin = (t: Titik, s: number): Titik => [t[0] * s, t[1], t[2]];
const X = new Vector3(1, 0, 0); const Y = new Vector3(0, 1, 0); const Z = new Vector3(0, 0, 1);
const putar = (sumbu: Vector3, derajat: number) => new Quaternion().setFromAxisAngle(sumbu, MathUtils.degToRad(derajat));

/** Putaran yang membawa (sumbu, depan) saat dibentuk ke (sumbu, depan) sekarang. */
function bingkai(sumbu: Vector3, depan: Vector3) {
  const y = sumbu.clone().normalize(); const z = depan.clone().addScaledVector(y, -depan.dot(y)).normalize();
  return new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z);
}
const beda = (kini: Matrix4, asal: Matrix4) => new Quaternion().setFromRotationMatrix(kini.clone().multiply(asal.clone().transpose()));

/** Sendi tengah dari dua ruas. Kalau sasarannya terlalu jauh, anggota badannya lurus ke arah itu. */
function tekuk(a: Vector3, sasaran: Vector3, l1: number, l2: number, arah: Vector3) {
  const ke = sasaran.clone().sub(a); const d = MathUtils.clamp(ke.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); ke.normalize();
  const p = arah.clone().addScaledVector(ke, -arah.dot(ke)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(ke, -ke.z); p.normalize();
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  return { sendi: a.clone().addScaledVector(ke, l1 * c).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - c * c))), ujung: a.clone().addScaledVector(ke, d), p };
}

export interface Genggam { di: Vector3; jempol: Vector3; sumbu: Vector3 }
export interface Rangka { tulang: Matrix4[]; genggam: [Genggam, Genggam]; titik: Batas[] }
/** Titik badan dan tebal badan di sekitarnya, untuk mengatur kamera. */
export interface Batas { p: Vector3; r: number }
export const urutanTulang = (nama: string, sisi = 0) => { const i = (TENGAH as readonly string[]).indexOf(nama); return i >= 0 ? i : TENGAH.length + sisi * SISI.length + (SISI as readonly string[]).indexOf(nama); };

export function susunRangka(p: Pose): Rangka {
  const tulang = Array.from({ length: TENGAH.length + 2 * SISI.length }, () => new Matrix4()); const titik: Batas[] = []; const batas = (r: number, ...p: Vector3[]) => { titik.push(...p.map((q) => ({ p: q, r }))); };
  const pasang = (nama: string, sisi: number, q: Quaternion, asal: Vector3, kini: Vector3) => { tulang[urutanTulang(nama, sisi)]!.makeRotationFromQuaternion(q).setPosition(kini.clone().sub(asal.clone().applyQuaternion(q))); };
  const lewat = (q: Quaternion, dari: Vector3, a: Vector3, b: Vector3) => dari.clone().add(b.clone().sub(a).applyQuaternion(q));

  const qPanggul = putar(X, p.condong).multiply(putar(Y, p.gulir ?? 0)); const qDada = qPanggul.clone().multiply(putar(X, p.bungkuk ?? 0));
  const qPinggang = qPanggul.clone().slerp(qDada, 0.5); const qKepala = qDada.clone().multiply(putar(X, p.kepala ?? 0));
  const panggul = v(p.pinggul); const pinggang = lewat(qPanggul, panggul, R.panggul, R.pinggang); const dada = lewat(qPinggang, pinggang, R.pinggang, R.dada);
  const leher = lewat(qDada, dada, R.dada, R.leher); const qLeher = qDada.clone().slerp(qKepala, 0.5); const kepala = lewat(qLeher, leher, R.leher, R.kepala);
  pasang('panggul', 0, qPanggul, R.panggul, panggul); pasang('pinggang', 0, qPinggang, R.pinggang, pinggang); pasang('dada', 0, qDada, R.dada, dada);
  pasang('leher', 0, qLeher, R.leher, leher); pasang('kepala', 0, qKepala, R.kepala, kepala);
  batas(0.19, panggul); batas(0.17, dada); batas(0.11, lewat(qKepala, kepala, R.kepala, new Vector3(0, 1.7, 0)));

  const genggam = [0, 1].map((i): Genggam => {
    const s = i ? -1 : 1; const r = (t: Vector3) => new Vector3(t.x * s, t.y, t.z); const w = (i && p.tanganKanan) || p.tangan;
    const arah = (t: Titik) => { const a = v(cermin(t, s)); return w.dada ? a.applyQuaternion(qDada) : a; };
    const sasaran = w.dada ? lewat(qDada, dada, R.dada, v(cermin(w.di, s))) : v(cermin(w.di, s));
    // Belikat naik dan maju mengikuti tangan, jadi lengan yang terangkat membawa pundaknya.
    const belikat = lewat(qDada, dada, R.dada, r(R.belikat)); const ke = sasaran.clone().sub(lewat(qDada, dada, R.dada, r(R.bahu))).applyQuaternion(qDada.clone().invert()); ke.multiplyScalar(1 / Math.max(0.5, ke.length()));
    const qBelikat = qDada.clone().multiply(putar(Z, s * 30 * MathUtils.smoothstep(ke.y, -0.5, 1.1))).multiply(putar(Y, -s * MathUtils.clamp(14 * ke.z, -12, 14)));
    const bahu = lewat(qBelikat, belikat, r(R.belikat), r(R.bahu));
    const [aAtas, aBawah] = [r(R.siku).sub(r(R.bahu)), r(R.genggam).sub(r(R.siku))];
    const { sendi: siku, ujung, p: keluar } = tekuk(bahu, sasaran, aAtas.length(), aBawah.length(), arah(w.siku ?? [0.25, -0.3, -1]));
    const a1 = siku.clone().sub(bahu).normalize(); const f1 = keluar.negate(); const a2 = ujung.clone().sub(siku).normalize();
    const b1 = bingkai(a1, f1); const engsel = new Vector3().setFromMatrixColumn(b1, 0); const f2 = new Vector3().crossVectors(engsel, a2);
    const q1 = beda(b1, bingkai(aAtas, Z)); const q2 = beda(bingkai(a2, f2), bingkai(aBawah, Z)); const jempol = w.jempol ? arah(w.jempol) : f2.clone();
    const bTangan = bingkai(a2, jempol); const q3 = beda(bTangan, bingkai(aBawah, Z)); const pergelangan = lewat(q2, siku, r(R.siku), r(R.pergelangan));
    pasang('belikat', i, qBelikat, r(R.belikat), belikat); pasang('bahu', i, qBelikat.clone().slerp(q1, 0.5), r(R.bahu), bahu); pasang('lenganAtas', i, q1, r(R.bahu), bahu);
    pasang('siku', i, q1.clone().slerp(q2, 0.5), r(R.siku), siku); pasang('lenganBawah', i, q2, r(R.siku), siku);
    pasang('pergelangan', i, q2.clone().slerp(q3, 0.5), r(R.pergelangan), pergelangan); pasang('tangan', i, q3, r(R.pergelangan), pergelangan);
    batas(0.08, bahu, siku, ujung);
    return { di: ujung, jempol: new Vector3().setFromMatrixColumn(bTangan, 2), sumbu: a2 };
  }) as [Genggam, Genggam];

  for (const i of [0, 1]) {
    const s = i ? -1 : 1; const r = (t: Vector3) => new Vector3(t.x * s, t.y, t.z); const k = (i && p.kakiKanan) || p.kaki;
    const pangkal = lewat(qPanggul, panggul, R.panggul, r(R.pinggul)); const [aPaha, aBetis] = [r(R.lutut).sub(r(R.pinggul)), r(R.tumit).sub(r(R.lutut))];
    let qTelapak = putar(Y, s * (k.keluar ?? 8)).multiply(putar(X, k.jinjit ?? 0)); let sasaran = v(cermin(k.di, s));
    // Telapak yang menapak berputar di pangkal jari, jadi jinjit mengangkat tumitnya.
    if (!k.gantung) { const bola = sasaran.clone().add(r(R.bola).setY(R.bola.y).sub(new Vector3(r(R.tumit).x, 0, R.tumit.z)).applyQuaternion(putar(Y, s * (k.keluar ?? 8)))); sasaran = bola.add(r(R.tumit).sub(r(R.bola)).applyQuaternion(qTelapak)); }
    const { sendi: lutut, ujung, p: depan } = tekuk(pangkal, sasaran, aPaha.length(), aBetis.length(), v(cermin(k.lutut ?? [Math.sin(MathUtils.degToRad(k.keluar ?? 8)), 0, 1], s)));
    const a1 = lutut.clone().sub(pangkal).normalize(); const a2 = ujung.clone().sub(lutut).normalize(); const b1 = bingkai(a1, depan); const f2 = new Vector3().crossVectors(new Vector3().setFromMatrixColumn(b1, 0), a2);
    const q1 = beda(b1, bingkai(aPaha, Z)); const q2 = beda(bingkai(a2, f2), bingkai(aBetis, Z)); if (k.ikut) qTelapak = q2.clone().multiply(putar(X, k.jinjit ?? 0));
    const qJari = k.gantung || !k.jinjit ? qTelapak : qTelapak.clone().multiply(putar(X, -MathUtils.clamp(k.jinjit, 0, 80)));
    pasang('pinggul', i, qPanggul.clone().slerp(q1, 0.5), r(R.pinggul), pangkal); pasang('paha', i, q1, r(R.pinggul), pangkal); pasang('lutut', i, q1.clone().slerp(q2, 0.5), r(R.lutut), lutut);
    pasang('betis', i, q2, r(R.lutut), lutut); pasang('kaki', i, qTelapak, r(R.tumit), ujung); const bola = lewat(qTelapak, ujung, r(R.tumit), r(R.bola)); pasang('jari', i, qJari, r(R.bola), bola);
    batas(0.08, lutut, ujung, bola);
  }
  return { tulang, genggam, titik };
}

const antara = (a: number, b: number, t: number) => a + (b - a) * t;
const antaraTitik = (a: Titik, b: Titik, t: number): Titik => [antara(a[0], b[0], t), antara(a[1], b[1], t), antara(a[2], b[2], t)];
/** Dari a ke b mengitari `poros`, lewat jalan terpendek. */
function mengitari(a: Titik, b: Titik, t: number, poros: Titik): Titik {
  const c = v(poros); const [p, q] = [v(a).sub(c), v(b).sub(c)]; const panjang = antara(p.length(), q.length(), t);
  const arah = new Quaternion().slerp(new Quaternion().setFromUnitVectors(p.clone().normalize(), q.normalize()), t);
  return p.applyQuaternion(arah).setLength(panjang).add(c).toArray();
}
const letak = (a: { di: Titik; poros?: Titik }, b: { di: Titik; poros?: Titik }, t: number): Titik => { const c = a.poros ?? b.poros; return c ? mengitari(a.di, b.di, t, c) : antaraTitik(a.di, b.di, t); };
const SIKU: Titik = [0.25, -0.3, -1]; const LUTUT: Titik = [0.14, 0, 1];
const campurTangan = (a: Tangan, b: Tangan, t: number): Tangan => ({ di: letak(a, b, t), siku: antaraTitik(a.siku ?? SIKU, b.siku ?? SIKU, t), dada: a.dada, ...(a.jempol && { jempol: antaraTitik(a.jempol, b.jempol ?? a.jempol, t) }) });
const campurKaki = (a: Kaki, b: Kaki, t: number, busur: number): Kaki => { const di = letak(a, b, t); di[1] += busur * Math.sin(Math.PI * t); return { di, lutut: antaraTitik(a.lutut ?? LUTUT, b.lutut ?? LUTUT, t), keluar: antara(a.keluar ?? 8, b.keluar ?? 8, t), jinjit: antara(a.jinjit ?? 0, b.jinjit ?? 0, t), gantung: a.gantung, ikut: a.ikut }; };
/** `busur` mengangkat kaki kanan di tengah jalan, untuk melangkah ke pijakan. */
export function campur(a: Pose, b: Pose, t: number, busur = 0): Pose {
  const n = (k: 'condong' | 'gulir' | 'bungkuk' | 'kepala') => antara(a[k] ?? 0, b[k] ?? 0, t);
  return {
    pinggul: antaraTitik(a.pinggul, b.pinggul, t), condong: n('condong'), gulir: n('gulir'), bungkuk: n('bungkuk'), kepala: n('kepala'),
    kaki: campurKaki(a.kaki, b.kaki, t, 0), tangan: campurTangan(a.tangan, b.tangan, t),
    ...((a.kakiKanan || b.kakiKanan || busur) && { kakiKanan: campurKaki(a.kakiKanan ?? a.kaki, b.kakiKanan ?? b.kaki, t, busur) }),
    ...((a.tanganKanan || b.tanganKanan) && { tanganKanan: campurTangan(a.tanganKanan ?? a.tangan, b.tanganKanan ?? b.tangan, t) }),
  };
}
