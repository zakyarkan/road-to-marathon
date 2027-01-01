// Peraga gerakan: satu kanvas untuk semua gerakan, dimuat belakangan. Hanya menggambar selama terlihat dan tidak dijeda.
import { Color, ColorManagement, DoubleSide, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer } from 'three';
import { BAHAN, buatAlat, sudutAlat, type AlatJadi } from './alat.ts';
import { namaPeraga, OTOT_GERAKAN } from './daftar.ts';
import { PERAGAAN, type Peragaan } from './gerakan.ts';
import { JUMLAH_TULANG } from './otot.ts';
import { campur, susunRangka, type Batas, type Pose } from './rangka.ts';
import { muatTubuh, type Tubuh } from './tubuh.ts';

// Warna token dipakai apa adanya, supaya kanvas dan halaman tidak pernah berbeda rona.
ColorManagement.enabled = false;

const SUDUT_PANDANG = 20; const LAPIS_BAYANG = 1;
const halus = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const bahanBayang = (kulit: boolean) => new ShaderMaterial({
  side: DoubleSide, uniforms: { uWarna: { value: new Color() }, uTulang: { value: null } },
  // Bayangannya badan yang dipipihkan ke lantai, seolah lampunya tepat di atas.
  vertexShader: `${kulit ? `uniform mat4 uTulang[${JUMLAH_TULANG}]; attribute vec4 tulang, bobot;` : ''} void main() { vec4 p = ${kulit ? '(uTulang[int(tulang.x)] * bobot.x + uTulang[int(tulang.y)] * bobot.y + uTulang[int(tulang.z)] * bobot.z + uTulang[int(tulang.w)] * bobot.w)' : 'modelMatrix'} * vec4(position, 1.); p.xz += p.y * .06; p.y = .002; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: 'uniform vec3 uWarna; void main() { gl_FragColor = vec4(uWarna, 1.); }',
});

const tempo = (p: Peragaan, i: number) => p.tempo?.[i] ?? (i % 2 ? 1.1 : 1.4);
const tahan = (p: Peragaan, i: number) => p.tahan?.[i] ?? 0.3;
/** Letak pada detik ke-`d`, dari pose ke pose lalu kembali ke awal. */
export function poseSaat(p: Peragaan, d: number): Pose {
  const n = p.pose.length; let putaran = 0; for (let i = 0; i < n; i++) putaran += tahan(p, i) + tempo(p, i);
  let t = d % putaran;
  for (let i = 0; i < n; i++) {
    if (t < tahan(p, i)) return p.pose[i]!;
    t -= tahan(p, i);
    if (t < tempo(p, i)) return campur(p.pose[i]!, p.pose[(i + 1) % n]!, halus(t / tempo(p, i)), p.busur);
    t -= tempo(p, i);
  }
  return p.pose[0];
}

/** Detik berhentinya peraga sekilas: di pose kerja terakhir sebelum lima detik. Yang melompat berhenti saat berdiri. */
function akhirSekilas(p: Peragaan) {
  const putaran = p.pose.reduce((t, _, i) => t + tahan(p, i) + tempo(p, i), 0); const tiba = tahan(p, 1) < 0.1 ? 0 : tahan(p, 0) + tempo(p, 0);
  return tiba + Math.max(0, Math.floor((5 - tiba) / putaran)) * putaran;
}

/** Kamera terdekat yang memuat semua titik dari arah itu. */
function bingkai(titik: Batas[], arah: number, tinggi: number, aspek: number) {
  const [a, t] = [(arah * Math.PI) / 180, (tinggi * Math.PI) / 180];
  const n = new Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)); const kanan = new Vector3(Math.cos(a), 0, -Math.sin(a)); const atas = new Vector3().crossVectors(n, kanan);
  const ty = Math.tan((SUDUT_PANDANG * Math.PI) / 360); const tx = ty * aspek; const b = [-Infinity, Infinity, -Infinity, Infinity];
  for (const { p, r } of titik) {
    const [u, v, w] = [p.dot(kanan), p.dot(atas), p.dot(n)];
    b[0] = Math.max(b[0]!, u + w * tx + r); b[1] = Math.min(b[1]!, u - w * tx - r); b[2] = Math.max(b[2]!, v + w * ty + r); b[3] = Math.min(b[3]!, v - w * ty - r);
  }
  const [x1 = 0, x0 = 0, y1 = 0, y0 = 0] = b;
  return { n, tengah: kanan.multiplyScalar((x1 + x0) / 2).addScaledVector(atas, (y1 + y0) / 2), jarak: Math.max((x1 - x0) / (2 * tx), (y1 - y0) / (2 * ty)) };
}

function buat(kanvas: HTMLCanvasElement, konteks: WebGL2RenderingContext, tubuh: Tubuh) {
  const lukis = new WebGLRenderer({ canvas: kanvas, context: konteks, alpha: true }); lukis.outputColorSpace = LinearSRGBColorSpace; lukis.autoClear = false;
  const [adegan, lantai] = [new Scene(), new Scene()]; const kamera = new PerspectiveCamera(SUDUT_PANDANG, 1, 1, 40);
  const [bayangBadan, bayangAlat] = [bahanBayang(true), bahanBayang(false)]; bayangBadan.uniforms.uTulang!.value = tubuh.tulang;
  const bayang = new Mesh(tubuh.mesh.geometry, bayangBadan); bayang.frustumCulled = false; lantai.add(bayang); adegan.add(tubuh.mesh);
  let p: Peragaan | undefined; let alat: AlatJadi | undefined; let titik: Batas[] = []; let duaPose = false;
  let [jadwal, lalu, waktu, putar, tujuPutar, lebar, tinggi] = [0, 0, 0, 0, 0, 0, 0]; let [main, terlihat, batas] = [false, false, Infinity];

  function atur(pose: Pose) {
    const r = susunRangka(pose);
    r.tulang.forEach((m, i) => tubuh.tulang[i]!.copy(m)); alat?.ikuti(r);
    return r;
  }
  function gambarSatu(pose: Pose, x: number, y: number, w: number, h: number) {
    atur(pose);
    const arah = p!.arah + putar; const b = bingkai(titik, arah, p!.tinggi ?? 8, w / h); const jarak = putar ? Math.max(b.jarak, bingkai(titik, p!.arah, p!.tinggi ?? 8, w / h).jarak) : b.jarak;
    kamera.aspect = w / h; kamera.updateProjectionMatrix(); kamera.position.copy(b.tengah).addScaledVector(b.n, jarak); kamera.lookAt(b.tengah);
    lukis.setViewport(x, y, w, h); lukis.setScissor(x, y, w, h); lukis.setScissorTest(true); lukis.clear();
    kamera.layers.set(LAPIS_BAYANG); adegan.overrideMaterial = bayangAlat; lukis.render(adegan, kamera); adegan.overrideMaterial = null; kamera.layers.set(0);
    lukis.render(lantai, kamera); lukis.render(adegan, kamera);
  }
  function gambar(t: number) {
    jadwal = 0;
    if (!p || !lebar || !tinggi) return;
    const langkah = lalu ? Math.min(100, t - lalu) : 0; lalu = t;
    if (main && terlihat) { waktu += langkah / 1000; if (waktu >= batas) { waktu = batas + 1e-3; main = false; } }
    putar = tujuPutar + (putar - tujuPutar) * Math.exp(-langkah / 110); if (Math.abs(putar - tujuPutar) < 0.05) putar = tujuPutar;
    if (duaPose) {
      // Dua pose diam berdampingan, atau bersusun kalau posenya memanjang. Dipilih yang gambarnya lebih besar.
      const jarak = (w: number, h: number) => bingkai(titik, p!.arah, p!.tinggi ?? 8, w / h).jarak / h; const jejer = jarak(lebar / 2, tinggi) <= jarak(lebar, tinggi / 2);
      if (jejer) { gambarSatu(p.pose[0], 0, 0, lebar / 2, tinggi); gambarSatu(p.pose[1], lebar / 2, 0, lebar / 2, tinggi); } else { gambarSatu(p.pose[0], 0, tinggi / 2, lebar, tinggi / 2); gambarSatu(p.pose[1], 0, 0, lebar, tinggi / 2); }
    } else gambarSatu(poseSaat(p, waktu), 0, 0, lebar, tinggi);
    kanvas.dataset.bingkai = String(Number(kanvas.dataset.bingkai ?? 0) + 1);
    if ((main && terlihat) || putar !== tujuPutar) minta(); else lalu = 0;
  }
  const minta = () => { jadwal ||= requestAnimationFrame(gambar); };
  const warnai = () => {
    const ambil = (nama: string) => { kanvas.style.color = `var(--${nama})`; const [r = 0, g = 0, b = 0] = (getComputedStyle(kanvas).color.match(/[\d.]+/g) ?? []).map(Number); return new Color(r / 255, g / 255, b / 255); };
    const [latar, tinta, garis, merah] = [ambil('latar'), ambil('tinta'), ambil('garis-kendali'), ambil('otot')]; const malam = latar.r < tinta.r; const [pucat, pekat] = malam ? [tinta, latar] : [latar, tinta]; const campuran = (a: Color, b: Color, t: number) => a.clone().lerp(b, t);
    tubuh.warna({ terang: campuran(pucat, pekat, malam ? 0.12 : 0), bayang: campuran(pekat, pucat, malam ? 0.16 : 0.1), otot: merah, rambut: campuran(pekat, pucat, malam ? 0.24 : 0.04) });
    const pasangan = { besi: [campuran(garis, pucat, 0.1), campuran(pekat, garis, 0.35)], bantalan: [campuran(garis, pekat, 0.42), campuran(pekat, garis, 0.16)], rangka: [campuran(garis, pucat, 0.62), campuran(pekat, garis, 0.75)] } as const;
    for (const [n, [a, b]] of Object.entries(pasangan)) { const u = BAHAN[n as keyof typeof BAHAN].uniforms; u.uTerang!.value.copy(a); u.uBayang!.value.copy(b); }
    for (const b of [bayangBadan, bayangAlat]) b.uniforms.uWarna!.value.copy(campuran(latar, malam ? pucat : pekat, malam ? 0.09 : 0.1));
    minta();
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', warnai); kanvas.addEventListener('webglcontextrestored', minta);

  return {
    /** Memindahkan kanvas ke tempat baru dan memainkan gerakan itu dari pose awalnya. */
    pasang(wadah: HTMLElement, nama: string, { diam = false, sekilas = false } = {}) {
      const kunci = namaPeraga(nama); const baru = kunci && PERAGAAN[kunci]; if (!baru) return null;
      p = baru; duaPose = diam; [waktu, putar, tujuPutar, lalu, main] = [0, 0, 0, 0, false]; batas = sekilas ? akhirSekilas(p) : Infinity;
      if (alat) adegan.remove(alat.isi);
      alat = buatAlat(p.alat ?? []); adegan.add(alat.isi); alat.isi.traverse((o) => { if (o instanceof Mesh && !o.userData.lantai) o.layers.enable(LAPIS_BAYANG); });
      tubuh.otot(...OTOT_GERAKAN[kunci]!);
      titik = []; const n = p.pose.length;
      for (let i = 0; i < n; i++) for (const t of [0, 0.5]) { const r = atur(campur(p.pose[i]!, p.pose[(i + 1) % n]!, t, p.busur)); titik.push(...r.titik, ...sudutAlat(alat).map((q) => ({ p: q, r: 0.02 }))); }
      wadah.append(kanvas); warnai();
      const ukur = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = wadah; if (!w || !h) return;
        [lebar, tinggi] = [w, h]; lukis.setPixelRatio(Math.min(devicePixelRatio, 2)); lukis.setSize(w, h, false);
        // Mengubah ukuran mengosongkan kanvas, jadi digambar saat itu juga, bukan di bingkai berikutnya.
        cancelAnimationFrame(jadwal); gambar(performance.now());
      });
      const lihat = new IntersectionObserver(([e]) => { terlihat = e!.isIntersecting; lalu = 0; if (terlihat) minta(); }); ukur.observe(wadah); lihat.observe(wadah);
      let tarik: { jari: number; x: number } | null = null;
      const mulai = (e: PointerEvent) => { if (e.button) return; tarik = { jari: e.pointerId, x: e.clientX }; wadah.setPointerCapture(e.pointerId); };
      const ikut = (e: PointerEvent) => { if (tarik?.jari !== e.pointerId) return; tujuPutar -= (e.clientX - tarik.x) * 0.55; putar = tujuPutar; tarik.x = e.clientX; minta(); };
      const usai = (e: PointerEvent) => { if (tarik?.jari === e.pointerId) tarik = null; };
      const dengar: [string, (e: PointerEvent) => void][] = [['pointerdown', mulai], ['pointermove', ikut], ['pointerup', usai], ['pointercancel', usai]];
      if (!sekilas) for (const [j, f] of dengar) wadah.addEventListener(j, f as EventListener);
      return {
        jalan(ya: boolean) { main = ya; lalu = 0; minta(); },
        putar(derajat: number) { tujuPutar += derajat; if (diam) putar = tujuPutar; minta(); },
        lepas() { ukur.disconnect(); lihat.disconnect(); for (const [j, f] of dengar) wadah.removeEventListener(j, f as EventListener); if (kanvas.parentElement !== wadah) return; cancelAnimationFrame(jadwal); [jadwal, main, terlihat] = [0, false, false]; kanvas.remove(); },
      };
    },
  };
}

export type Peraga3D = ReturnType<typeof buat>;
let satu: Promise<Peraga3D | null> | undefined;
/** `null` kalau perangkatnya tidak bisa menggambar 3D. Kalau berkasnya gagal dimuat, dicoba lagi di pembukaan berikutnya. */
export function peraga3d() {
  satu ??= (async () => {
    const kanvas = document.createElement('canvas'); const konteks = kanvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    return konteks && buat(kanvas, konteks, await muatTubuh());
  })();
  satu.catch(() => { satu = undefined; });
  return satu;
}
