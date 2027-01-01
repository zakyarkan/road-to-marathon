// Firestore tiruan untuk uji sinkron, karena emulator resminya butuh Java. SDK di browser tetap yang asli;
// yang ditiru hanya servernya: kanal Listen dan Write lewat WebChannel, mask per kolom, cap waktu server, dan aturan akses.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

/** Nama kolom bersarang dipisah titik; bagian yang tidak biasa diapit tanda `backtick`. */
export function pecahJalur(p) {
  const hasil = []; let kini = ''; let kutip = false;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (kutip && c === '\\') kini += p[++i]; else if (c === '`') kutip = !kutip; else if (c === '.' && !kutip) { hasil.push(kini); kini = ''; } else kini += c;
  }
  return [...hasil, kini];
}
const ambil = (f, [k, ...s]) => (s.length ? ambil(f?.[k]?.mapValue?.fields, s) : f?.[k]);
function pasang(f, [k, ...s], n) {
  if (!s.length) { if (n === undefined) delete f[k]; else f[k] = n; return; }
  if (!f[k]?.mapValue) { if (n === undefined) return; f[k] = { mapValue: { fields: {} } }; }
  pasang((f[k].mapValue.fields ??= {}), s, n);
}
export function keNilai(v) {
  if (!v) return undefined;
  if ('mapValue' in v) return keObjek(v.mapValue.fields); if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(keNilai); if ('nullValue' in v) return null;
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return Number(v.doubleValue); return Object.values(v)[0];
}
export const keObjek = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, keNilai(v)]));
const dariNilai = (x) => x === null ? { nullValue: null } : Array.isArray(x) ? { arrayValue: { values: x.map(dariNilai) } } : typeof x === 'object' ? { mapValue: { fields: dariObjek(x) } } : typeof x === 'boolean' ? { booleanValue: x } : typeof x === 'number' ? (Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x }) : { stringValue: x };
const dariObjek = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, dariNilai(v)]));

export async function bukaTiruan({ boleh = () => true } = {}) {
  const dok = new Map(); const sesi = new Map(); const hitung = { baca: 0, tulis: 0, ditolak: 0 }; const diluar = new Set();
  let mikro = Date.now() * 1000; let aturan = boleh; let hidup = true;
  const waktu = () => { mikro = Math.max(mikro + 1, Date.now() * 1000); return mikro; };
  const iso = (us) => new Date(Math.floor(us / 1000)).toISOString().replace(/\d{3}Z$/, `${String(Math.floor(us / 1000) % 1000).padStart(3, '0')}${String(us % 1000).padStart(3, '0')}Z`);
  const keUs = (t) => { const m = /^(.*?)(?:\.(\d+))?Z$/.exec(t); return Date.parse(`${m[1]}Z`) * 1000 + Number((m[2] ?? '').padEnd(6, '0').slice(0, 6)); };
  const token = (us) => Buffer.from(String(us)).toString('base64');

  // ── WebChannel ──
  const kirim = (s, pesan) => { s.antre.push([++s.no, pesan]); dorong(s); };
  const bingkai = (x) => { const t = JSON.stringify(x); return `${t.length}\n${t}`; };
  const dorong = (s) => {
    if (!hidup || !s.belakang || !s.antre.length) return;
    const baru = s.antre.filter(([n]) => n > s.terkirim); if (!baru.length) return;
    s.terkirim = baru.at(-1)[0]; s.belakang.write(bingkai(baru));
    if (s.sekali) { const r = s.belakang; s.belakang = null; r.end(); }
  };
  const tutupSesi = (s) => { clearInterval(s.denyut); s.belakang?.end(); sesi.delete(s.id); };

  // ── Listen ──
  const cocok = (t, nama) => {
    if (t.daftar) return t.daftar.includes(nama) && dok.has(nama);
    const d = dok.get(nama); if (!d || !nama.startsWith(t.awalan) || nama.slice(t.awalan.length).includes('/')) return false;
    return t.saring.every(({ jalur, us }) => { const v = ambil(d.fields, jalur)?.timestampValue; return v && keUs(v) > us; });
  };
  const bentuk = (nama) => ({ name: nama, fields: dok.get(nama).fields, createTime: iso(dok.get(nama).dibuat), updateTime: iso(dok.get(nama).us) });
  const saringan = (w) => !w ? [] : w.compositeFilter ? w.compositeFilter.filters.flatMap(saringan) : w.fieldFilter?.op === 'GREATER_THAN' ? [{ jalur: pecahJalur(w.fieldFilter.field.fieldPath), us: keUs(w.fieldFilter.value.timestampValue) }] : (() => { throw new Error(`saringan belum ditiru: ${JSON.stringify(w)}`); })();
  const mintaListen = (s, m) => {
    if (m.removeTarget) { s.target.delete(m.removeTarget); kirim(s, [{ targetChange: { targetChangeType: 'REMOVE', targetIds: [m.removeTarget] } }]); return; }
    if (!m.addTarget) return;
    const a = m.addTarget; const id = a.targetId; const q = a.query?.structuredQuery;
    const t = a.documents ? { daftar: a.documents.documents } : { awalan: `${a.query.parent}/${q.from[0].collectionId}/`, saring: saringan(q.where) };
    const tempat = t.daftar?.[0] ?? t.awalan;
    if (!periksaAkses(s, tempat)) { kirim(s, [{ targetChange: { targetChangeType: 'REMOVE', targetIds: [id], cause: { code: 7, message: 'Missing or insufficient permissions.' } } }]); return; }
    t.ada = new Set(); s.target.set(id, t);
    kirim(s, [{ targetChange: { targetChangeType: 'ADD', targetIds: [id] } }]);
    const sejak = a.resumeToken ? Number(Buffer.from(a.resumeToken, 'base64').toString()) : 0; let n = 0;
    for (const nama of dok.keys()) if (cocok(t, nama)) { t.ada.add(nama); if (dok.get(nama).us > sejak) { n++; kirim(s, [{ documentChange: { document: bentuk(nama), targetIds: [id] } }]); } }
    if (t.daftar) for (const nama of t.daftar) if (!dok.has(nama)) kirim(s, [{ documentDelete: { document: nama, readTime: iso(mikro), removedTargetIds: [id] } }]);
    hitung.baca += Math.max(1, n); const us = waktu();
    kirim(s, [{ targetChange: { targetChangeType: 'CURRENT', targetIds: [id], resumeToken: token(us), readTime: iso(us) } }]);
    kirim(s, [{ targetChange: { targetChangeType: 'NO_CHANGE', targetIds: [], resumeToken: token(us), readTime: iso(us) } }]);
  };
  const siarkan = (nama) => {
    for (const s of sesi.values()) {
      if (s.jenis !== 'Listen') continue;
      const masuk = []; const pergi = [];
      for (const [id, t] of s.target) if (cocok(t, nama)) { t.ada.add(nama); masuk.push(id); } else if (t.ada.delete(nama)) pergi.push(id);
      if (!masuk.length && !pergi.length) continue;
      if (masuk.length) { hitung.baca++; kirim(s, [{ documentChange: { document: bentuk(nama), targetIds: masuk, removedTargetIds: pergi } }]); } else kirim(s, [{ documentRemove: { document: nama, removedTargetIds: pergi, readTime: iso(mikro) } }]);
      const us = waktu(); kirim(s, [{ targetChange: { targetChangeType: 'NO_CHANGE', targetIds: [], resumeToken: token(us), readTime: iso(us) } }]);
    }
  };

  // ── Write ──
  const periksaAkses = (s, nama) => {
    const jalur = nama.split('/documents/')[1] ?? ''; if (!jalur.startsWith('marathon/')) diluar.add(jalur);
    const ok = jalur.split('/')[0] === 'marathon' && jalur.split('/')[1] === s.auth?.sub && s.auth?.email_verified === true && aturan(s.auth, jalur);
    if (!ok) hitung.ditolak++; return ok;
  };
  const terapkan = (w, us) => {
    const nama = w.update?.name ?? w.delete; const lama = dok.get(nama);
    if (w.delete) { dok.delete(nama); return { nama, transformResults: [] }; }
    const f = w.updateMask ? structuredClone(lama?.fields ?? {}) : {};
    if (w.updateMask) for (const p of w.updateMask.fieldPaths ?? []) { const j = pecahJalur(p); pasang(f, j, structuredClone(ambil(w.update.fields, j))); } else Object.assign(f, structuredClone(w.update.fields ?? {}));
    const hasil = (w.updateTransforms ?? []).map((t) => { if (t.setToServerValue !== 'REQUEST_TIME') throw new Error('transform belum ditiru'); const v = { timestampValue: iso(us) }; pasang(f, pecahJalur(t.fieldPath), v); return v; });
    dok.set(nama, { fields: f, us, dibuat: lama?.dibuat ?? us }); hitung.tulis++;
    return { nama, transformResults: hasil };
  };
  const mintaWrite = (s, m) => {
    if (!m.writes) { kirim(s, [{ streamId: s.id, streamToken: token(0) }]); return; }
    if (!m.writes.every((w) => periksaAkses(s, w.update?.name ?? w.delete))) { kirim(s, [{ error: { code: 403, message: 'Missing or insufficient permissions.', status: 'PERMISSION_DENIED' } }]); return; }
    const us = waktu(); const r = m.writes.map((w) => terapkan(w, us));
    kirim(s, [{ streamToken: token(us), commitTime: iso(us), writeResults: r.map((x) => ({ updateTime: iso(us), ...(x.transformResults.length ? { transformResults: x.transformResults } : {}) })) }]);
    r.forEach((x) => siarkan(x.nama));
  };

  const terima = (s, isi) => {
    const p = new URLSearchParams(isi); const n = Number(p.get('count') ?? 0); const awal = Number(p.get('ofs') ?? 0);
    for (let i = 0; i < n; i++) {
      if (awal + i < s.diterima) continue; // Kiriman ulang dari browser tidak dikerjakan dua kali.
      s.diterima = awal + i + 1; const data = p.get(`req${i}___data__`); if (!data) continue;
      const m = JSON.parse(data); if (s.jenis === 'Listen') mintaListen(s, m); else mintaWrite(s, m);
    }
  };
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'); const asal = req.headers.origin;
    if (asal) { res.setHeader('access-control-allow-origin', asal); res.setHeader('access-control-allow-credentials', 'true'); res.setHeader('access-control-expose-headers', 'x-http-session-id, content-type'); }
    if (req.method === 'OPTIONS') { res.setHeader('access-control-allow-headers', req.headers['access-control-request-headers'] ?? '*'); res.setHeader('access-control-allow-methods', 'GET, POST'); res.writeHead(204).end(); return; }
    if (!hidup) { if (hidup === false) req.socket.destroy(); return; } // null = sinyal ada tapi mati: tidak pernah menjawab.
    const jenis = /Firestore\/(Listen|Write)\/channel/.exec(u.pathname)?.[1];
    if (!jenis) { console.error('belum ditiru:', req.method, u.pathname); res.writeHead(404).end(); return; }
    let isi = ''; for await (const c of req) isi += c;
    res.setHeader('content-type', 'text/plain; charset=utf-8'); res.setHeader('cache-control', 'no-store');
    let s = sesi.get(u.searchParams.get('SID'));
    if (u.searchParams.get('TYPE') === 'terminate') { if (s) tutupSesi(s); res.end(); return; }
    if (!u.searchParams.get('SID')) {
      const kepala = `${u.searchParams.get('$httpHeaders') ?? ''}\n${new URLSearchParams(isi).get('headers') ?? ''}`; const jwt = /authorization:\s*Bearer\s+(\S+)/i.exec(kepala)?.[1];
      s = { id: randomUUID(), jenis, no: 0, terkirim: 0, antre: [], target: new Map(), diterima: 0, belakang: null, auth: jwt ? JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()) : null };
      s.denyut = setInterval(() => { if (s.belakang && !s.sekali) kirim(s, ['noop']); }, 15000);
      sesi.set(s.id, s); res.setHeader('x-http-session-id', s.id); res.end(bingkai([[0, ['c', s.id, '', 8, 12, 30000]]])); terima(s, isi); return;
    }
    if (!s) { res.writeHead(400).end('Unknown SID'); return; }
    if (req.method === 'POST') { terima(s, isi); res.end(bingkai([s.belakang ? 1 : 0, s.terkirim, 0])); return; }
    const aid = Number(u.searchParams.get('AID') ?? 0); s.antre = s.antre.filter(([n]) => n > aid); s.terkirim = aid;
    if (s.belakang) s.belakang.end();
    s.belakang = res; s.sekali = u.searchParams.get('CI') === '1'; res.on('close', () => { if (s.belakang === res) s.belakang = null; });
    res.writeHead(200); if (!s.antre.length) kirim(s, ['noop']); else dorong(s);
  });
  await new Promise((f) => server.listen(0, '127.0.0.1', f));
  const nama = (j) => `projects/tiruan/databases/(default)/documents/${j}`;
  return {
    port: server.address().port, hitung, diluar,
    isi: (j) => (dok.has(nama(j)) ? keObjek(dok.get(nama(j)).fields) : undefined),
    semua: () => Object.fromEntries([...dok].map(([n, d]) => [n.split('/documents/')[1], keObjek(d.fields)])),
    /** Seolah perangkat lain yang menulis. */
    tulis(j, o) { const us = waktu(); terapkan({ update: { name: nama(j), fields: dariObjek(o) }, updateMask: { fieldPaths: Object.keys(o) }, updateTransforms: [{ fieldPath: 'diubah', setToServerValue: 'REQUEST_TIME' }] }, us); siarkan(nama(j)); },
    aturan(f) { aturan = f; for (const s of [...sesi.values()]) for (const [id, t] of s.target) if (!periksaAkses(s, t.daftar?.[0] ?? t.awalan)) { s.target.delete(id); kirim(s, [{ targetChange: { targetChangeType: 'REMOVE', targetIds: [id], cause: { code: 7, message: 'Missing or insufficient permissions.' } } }]); } },
    /** true = hidup, false = sambungan ditolak, null = tidak pernah menjawab. */
    hidup(x) { hidup = x; if (x !== true) for (const s of [...sesi.values()]) { if (x === false) s.belakang?.destroy(); clearInterval(s.denyut); sesi.delete(s.id); } },
    tutup: () => new Promise((f) => { for (const s of [...sesi.values()]) tutupSesi(s); server.closeAllConnections(); server.close(f); }),
  };
}
