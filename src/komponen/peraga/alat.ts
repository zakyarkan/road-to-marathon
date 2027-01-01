// Alat gym dari bentuk sederhana. Sengaja polos, supaya yang dilihat tetap ototnya.
import { Color, CylinderGeometry, Group, Matrix4, Mesh, ShaderMaterial, Vector3, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Titik } from './otot.ts';
import { urutanTulang, type Rangka } from './rangka.ts';

type Tangan = 'kiri' | 'kanan' | 'tengah';
type Bahan = 'besi' | 'bantalan' | 'rangka';
/** `lekat` menempelkan alat ke tulang; letaknya lalu ditulis seperti saat berdiri tegak. Akhiran "kanan" untuk sisi kanan, "tengah" untuk di antara kedua tangan. */
interface Umum { bahan?: Bahan; lekat?: string }
export type Alat = Umum & (
  | { kotak: Titik; di: Titik; miring?: number; lengkung?: number }
  | { batang: number; dari: Titik | Tangan; ke: Titik | Tangan }
  | { dumbel: Tangan | 'dua'; besar?: number }
  | { barbel: 'lurus' | 'ez' | 'gagang'; lebar?: number; piring?: number }
  | { gagang: Tangan | 'dua'; panjang?: number }
  | { tali: Titik }
);

const VERTEKS = 'varying vec3 vArah, vMata; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vArah = normalMatrix * normal; vMata = -p.xyz; gl_Position = projectionMatrix * p; }';
const FRAGMEN = `uniform vec3 uTerang, uBayang; varying vec3 vArah, vMata;
void main() { vec3 n = normalize(vArah); float c = .7 * max(0., dot(n, normalize(vec3(-.5, .75, .6)))) + .25 * max(0., dot(n, normalize(vec3(.8, .1, .5)))) + .2 * n.z; gl_FragColor = vec4(mix(uBayang, uTerang, clamp(c, 0., 1.) * (1. - .45 * pow(1. - max(0., dot(n, normalize(vMata))), 2.5))), 1.); }`;
export const BAHAN = Object.fromEntries((['besi', 'bantalan', 'rangka'] as const).map((n) => [n, new ShaderMaterial({ vertexShader: VERTEKS, fragmentShader: FRAGMEN, uniforms: { uTerang: { value: new Color() }, uBayang: { value: new Color() } } })])) as Record<Bahan, ShaderMaterial>;

const Y = new Vector3(0, 1, 0); const silinder = (r: number, p = 1, r2 = r) => new CylinderGeometry(r, r2, p, 24);
const jala = (g: BufferGeometry, b: Bahan) => new Mesh(g, BAHAN[b]);
const keping = (r: number, tebal: number, y: number) => { const m = jala(new CylinderGeometry(r, r, tebal, 40), 'besi'); m.position.y = y; return m; };

export interface AlatJadi { isi: Group; ikuti(r: Rangka): void }
export function buatAlat(daftar: readonly Alat[]): AlatJadi {
  const isi = new Group(); const gerak: ((r: Rangka) => void)[] = [];
  const tempel = (o: Group | Mesh, lekat: string | undefined) => {
    if (!lekat) { isi.add(o); return; }
    if (lekat === 'tengah') { const induk = new Group(); induk.add(o); isi.add(induk); gerak.push((r) => induk.position.copy(tangan(r, 'tengah') as Vector3)); return; }
    const induk = new Group(); induk.matrixAutoUpdate = false; induk.add(o); isi.add(induk); const [nama = '', kanan] = lekat.split(' ');
    gerak.push((r) => { induk.matrix.copy(r.tulang[urutanTulang(nama, kanan ? 1 : 0)]!); induk.matrixWorldNeedsUpdate = true; });
  };
  const tangan = (r: Rangka, t: Tangan) => (t === 'tengah' ? r.genggam[0].di.clone().add(r.genggam[1].di).multiplyScalar(0.5) : r.genggam[t === 'kiri' ? 0 : 1].di);
  const bentang = (m: Mesh, a: Vector3, b: Vector3) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, Math.max(1e-4, a.distanceTo(b)), 1); m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); };
  const diGenggaman = (o: Group | Mesh, t: 'kiri' | 'kanan') => { isi.add(o); gerak.push((r) => { const g = r.genggam[t === 'kiri' ? 0 : 1]; o.position.copy(g.di); o.quaternion.setFromUnitVectors(Y, g.jempol); }); };
  const sisi = (t: Tangan | 'dua') => (t === 'dua' ? (['kiri', 'kanan'] as const) : ([t] as ('kiri' | 'kanan')[]));

  for (const a of daftar) {
    if ('kotak' in a) { const [w, h, d] = a.kotak; const m = jala(new RoundedBoxGeometry(w, h, d, 3, Math.min(a.lengkung ?? 0.02, w / 2.1, h / 2.1, d / 2.1)), a.bahan ?? 'bantalan'); m.userData.lantai = a.di[1] < 0; m.position.set(...a.di); m.rotation.x = ((a.miring ?? 0) * Math.PI) / 180; tempel(m, a.lekat); }
    else if ('batang' in a) {
      const m = jala(silinder(a.batang), a.bahan ?? 'rangka'); const [dari, ke] = [a.dari, a.ke];
      if (typeof dari !== 'string' && typeof ke !== 'string') { bentang(m, new Vector3(...dari), new Vector3(...ke)); tempel(m, a.lekat); }
      else { isi.add(m); gerak.push((r) => bentang(m, typeof dari === 'string' ? tangan(r, dari) : new Vector3(...dari), typeof ke === 'string' ? tangan(r, ke) : new Vector3(...ke))); }
    } else if ('dumbel' in a) for (const t of sisi(a.dumbel)) { const b = a.besar ?? 1; const g = new Group(); g.add(jala(silinder(0.014, 0.17), 'rangka')); for (const s of [-1, 1]) g.add(keping(0.058 * b, 0.045 * b, s * 0.085), keping(0.047 * b, 0.022, s * (0.085 + 0.03 * b))); diGenggaman(g, t); }
    else if ('gagang' in a) for (const t of sisi(a.gagang)) diGenggaman(jala(silinder(0.016, a.panjang ?? 0.16), 'besi'), t);
    else if ('barbel' in a) {
      const g = new Group(); const l = a.lebar ?? 1.7; const r = a.piring ?? 0.2; g.add(jala(silinder(0.013, l), 'rangka'));
      if (r > 0) for (const s of [-1, 1]) g.add(keping(r, 0.045, s * (l / 2 - 0.14)), keping(r * 0.72, 0.035, s * (l / 2 - 0.095)), keping(0.026, 0.04, s * (l / 2 - 0.18)));
      isi.add(g); gerak.push((k) => { const [x, y] = k.genggam; g.position.copy(x.di).add(y.di).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(Y, x.di.clone().sub(y.di).normalize()); });
    } else {
      // Tali kabel: dari katrol ke simpul di depan tangan, lalu bercabang ke kedua genggaman.
      const katrol = new Vector3(...a.tali); const kabel = jala(silinder(0.005), 'rangka'); const cabang = [0, 1].map(() => jala(silinder(0.013), 'besi')); isi.add(kabel, ...cabang);
      gerak.push((r) => { const tengah = tangan(r, 'tengah') as Vector3; const jauh = r.genggam[0].di.distanceTo(r.genggam[1].di) / 2; const simpul = tengah.clone().addScaledVector(katrol.clone().sub(tengah).normalize(), Math.sqrt(Math.max(0.0025, 0.2 ** 2 - jauh ** 2))); bentang(kabel, simpul, katrol); cabang.forEach((m, i) => { const g = r.genggam[i as 0 | 1]; const lewat = g.di.clone().addScaledVector(g.di.clone().sub(simpul).normalize(), 0.07); bentang(m, simpul, lewat); }); });
    }
  }
  return { isi, ikuti: (r) => gerak.forEach((f) => f(r)) };
}
/** Bola pembatas dipakai untuk mengatur jarak kamera. */
export const sudutAlat = (a: AlatJadi): Vector3[] => { const s: Vector3[] = []; a.isi.updateMatrixWorld(true); a.isi.traverse((o) => { if (!(o instanceof Mesh)) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox!; for (let i = 0; i < 8; i++) s.push(new Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld as Matrix4)); }); return s; };
