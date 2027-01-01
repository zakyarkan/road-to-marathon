import { useEffect, useId, useRef, useState } from 'react';
import { angka } from '../inti/angka.ts';
import { bacaDurasi, formatDurasi } from '../inti/waktu.ts';

type Jenis = 'angka' | 'durasi' | 'teks' | 'panjang' | 'tanggal';
interface Props<N extends string | number> {
  label: string; nilai: N | undefined; jenis: Jenis; simpan: (nilai: N | undefined) => void;
  contoh?: string; desimal?: number; min?: number; maks?: number; lebar?: boolean; labelTersembunyi?: boolean; keterangan?: string;
}
const TUNDA = 700;

/**
 * Tersimpan sendiri setelah jeda singkat, saat pindah isian, dan saat layar ditinggalkan.
 * Beri `key` berisi tanggal atau minggunya, supaya ketikan yang belum tersimpan tidak pernah jatuh ke hari lain.
 */
export function Isian<N extends string | number>({ label, nilai, jenis, simpan, contoh, desimal = 0, min, maks, lebar, labelTersembunyi, keterangan }: Props<N>) {
  const id = useId();
  const keTeks = (n: N | undefined) => (n === undefined || n === null ? '' : jenis === 'durasi' ? formatDurasi(n as number) : jenis === 'angka' ? angka(n as number, desimal).replaceAll('.', '') : String(n));
  const [teks, setTeks] = useState(() => keTeks(nilai));
  const [galat, setGalat] = useState('');
  const kotor = useRef(false);
  const jam = useRef<ReturnType<typeof setTimeout>>(undefined);

  const baca = (t: string): { nilai: N | undefined } | { galat: string } => {
    const s = t.trim();
    if (!s) return { nilai: undefined };
    if (jenis === 'durasi') { const d = bacaDurasi(s); return d === null ? { galat: 'Tulis seperti 42:30, 1:15:30, atau 42,5 menit.' } : { nilai: d as N }; }
    if (jenis !== 'angka') return { nilai: s as N };
    const x = Number(s.replace(',', '.'));
    if (!/^\d+(?:[.,]\d+)?$/.test(s)) return { galat: 'Isi dengan angka.' };
    if ((min !== undefined && x < min) || (maks !== undefined && x > maks)) return { galat: `Isi antara ${angka(min ?? 0)} dan ${angka(maks!)}.` };
    return { nilai: (desimal ? x : Math.round(x)) as N };
  };
  const tuntaskan = (selesai: boolean) => {
    clearTimeout(jam.current);
    if (!kotor.current) return;
    const h = baca(teks);
    // Selagi mengetik, "42:3" belum tentu salah. Galat baru ditunjukkan saat isian ditinggalkan.
    if ('galat' in h) { if (selesai) setGalat(h.galat); return; }
    kotor.current = false;
    if (h.nilai !== nilai) simpan(h.nilai);
    if (selesai && jenis !== 'panjang') setTeks(keTeks(h.nilai));
  };
  const terbaru = useRef(tuntaskan);
  useEffect(() => { terbaru.current = tuntaskan; });
  useEffect(() => {
    const pergi = () => terbaru.current(false);
    addEventListener('pagehide', pergi); document.addEventListener('visibilitychange', pergi);
    return () => { removeEventListener('pagehide', pergi); document.removeEventListener('visibilitychange', pergi); pergi(); };
  }, []);
  // Perubahan dari perangkat lain masuk, kecuali kamu sedang mengetik di isian ini.
  const [nilaiLalu, setNilaiLalu] = useState(nilai);
  if (nilai !== nilaiLalu) { setNilaiLalu(nilai); if (!kotor.current) { setTeks(keTeks(nilai)); setGalat(''); } }

  const ubah = (t: string) => {
    setTeks(t); setGalat(''); kotor.current = true;
    clearTimeout(jam.current); jam.current = setTimeout(() => terbaru.current(false), TUNDA);
  };
  const bersama = {
    id, value: teks, placeholder: contoh, 'aria-invalid': galat ? true : undefined, 'aria-describedby': galat || keterangan ? `${id}-k` : undefined,
    onBlur: () => tuntaskan(true),
  } as const;
  return (
    <div className={lebar ? 'lebar' : undefined}>
      <label htmlFor={id} className={labelTersembunyi ? 'sr' : undefined}>{label}</label>
      {jenis === 'panjang'
        ? <textarea {...bersama} onChange={(e) => ubah(e.target.value)} onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' }) /* Browser hanya memastikan kursornya terlihat, jadi sisanya bisa tertinggal di balik bilah bawah. */} />
        : <input {...bersama} type={jenis === 'tanggal' ? 'date' : 'text'} className={jenis === 'teks' || jenis === 'tanggal' ? 'kata' : undefined} autoComplete="off" enterKeyHint="done"
            inputMode={jenis === 'angka' ? (desimal ? 'decimal' : 'numeric') : undefined}
            onChange={(e) => ubah(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />}
      {(galat || keterangan) && <p id={`${id}-k`} className={galat ? 'isian-galat' : 'redup kecil'} role={galat ? 'alert' : undefined}>{galat || keterangan}</p>}
    </div>
  );
}
