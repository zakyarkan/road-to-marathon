// Memeriksa situs yang sudah tayang: terbuka, bisa dipasang, jalan offline, dan pintu masuk Google-nya terbuka. Tidak pernah masuk ke akun siapa pun.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const ALAMAT = process.argv[2] ?? 'https://zakyarkan.github.io/road-to-marathon/';
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID' });
const p = await ctx.newPage();
const galat = [];
p.on('pageerror', (e) => galat.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') galat.push(m.text()); });
p.on('response', (r) => { if (r.status() >= 400) galat.push(`${r.status()} ${r.url()}`); });
let lulus = 0; const langkah = async (nama, kerja) => { try { const x = await kerja(); lulus++; console.log(`  lolos  ${nama}${x ? `: ${x}` : ''}`); } catch (e) { process.exitCode = 1; console.log(`  GAGAL  ${nama}\n     ${String(e.message).split('\n').slice(0, 6).join('\n     ')}`); } };
const masuk = p.getByRole('button', { name: 'Masuk dengan Google' });

await langkah('terbuka, dan tanpa login hanya ada pintu masuk', async () => {
  const r = await p.goto(ALAMAT); assert.equal(r.status(), 200); await masuk.waitFor({ timeout: 15000 });
  return (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 160);
});
await langkah('bisa dipasang', async () => {
  const c = await ctx.newCDPSession(p); await p.evaluate(() => navigator.serviceWorker.ready);
  const { installabilityErrors } = await c.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors.filter((e) => e.errorId !== 'in-incognito'), []);
  const { data, errors } = await c.send('Page.getAppManifest'); assert.deepEqual(errors, []); const m = JSON.parse(data);
  for (const i of m.icons) assert.equal((await ctx.request.get(new URL(i.src, new URL('manifest.webmanifest', ALAMAT)).href)).status(), 200, i.src);
  return `${m.name}, ${m.display}, ${m.icons.length} ikon`;
});
await langkah('jalan offline, termasuk alamat dalam dan peraga gerakan', async () => {
  const peraga = [...new Set([...(await (await ctx.request.get(ALAMAT + 'sw.js')).text()).matchAll(/assets\/(?:adegan|three|tubuh)[\w.-]+\.(?:js|bin)/g)].map((m) => m[0]))]; assert.equal(peraga.length, 3, `berkas peraga di service worker: ${peraga}`);
  await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await ctx.setOffline(true);
  await p.reload(); await masuk.waitFor(); await p.goto(ALAMAT + '#/gym/sesi'); await p.reload(); await masuk.waitFor();
  const ukuran = await p.evaluate((a) => Promise.all(a.map((u) => fetch(u).then((r) => r.arrayBuffer()).then((b) => b.byteLength))), peraga.map((n) => ALAMAT + n)); await ctx.setOffline(false); assert.ok(ukuran.every((n) => n > 10000), `ukuran ${ukuran}`);
});
await langkah('tidak ada galat di konsol', async () => assert.deepEqual(galat.filter((g) => !/ERR_INTERNET_DISCONNECTED/.test(g)), []));
await langkah('pintu Google terbuka untuk domain ini', async () => {
  await p.goto(ALAMAT); await p.reload(); await masuk.waitFor(); await p.waitForTimeout(1500);
  const [j] = await Promise.all([ctx.waitForEvent('page', { timeout: 15000 }), masuk.click()]);
  await j.waitForURL(/accounts\.google\.com/, { timeout: 20000 }); const di = new URL(j.url()).host; await j.close();
  return di;
});
await langkah('isinya sama dengan build di sini', async () => {
  if (!fs.existsSync('dist/index.html')) return 'dilewati, belum ada dist/';
  // Sidik di nama berkas berbeda antara Windows dan Linux, jadi yang dibandingkan isinya, tanpa nama itu.
  const polos = (t) => t.replace(/([A-Za-z][\w.]*)-[\w-]{8}\.(js|css|bin)/g, '$1.$2'); const jenis = (n) => polos(n.split('/').pop());
  const situs = [...(await (await ctx.request.get(ALAMAT + 'sw.js')).text()).matchAll(/assets\/[\w.-]+\.(?:js|css|bin)/g)].map((m) => m[0]); const sini = fs.readdirSync('dist/assets').filter((n) => /\.(js|css|bin)$/.test(n));
  assert.deepEqual(situs.map(jenis).sort(), sini.map(jenis).sort());
  for (const n of sini) { const r = await ctx.request.get(ALAMAT + situs.find((x) => jenis(x) === jenis(n))); const sama = n.endsWith('.bin') ? (await r.body()).equals(fs.readFileSync(`dist/assets/${n}`)) : polos(await r.text()) === polos(fs.readFileSync(`dist/assets/${n}`, 'utf8')); assert.ok(sama, `${n} berbeda. Sudah dibangun dari commit yang tayang?`); }
  return `${sini.length} berkas`;
});
console.log(`${lulus} dari 6 lolos`); await b.close();
