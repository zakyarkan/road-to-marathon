// Barbel di mode gym. Bersama folder peraga/, satu-satunya yang memakai Three.js. Dimuat belakangan, hanya kalau ada tempat untuk menggambarnya.
// Kanvasnya satu untuk semua gerakan, dan hanya menggambar saat ada yang berubah. Diam berarti tidak memakai baterai.
import {
  AmbientLight, Color, ColorManagement, CylinderGeometry, DirectionalLight, Group, LatheGeometry, LinearSRGBColorSpace, Mesh,
  MeshLambertMaterial, PerspectiveCamera, Scene, Vector2, WebGLRenderer,
} from 'three';

// Warna token dipakai apa adanya, supaya kanvas dan halaman tidak pernah berbeda rona.
ColorManagement.enabled = false;

/** Jari-jari dan tebal tiap piring. Piring kecil dibuat sedikit lebih besar dari aslinya, supaya tetap terlihat di HP. */
const UKURAN: Record<number, [jari: number, tebal: number]> = { 20: [0.98, 0.2], 15: [0.86, 0.18], 10: [0.72, 0.16], 5: [0.55, 0.13], 2.5: [0.44, 0.1], 1.25: [0.35, 0.08] };
const PANGKAL = 1.02;
const UJUNG = 2.35;
const SUDUT = 0.5;

const gaya = (nama: string) => getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
const milidetik = (nama: string) => { const t = gaya(nama); return parseFloat(t) * (t.endsWith('ms') ? 1 : 1000); };
/** Easing yang sama dengan CSS, dibaca dari gerak.css. */
function laju(nama: string) {
  const [a = 0, b = 0, c = 1, d = 1] = (gaya(nama).match(/-?[\d.]+/g) ?? []).map(Number);
  const di = (p: number, q: number, t: number) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3;
  return (x: number) => {
    if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
    let [kiri, kanan] = [0, 1];
    for (let i = 0; i < 20; i++) { const t = (kiri + kanan) / 2; if (di(a, c, t) < x) kiri = t; else kanan = t; }
    return di(b, d, kiri);
  };
}

function bentukPiring([r, t]: [number, number]) {
  const [sudut, lubang, h] = [0.028, 0.07, t / 2];
  const sisi: [number, number][] = [[lubang, h], [r * 0.3, h], [r * 0.34, h - sudut], [r * 0.74, h - sudut], [r * 0.8, h], [r - sudut, h], [r, h - sudut]];
  const garis = [...sisi.map(([x, y]) => [x, -y] as const), ...sisi.toReversed()];
  return new LatheGeometry(garis.map(([x, y]) => new Vector2(x, y)), 64).rotateZ(Math.PI / 2);
}

interface Pasangan { berat: number; x: number; kiriKanan: [Mesh, Mesh]; bahan: MeshLambertMaterial; isi: number; dari: number; mulai: number | null; tunda: number; pergi: boolean }

function buat(kanvas: HTMLCanvasElement, konteks: WebGL2RenderingContext) {
  const lukis = new WebGLRenderer({ canvas: kanvas, context: konteks, alpha: true });
  lukis.outputColorSpace = LinearSRGBColorSpace;
  const adegan = new Scene();
  const kamera = new PerspectiveCamera(24, 1, 0.1, 60);
  const bahanBatang = new MeshLambertMaterial();
  const warnaPiring = new Color();
  const bentuk = new Map(Object.entries(UKURAN).map(([b, u]) => [Number(b), bentukPiring(u)]));
  const silinder = (r: number, panjang: number, x = 0) => { const m = new Mesh(new CylinderGeometry(r, r, panjang, 40).rotateZ(Math.PI / 2), bahanBatang); m.position.x = x; return m; };
  const isiBatang = new Group();
  const utama = new DirectionalLight(undefined, 2.3); utama.position.set(1.6, 4, 3.4);
  const samping = new DirectionalLight(undefined, 0.7); samping.position.set(-4, 0.5, 2);
  adegan.add(new AmbientLight(undefined, 1.15), utama, samping, silinder(0.045, 2 * UJUNG), isiBatang);
  for (const s of [-1, 1]) adegan.add(silinder(0.068, UJUNG - PANGKAL, (s * (UJUNG + PANGKAL)) / 2), silinder(0.12, 0.07, s * PANGKAL));

  const diam = matchMedia('(prefers-reduced-motion: reduce)');
  const gelap = matchMedia('(prefers-color-scheme: dark)');
  let pasangan: Pasangan[] = [];
  let [jadwal, putar, tujuPutar, lalu] = [0, 0, 0, 0];
  let [masuk, keluar, lajuKeluar] = [0, 0, laju('--laju-keluar')];

  const letak = (p: Pasangan) => { p.bahan.opacity = Math.min(1, p.isi * 1.6); p.kiriKanan.forEach((m, i) => { m.position.x = (i ? 1 : -1) * (p.x + (1 - p.isi) * 0.85); }); };
  const buang = (p: Pasangan) => { isiBatang.remove(...p.kiriKanan); p.bahan.dispose(); };
  const minta = () => { jadwal ||= requestAnimationFrame(gambar); };
  function gambar(t: number) {
    jadwal = 0;
    let lagi = false;
    for (const p of pasangan) {
      if (p.mulai === null) continue;
      p.mulai ||= t;
      const x = (t - p.mulai - p.tunda) / (p.pergi ? keluar : masuk);
      p.isi = p.dari + ((p.pergi ? 0 : 1) - p.dari) * lajuKeluar(x);
      if (x >= 1) p.mulai = null; else lagi = true;
      letak(p);
    }
    pasangan = pasangan.filter((p) => { const habis = p.pergi && p.mulai === null; if (habis) buang(p); return !habis; });
    // Kamera mengikuti tetikus sedikit, supaya piring yang tertutup bisa dilihat.
    putar = tujuPutar + (putar - tujuPutar) * Math.exp(-Math.min(50, lalu ? t - lalu : 16) / 160);
    if (Math.abs(putar - tujuPutar) > 0.0006) lagi = true;
    lalu = lagi ? t : 0;
    const bidang = Math.tan((kamera.fov * Math.PI) / 360);
    const jarak = Math.max(1.3 / bidang, 2.45 / (bidang * kamera.aspect) + 0.75);
    kamera.position.setFromSphericalCoords(jarak, Math.PI / 2 - 0.24, SUDUT + putar);
    kamera.lookAt(0, 0, 0);
    lukis.render(adegan, kamera);
    kanvas.dataset.bingkai = String(Number(kanvas.dataset.bingkai ?? 0) + 1);
    if (lagi) minta();
  }
  const warnai = () => {
    const ambil = (nama: string) => { kanvas.style.color = `var(--${nama})`; const [r = 0, g = 0, b = 0] = (getComputedStyle(kanvas).color.match(/[\d.]+/g) ?? []).map(Number); return new Color(r / 255, g / 255, b / 255); };
    const [latar, tinta, garis] = [ambil('latar'), ambil('tinta'), ambil('garis-kendali')];
    const malam = latar.r < tinta.r;
    warnaPiring.copy(tinta).lerp(latar, malam ? 0.3 : 0.12); bahanBatang.color.copy(garis).lerp(latar, malam ? 0 : 0.25);
    for (const p of pasangan) p.bahan.color.copy(warnaPiring);
    minta();
  };
  gelap.addEventListener('change', warnai);
  kanvas.addEventListener('webglcontextrestored', minta);

  const isi = (piring: number[]) => {
    [masuk, keluar, lajuKeluar] = [milidetik('--piring-masuk'), milidetik('--piring-keluar'), laju('--laju-keluar')];
    const ada = pasangan.filter((p) => !p.pergi);
    let sama = 0;
    while (sama < piring.length && ada[sama]?.berat === piring[sama]) sama++;
    // Yang paling luar lepas dulu, baru penggantinya masuk. Yang sedang bergerak berbalik dari tempatnya.
    ada.slice(sama).reverse().forEach((p, i) => Object.assign(p, { pergi: true, mulai: 0, dari: p.isi, tunda: i * 30 }));
    const jeda = ada.length > sama ? keluar / 2 : 0;
    let x = PANGKAL + 0.05;
    piring.forEach((berat, i) => {
      const tebal = UKURAN[berat]![1]; const pusat = x + tebal / 2;
      x += tebal + 0.018;
      if (i < sama || x > UJUNG) return;
      const bahan = new MeshLambertMaterial({ color: warnaPiring, transparent: true });
      const kiriKanan: [Mesh, Mesh] = [new Mesh(bentuk.get(berat), bahan), new Mesh(bentuk.get(berat), bahan)];
      isiBatang.add(...kiriKanan);
      pasangan.push({ berat, x: pusat, kiriKanan, bahan, isi: 0, dari: 0, mulai: 0, tunda: jeda + (i - sama) * 55, pergi: false });
    });
    if (diam.matches) for (const p of pasangan) { p.mulai = null; p.isi = p.pergi ? 0 : 1; }
    pasangan.forEach(letak);
    minta();
  };

  return {
    isi,
    /** Memindahkan kanvas ke tempat baru. Tiap gerakan mulai dari batang kosong. */
    pasang(wadah: HTMLElement) {
      pasangan.forEach(buang); pasangan = []; putar = tujuPutar = 0;
      wadah.append(kanvas); warnai();
      const ukur = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = wadah;
        if (!w || !h) return;
        lukis.setPixelRatio(Math.min(devicePixelRatio, 2)); lukis.setSize(w, h, false);
        kamera.aspect = w / h; kamera.updateProjectionMatrix();
        // Mengubah ukuran mengosongkan kanvas, jadi digambar saat itu juga, bukan di bingkai berikutnya.
        cancelAnimationFrame(jadwal); gambar(performance.now());
      });
      ukur.observe(wadah);
      const ikut = (e: PointerEvent) => { if (e.pointerType === 'touch' || diam.matches) return; const b = wadah.getBoundingClientRect(); tujuPutar = ((e.clientX - b.left) / b.width - 0.5) * 0.7; minta(); };
      const kembali = () => { tujuPutar = 0; minta(); };
      wadah.addEventListener('pointermove', ikut); wadah.addEventListener('pointerleave', kembali);
      return () => { ukur.disconnect(); wadah.removeEventListener('pointermove', ikut); wadah.removeEventListener('pointerleave', kembali); cancelAnimationFrame(jadwal); jadwal = 0; if (kanvas.parentElement === wadah) kanvas.remove(); };
    },
  };
}

let satu: ReturnType<typeof buat> | null | undefined;
/** `null` kalau perangkatnya tidak bisa menggambar 3D. */
export function barbel3d() {
  if (satu !== undefined) return satu;
  const kanvas = document.createElement('canvas');
  const konteks = kanvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  return (satu = konteks && buat(kanvas, konteks));
}
