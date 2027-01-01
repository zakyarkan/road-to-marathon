import { useRef, useState } from 'react';
import { POLA_ID, type Dok, type KumpulanDok } from '../data/bentuk.ts';
import { ambilBelakang, lihat } from '../data/gudang.ts';
import { hariIniJakarta } from '../inti/waktu.ts';

const JENIS = 'catatan-marathon';
/** Hanya dokumen catatan yang dikenal yang diterima; berkas lain ditolak sebelum apa pun ditulis. */
export function bacaCadangan(teks: string): KumpulanDok {
  const isi = JSON.parse(teks) as { jenis?: string; catatan?: Record<string, unknown> };
  if (isi.jenis !== JENIS || !isi.catatan || typeof isi.catatan !== 'object') throw new Error('bukan cadangan');
  const sah = Object.entries(isi.catatan).every(([id, d]) => POLA_ID.test(id) && !!d && typeof d === 'object' && !Array.isArray(d));
  if (!sah) throw new Error('bukan cadangan');
  return isi.catatan as Record<string, Dok>;
}

export function Cadangan() {
  const berkas = useRef<HTMLInputElement>(null);
  const [siap, setSiap] = useState<KumpulanDok | null>(null);
  const [pesan, setPesan] = useState<{ teks: string; buruk?: boolean } | null>(null);
  const unduh = () => {
    const catatan = Object.fromEntries(Object.entries(lihat().dok).map(([id, d]) => { const { diubah: _, ...isi } = d ?? {}; return [id, isi]; }));
    const url = URL.createObjectURL(new Blob([JSON.stringify({ jenis: JENIS, dibuat: new Date().toISOString(), catatan }, null, 1)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `catatan-marathon-${hariIniJakarta()}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setPesan({ teks: `${Object.keys(catatan).length} catatan diunduh.` });
  };
  const pilih = async (f: File | undefined) => {
    setPesan(null); setSiap(null);
    if (!f) return;
    try { setSiap(bacaCadangan(await f.text())); } catch { setPesan({ teks: 'Berkas ini bukan cadangan catatan. Pilih berkas yang diunduh dari halaman ini.', buruk: true }); }
  };
  const pulihkan = async () => {
    try { await ambilBelakang()?.pulihkan(siap!); setPesan({ teks: `${Object.keys(siap!).length} catatan dipulihkan.` }); setSiap(null); }
    catch { setPesan({ teks: 'Belum bisa dipulihkan. Coba lagi saat sudah tersambung.', buruk: true }); }
  };
  return (
    <div className="tumpuk">
      <p className="redup">Semua yang kamu isi, dalam satu berkas JSON.</p>
      <div className="berjajar">
        <button type="button" className="tombol tombol-garis" onClick={unduh}>Unduh cadangan</button>
        <button type="button" className="tombol tombol-garis" onClick={() => berkas.current?.click()}>Pulihkan dari berkas</button>
      </div>
      <input ref={berkas} type="file" accept="application/json,.json" hidden onChange={(e) => { void pilih(e.target.files?.[0]); e.target.value = ''; }} />
      {siap && (
        <div className="tumpuk">
          <p>{Object.keys(siap).length} catatan akan dipulihkan. Kolom yang ada di cadangan menimpa yang sekarang, kolom lain tetap.</p>
          <div className="berjajar"><button type="button" className="tombol" onClick={() => void pulihkan()}>Pulihkan {Object.keys(siap).length} catatan</button><button type="button" className="tombol tombol-garis" onClick={() => setSiap(null)}>Batal</button></div>
        </div>
      )}
      {pesan && <p role="status" className={pesan.buruk ? 'nada-bahaya' : undefined}>{pesan.teks}</p>}
    </div>
  );
}
