// Audit teknis di browser (npm run uji:audit): kontras, nama kendali, judul, fokus keyboard, layar sempit, teks besar, HP mendatar, kecepatan.
// Memakai data di data-pribadi/, jadi hanya jalan di laptop.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), logLevel: 'silent', server: { port: 5599, strictPort: false } });
await server.listen(); const dasar = server.resolvedUrls.local[0]; // Satu browser memotret bergantian, jadi dibagi ke empat.
const PERAMBAN = await Promise.all(Array.from({ length: 4 }, () => chromium.launch({ channel: 'msedge' }))); let giliran = 0; const browser = () => PERAMBAN[giliran++ % PERAMBAN.length];
const UJI = '?hari=2027-07-04&isi=uji';
const LAYAR = Object.fromEntries([['hari-ini', '#/'], ['rencana', '#/rencana'], ['hari', '#/rencana/2027-07-04'], ['mingguan', '#/rencana/mingguan'], ['minggu', '#/rencana/mingguan/20'], ['gym', '#/gym'], ['program', '#/gym/program'], ['kamus', '#/gym/kamus'], ['gerakan', '#/gym/gerakan/leg-press'], ['sesi', '#/gym/sesi'], ['berat', '#/progres'], ['lari', '#/progres/lari'], ['strava', '#/progres/strava'], ['race', '#/race'], ['panduan', '#/panduan'], ['pengaturan', '#/pengaturan']].map(([n, h]) => [n, UJI + h])
  .concat([['sesi-isi', '?hari=2027-01-02#/gym/sesi'], ['sesi-barbel', '?hari=2027-07-09#/gym/sesi'], ['masuk', '?isi=keluar#/'], ['kosong', '?isi=kosong#/'], ['ditolak', '?isi=ditolak#/']]));

const periksa = () => {
  const masalah = []; const catat = (jenis, apa) => masalah.push(`${jenis}: ${apa}`);
  const lapis = document.querySelector('dialog[open]') ?? document.body;
  const tampak = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.sr') && !(getComputedStyle(e).clipPath.includes('50%')); };
  // Judul: satu h1, tidak melompati tingkat.
  const j = [...lapis.querySelectorAll('h1,h2,h3,h4')].map((h) => Number(h.tagName[1])); if (lapis === document.body && j.filter((n) => n === 1).length !== 1) catat('judul', `${j.filter((n) => n === 1).length} h1`);
  j.forEach((n, i) => { if (i && n > j[i - 1] + 1) catat('judul', `h${j[i - 1]} ke h${n}`); });
  // Nama kendali dan rujukan ARIA.
  for (const e of lapis.querySelectorAll('a[href],button,input:not([hidden]),select,textarea,summary')) {
    const nama = e.getAttribute('aria-label') ?? (e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby'))?.textContent) ?? (e.labels?.length ? [...e.labels].map((l) => l.textContent).join(' ') : e.textContent);
    if (!nama?.trim()) catat('tanpa nama', e.outerHTML.slice(0, 90));
  }
  for (const e of document.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls]')) for (const a of ['aria-labelledby', 'aria-describedby', 'aria-controls']) for (const id of e.getAttribute(a)?.split(' ') ?? []) if (!document.getElementById(id)) catat('rujukan', `${a}=${id}`);
  const id = [...document.querySelectorAll('[id]')].map((e) => e.id); for (const x of new Set(id.filter((x, i) => id.indexOf(x) !== i))) catat('id ganda', x);
  for (const e of document.querySelectorAll('svg')) if (!e.closest('[aria-hidden=true]') && !e.getAttribute('aria-label') && !e.getAttribute('role')) catat('svg', e.outerHTML.slice(0, 80));
  if (!document.querySelector('main')) catat('landmark', 'tanpa main'); if (document.documentElement.lang !== 'id') catat('bahasa', document.documentElement.lang);
  const ukur = [...lapis.querySelectorAll('p,li,dd')].filter(tampak).filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 90)).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [e.textContent.length / new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size, e]; }).filter(([n]) => n > 82); if (ukur.length) catat('baris panjang', `${ukur.length}× terpanjang ±${Math.round(Math.max(...ukur.map(([n]) => n)))} huruf`);
  return masalah;
};
// Kontras dibaca dari gambar layar, bukan dihitung dari CSS: di belakang kaca ada langit dan isi yang lewat. Teksnya dibuat tembus pandang dulu, jadi yang terpotret hanya latarnya.
// Halaman digulir supaya tombol dan grafik sempat lewat di belakang bilah. Yang dipakai persentil ke-10, supaya garis tipis yang kebetulan melintas tidak dihitung sebagai latar.
const tulisan = () => {
  const kan = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const warna = (c) => { kan.clearRect(0, 0, 1, 1); kan.fillStyle = c; kan.fillRect(0, 0, 1, 1); return [...kan.getImageData(0, 0, 1, 1).data]; };
  const lembar = document.querySelector('dialog[open]'); const bilah = innerWidth < 1120 ? document.querySelector('.nav')?.getBoundingClientRect().top ?? Infinity : Infinity; const kepala = (lembar ? lembar.querySelector('.lembar-kepala') : document.querySelector('.isi > .kepala'))?.getBoundingClientRect().bottom ?? -99;
  const batas = lembar ? lembar.getBoundingClientRect().bottom : Math.min(innerHeight, bilah); const o = []; const j = document.createTreeWalker(lembar ?? document.body, NodeFilter.SHOW_TEXT);
  for (let x; (x = j.nextNode()); ) {
    const e = x.parentElement; if (!x.textContent.trim() || e.closest('.sr, :disabled, option') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const mengambang = e.closest('.nav, .kepala, .lembar-kepala, .versi-baru'); const a = document.createRange(); a.selectNodeContents(x);
    for (const q of a.getClientRects()) {
      if (q.width < 4 || q.top < 0 || q.bottom > innerHeight || (!mengambang && (q.bottom > batas || q.top < kepala + 30))) continue;
      const di = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (!di || !(e.contains(di) || di.contains(e))) { if (!di?.closest('label, .nav, .profil-bidang')) continue; }
      o.push([q.x, q.y, q.width, q.height, warna(getComputedStyle(e).color), x.textContent.trim().slice(0, 28)]);
    }
  }
  return o;
};
// Halaman kosong untuk membaca gambarnya, satu per browser.
const alat = await Promise.all(PERAMBAN.map(async (b) => (await b.newContext()).newPage())); let baca = 0;
const kontras = async (p, langkah, paling) => {
  const tinggi = await p.evaluate(() => (document.querySelector('dialog[open]') ?? document.documentElement).scrollHeight); const buruk = new Map(); let min = 99; let n = 0;
  for (let y = 0; y < Math.min(tinggi, langkah * paling); y += langkah) {
    await p.evaluate((y) => { const d = document.querySelector('dialog[open]'); d ? (d.scrollTop = y) : scrollTo(0, y); }, y); const teks = await p.evaluate(tulisan); if (!teks.length) continue;
    const gaya = await p.evaluateHandle(() => { const s = document.createElement('style'); s.textContent = '*{color:transparent!important;text-decoration-color:transparent!important;transition:none!important}::placeholder{color:transparent!important}'; document.head.append(s); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => ok(s), 60)))); });
    const png = (await p.screenshot()).toString('base64'); await gaya.evaluate((s) => s.remove());
    const nilai = await alat[baca++ % alat.length].evaluate(async ([png, teks]) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d', { willReadFrequently: true }); c.drawImage(i, 0, 0);
      const L = (r, g, b) => [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, n) => s + v * [0.2126, 0.7152, 0.0722][n], 0);
      return teks.map(([x, y, w, h, k, t]) => { const q = c.getImageData(Math.max(0, x), y, Math.max(1, w), Math.max(1, h)).data; const lt = L(k[0], k[1], k[2]); const r = []; for (let n = 0; n < q.length; n += 16) { const lb = L(q[n], q[n + 1], q[n + 2]); r.push((Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05)); } r.sort((a, b) => a - b); return [r[Math.floor(r.length * 0.1)], t]; });
    }, [png, teks]);
    for (const [v, t] of nilai) { n++; min = Math.min(min, v); if (v < 4.5) buruk.set(t, Math.min(v, buruk.get(t) ?? 99)); }
  }
  return { min, n, buruk: [...buruk].map(([t, v]) => `kontras: ${v.toFixed(2)} "${t}"`) };
};
const meluap = () => {
  const d = document.documentElement; const lapis = document.querySelector('dialog[open]') ?? document.body; const m = [];
  if (d.scrollWidth > d.clientWidth) m.push(`geser ${d.scrollWidth - d.clientWidth} px`);
  for (const e of lapis.querySelectorAll('*')) { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || e.closest('.sr') || !e.checkVisibility() || (e.closest('thead') && getComputedStyle(e.closest('thead')).position === 'absolute')) continue; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) m.push(`keluar: "${e.textContent.trim().slice(0, 28)}"`); else if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') m.push(`terpotong: "${e.textContent.trim().slice(0, 28)}"`); }
  const nav = document.querySelector('.nav')?.getBoundingClientRect(); if (nav && innerWidth < 1120) { const s = [...document.querySelectorAll('.nav a > span')].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()); if (s.some((r, i) => r.left < nav.left || r.right > nav.right || (i && r.left < s[i - 1].right))) m.push('label bilah bawah keluar atau bertumpuk'); }
  return m.slice(0, 6);
};
const buka = async (nama, pilihan, sebelum) => {
  const ctx = await browser().newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta', reducedMotion: 'reduce', ...pilihan }); const p = await ctx.newPage(); if (sebelum) await sebelum(p);
  await p.goto(dasar + LAYAR[nama]); await p.locator('h1').first().waitFor(); await p.waitForFunction(() => document.querySelector('.kepala, .gym, .pintu .tombol') && !document.querySelector('[role=status]')?.textContent.startsWith('Membuka'));
  await p.evaluate(() => Promise.all([document.fonts.ready, ...document.getAnimations().map((a) => a.finished.catch(() => 0))])); return p;
};
const HP = { width: 390, height: 844 }; const LAPTOP = { width: 1440, height: 900 }; const temuan = []; const catat = (di, apa) => temuan.push(`${di.padEnd(24)} ${apa}`); let terendah = [99, '']; let dibaca = 0; const angka = [];
const TUGAS = []; const pilih = process.argv[2]?.split(','); // Sebagian layar saja: npm run uji:audit -- hari-ini,sesi
for (const n of Object.keys(LAYAR).filter((n) => !pilih || pilih.includes(n))) {
  for (const [v, t] of [[HP, 'light'], [HP, 'dark'], [LAPTOP, 'light'], [LAPTOP, 'dark']]) TUGAS.push(async () => { const p = await buka(n, { viewport: v, colorScheme: t }); const k = await kontras(p, ...(n === 'hari-ini' ? [130, 12] : [Math.round(v.height * 0.55), 5])); dibaca += k.n; if (k.min < terendah[0]) terendah = [k.min, `${n} ${v.width} ${t === 'dark' ? 'gelap' : 'terang'}`]; [...k.buruk, ...await p.evaluate(periksa)].forEach((m) => catat(`${n} ${v.width} ${t === 'dark' ? 'gelap' : 'terang'}`, m)); await p.context().close(); });
  TUGAS.push(async () => { const p = await buka(n, { viewport: { width: 320, height: 568 } }); (await p.evaluate(meluap)).forEach((m) => catat(`${n} 320`, m)); await p.context().close(); });
  // Teks 200% di HP: pengaturan ukuran huruf browser, jadi rem ikut membesar.
  TUGAS.push(async () => { const p = await buka(n, { viewport: HP }, async (q) => { const c = await q.context().newCDPSession(q); await c.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } }); }); (await p.evaluate(meluap)).forEach((m) => catat(`${n} teks 200%`, m)); await p.context().close(); });
  // Semua kendali terjangkau Tab, berurutan, dan fokusnya terlihat.
  TUGAS.push(async () => {
    const p = await buka(n, { viewport: LAPTOP }); const jumlah = await p.evaluate(() => { const l = document.querySelector('dialog[open]') ?? document; return [...l.querySelectorAll('a[href],button:not(:disabled),input,select,textarea,summary')].filter((e) => e.checkVisibility()).length; });
    let kena = 0; let takTampak = 0; const batas = Math.min(jumlah, 60); await p.evaluate(() => (document.querySelector('dialog[open] h2') ?? document.querySelector('h1')).focus());
    const lihat = new Set();
    for (let i = 0; i < batas; i++) { await p.keyboard.press('Tab'); const r = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const g = (x) => x && (x.outlineStyle !== 'none' && parseFloat(x.outlineWidth) >= 2 || x.boxShadow !== 'none'); const induk = [e.nextElementSibling, e.parentElement, e.closest('.profil-bidang')].filter(Boolean).map((x) => getComputedStyle(x)); e.dataset.urut ??= Math.random(); return [e.dataset.urut, g(s) || induk.some(g), (e.ariaLabel ?? e.textContent ?? '').trim().slice(0, 30) || e.name || e.type]; }); if (r) { lihat.add(r[0]); if (!r[1]) { takTampak++; if (takTampak < 4) catat(`${n} keyboard`, `fokus tidak terlihat: ${r[2]}`); } } }
    kena = lihat.size; if (kena < Math.min(3, jumlah)) catat(`${n} keyboard`, `hanya ${kena} dari ${jumlah} terjangkau`); await p.context().close();
  });
}
for (const n of ['hari-ini', 'hari', 'sesi-isi', 'masuk']) TUGAS.push(async () => { const p = await buka(n, { viewport: { width: 740, height: 360 } }); (await p.evaluate(meluap)).forEach((m) => catat(`${n} mendatar`, m)); if (n === 'sesi-isi') { const r = await p.evaluate(() => { const i = document.querySelector('.gym-isi').getBoundingClientRect(); const t = document.querySelector('.gym-kendali .tombol').getBoundingClientRect(); return [Math.round(i.height), t.bottom <= innerHeight]; }); if (r[0] < 120 || !r[1]) catat('sesi-isi mendatar', `isi setinggi ${r[0]} px, tombol ${r[1] ? '' : 'tidak '}terlihat`); } await p.context().close(); });
const selesai = []; const kerja = TUGAS.slice();
await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = kerja.shift()); ) await f().then(() => selesai.push(1), (e) => catat('galat', String(e.message).split('\n')[0].slice(0, 160))); }));

// Kecepatan diukur sendirian, dengan prosesor diperlambat 4× supaya mendekati HP.
const lambat = async (n, v = HP) => { const p = await buka(n, { viewport: v }); const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); return p; };
const sampaiTampil = (p, f, a) => p.evaluate(async ([isi, arg]) => { const t = performance.now(); new Function('a', isi)(arg); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); return Math.round(performance.now() - t); }, [f, a]);
const tengah = async (f) => { const x = []; for (let i = 0; i < 5; i++) x.push(await f(i)); return x.sort((a, b) => a - b)[2]; };
const KETIK = "const e=document.querySelector(a[0]);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,a[1]);e.dispatchEvent(new Event('input',{bubbles:true}))";
{ const p = await lambat('rencana'); angka.push(['buka lembar hari', await tengah(async (i) => { const ms = await sampaiTampil(p, `location.hash='#/rencana/2027-0'+a`, `${5 + (i % 4)}-1${i}`); return ms; })]); await p.keyboard.press('Escape'); await p.waitForTimeout(300); angka.push(['cari di rencana', await tengah((i) => sampaiTampil(p, KETIK, ['input[type=search]', ['l', 'lo', 'lon', 'long', ''][i]]))]); await p.context().close(); }
{ const p = await lambat('hari-ini'); angka.push(['geser profil', await tengah((i) => sampaiTampil(p, KETIK, ['.profil-geser', String(5 + i * 7)]))]); angka.push(['centang', await tengah(() => sampaiTampil(p, "document.querySelector('.centang input').click()"))]); await p.context().close(); }
{ const p = await lambat('sesi-barbel'); await p.locator('.barbel canvas').waitFor(); angka.push(['tambah beban barbel', await tengah(() => sampaiTampil(p, "document.querySelector('.setelan button:last-child').click()"))]); await p.context().close(); }
{ const p = await lambat('sesi-isi'); angka.push(['tambah beban', await tengah(() => sampaiTampil(p, "document.querySelector('.setelan button:last-child').click()"))]); await p.context().close(); }
await Promise.all(PERAMBAN.map((b) => b.close())); await server.close();
const ringkas = new Map(); for (const t of temuan) { const [di, apa] = [t.slice(0, 24).trim(), t.slice(25)]; (ringkas.get(apa) ?? ringkas.set(apa, []).get(apa)).push(di); }
console.log(`${selesai.length} dari ${TUGAS.length} pemeriksaan selesai, kontras teks terendah ${terendah[0].toFixed(2)}:1 (${terendah[1]}) dari ${dibaca} tulisan`);
console.log(`waktu sampai tampil, prosesor 4× lebih lambat: ${angka.map(([n, ms]) => `${n} ${ms} ms`).join(', ')}`);
for (const [apa, di] of ringkas) console.log(`- ${apa}  (${di.length}: ${di.slice(0, 4).join(', ')})`);
console.log(ringkas.size ? `${ringkas.size} temuan` : 'tidak ada temuan'); process.exit(ringkas.size ? 1 : 0);
