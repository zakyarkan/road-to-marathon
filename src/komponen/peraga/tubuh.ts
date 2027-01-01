// Membaca tubuh.bin (separuh badan), mencerminkannya, dan mewarnainya seperti gambar anatomi: abu-abu, dengan otot yang bekerja merah.
import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, ShaderMaterial } from 'three';
import alamat from '../../aset/tubuh.bin?url';
import { JUMLAH_TULANG, OTOT, SISI, TENGAH, type Otot } from './otot.ts';

const VERTEKS = `
uniform mat4 uTulang[${JUMLAH_TULANG}];
attribute vec4 tulang, bobot; attribute vec3 ciri;
varying vec3 vArah, vMata, vCiri;
void main() {
  mat4 m = uTulang[int(tulang.x)] * bobot.x + uTulang[int(tulang.y)] * bobot.y + uTulang[int(tulang.z)] * bobot.z + uTulang[int(tulang.w)] * bobot.w;
  vec4 p = viewMatrix * m * vec4(position, 1.);
  vArah = mat3(viewMatrix) * mat3(m) * normal; vMata = -p.xyz; vCiri = ciri;
  gl_Position = projectionMatrix * p;
}`;
// Cahayanya ikut kamera, jadi dari arah mana pun lekuk ototnya terbaca. Tepi dan lipatan digelapkan seperti arsiran pensil.
const FRAGMEN = `
uniform vec3 uTerang, uBayang, uOtot, uRambut;
varying vec3 vArah, vMata, vCiri;
void main() {
  vec3 n = normalize(vArah); vec3 e = normalize(vMata); if (dot(n, e) < 0.) n = -n;
  float cahaya = .72 * max(0., dot(n, normalize(vec3(-.5, .75, .6)))) + .3 * max(0., dot(n, normalize(vec3(.8, .1, .5)))) + .2 * n.z;
  float tepi = pow(1. - max(0., dot(n, e)), 2.2);
  float lekuk = smoothstep(.12, .95, vCiri.x);
  float nada = clamp(cahaya * 1.02 + .06 - .55 * tepi - .62 * lekuk, 0., 1.);
  vec3 kulit = mix(uBayang, uTerang, nada);
  vec3 merah = mix(uOtot * .42, mix(uOtot, vec3(1.), .16 * nada), smoothstep(0., .85, nada));
  vec3 w = mix(kulit, merah, vCiri.y * (1. - .25 * tepi));
  w = mix(w, uRambut * (.55 + .6 * nada), smoothstep(.35, .65, vCiri.z));
  gl_FragColor = vec4(w, 1.);
}`;

export interface Tubuh { mesh: Mesh; tulang: Matrix4[]; otot(utama: readonly Otot[], bantu: readonly Otot[]): void; warna(w: { terang: Color; bayang: Color; otot: Color; rambut: Color }): void }

/** Garis rambut: dari dahi, lewat atas telinga, turun ke tengkuk. 128 tepat di garisnya. */
function rambut(x: number, y: number, z: number) {
  if (y < 1.58) return 0;
  const garis = z > 0.035 ? 1.737 - Math.max(0, x - 0.035) * 0.9 : z > 0.012 ? 1.69 + (z - 0.012) * 1.6 : z > -0.03 ? 1.69 : 1.69 + (z + 0.03) * 1.05;
  return Math.max(0, Math.min(255, Math.round(128 + (y - garis) * 9000)));
}

function urai(buf: ArrayBuffer): Tubuh {
  const [V = 0, I = 0] = new Uint32Array(buf, 0, 2); let o = 8;
  const ambil = <T,>(T: { new (b: ArrayBuffer): T; BYTES_PER_ELEMENT: number }, n: number) => { const a = new T(buf.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; };
  const tiga = <T,>(f: () => T) => [f(), f(), f()] as const;
  const letak = tiga(() => ambil(Int16Array, V)); const selisih = ambil(Int16Array, I); const arah = tiga(() => ambil(Int8Array, V));
  const jenis = ambil(Uint8Array, V); const lekuk = ambil(Uint8Array, V); const isi = Array.from({ length: 4 }, () => [ambil(Uint8Array, V), ambil(Uint8Array, V)] as const);

  const posisi = new Float32Array(6 * V); const normal = new Int8Array(6 * V); const tulang = new Uint8Array(8 * V); const bobot = new Uint8Array(8 * V); const ciri = new Uint8Array(6 * V);
  for (let s = 0; s < 2; s++) for (let i = 0; i < V; i++) {
    const j = s * V + i;
    for (let k = 0; k < 3; k++) { const c = k === 0 && s ? -1 : 1; posisi[3 * j + k] = (c * letak[k]![i]!) / 16000; normal[3 * j + k] = c * arah[k]![i]!; }
    for (let k = 0; k < 4; k++) { const t = isi[k]![0][i]!; tulang[4 * j + k] = s && t >= TENGAH.length ? t + SISI.length : t; bobot[4 * j + k] = isi[k]![1][i]!; }
    ciri[3 * j] = lekuk[i]!; ciri[3 * j + 2] = rambut(letak[0][i]! / 16000, letak[1][i]! / 16000, letak[2][i]! / 16000);
  }
  const indeks = new Uint16Array(2 * I); let u = 0;
  for (let i = 0; i < I; i++) { u += selisih[i]!; indeks[i] = u; }
  for (let i = 0; i < I; i += 3) { indeks[I + i] = indeks[i]! + V; indeks[I + i + 1] = indeks[i + 2]! + V; indeks[I + i + 2] = indeks[i + 1]! + V; }

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(posisi, 3)); g.setAttribute('normal', new BufferAttribute(normal, 3, true));
  g.setAttribute('tulang', new BufferAttribute(tulang, 4)); g.setAttribute('bobot', new BufferAttribute(bobot, 4, true));
  const aCiri = new BufferAttribute(ciri, 3, true); g.setAttribute('ciri', aCiri); g.setIndex(new BufferAttribute(indeks, 1));
  const matriks = Array.from({ length: JUMLAH_TULANG }, () => new Matrix4());
  const bahan = new ShaderMaterial({ vertexShader: VERTEKS, fragmentShader: FRAGMEN, uniforms: { uTulang: { value: matriks }, uTerang: { value: new Color() }, uBayang: { value: new Color() }, uOtot: { value: new Color() }, uRambut: { value: new Color() } } });
  const mesh = new Mesh(g, bahan); mesh.frustumCulled = false;
  return {
    mesh, tulang: matriks,
    otot(utama, bantu) {
      const kuat = Float32Array.from(OTOT, (n) => (utama.includes(n) ? 1 : bantu.includes(n) ? 0.42 : 0));
      let m = Float32Array.from({ length: V }, (_, i) => kuat[jenis[i]!]!);
      // Batasnya dihaluskan lewat segitiga tetangganya, supaya tidak bergerigi.
      for (let ulang = 0; ulang < 2; ulang++) {
      const jumlah = m.slice(); const n = new Float32Array(V).fill(1);
      for (let i = 0; i < I; i += 3) for (let a = 0; a < 3; a++) for (const b of [1, 2]) { const [p, q] = [indeks[i + a]!, indeks[i + ((a + b) % 3)]!]; jumlah[p] = jumlah[p]! + m[q]!; n[p] = n[p]! + 1; }
      m = m.map((v, i) => 0.5 * v + (0.5 * jumlah[i]!) / n[i]!);
      }
      for (let j = 0; j < 2 * V; j++) ciri[3 * j + 1] = Math.round(255 * m[j % V]!);
      aCiri.needsUpdate = true;
    },
    warna(w) { const s = bahan.uniforms; s.uTerang!.value.copy(w.terang); s.uBayang!.value.copy(w.bayang); s.uOtot!.value.copy(w.otot); s.uRambut!.value.copy(w.rambut); },
  };
}

export const muatTubuh = () => fetch(alamat).then((r) => { if (!r.ok) throw new Error(`tubuh ${r.status}`); return r.arrayBuffer(); }).then(urai);
