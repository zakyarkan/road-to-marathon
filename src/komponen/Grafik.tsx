import type { ReactNode } from 'react';
import { angka } from '../inti/angka.ts';

/** Skala dengan batas dan garis bantu yang enak dibaca. */
export function skala(min: number, maks: number, banyak = 4) {
  const kasar = (maks - min || 1) / banyak;
  const pangkat = 10 ** Math.floor(Math.log10(kasar));
  const langkah = [1, 2, 2.5, 5, 10].map((x) => x * pangkat).find((x) => x >= kasar)!;
  const bawah = Math.floor(min / langkah + 1e-9) * langkah; const atas = Math.ceil(maks / langkah - 1e-9) * langkah;
  const tik = Array.from({ length: Math.round((atas - bawah) / langkah) + 1 }, (_, i) => bawah + i * langkah);
  return { y: (n: number) => 100 - ((n - bawah) / (atas - bawah)) * 100, tik };
}
export const jalur = (t: (readonly [number, number])[]) => t.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('');
/** Titik bulat walau SVG-nya ditarik melebar: garis sepanjang nol dengan ujung bundar. */
export const titik = (t: (readonly [number, number])[]) => t.map(([x, y]) => `M${x.toFixed(2)},${y.toFixed(2)}h0`).join('');

export function Grafik({ ringkasan, skalaY, tikX, satuan = '', format = (n) => angka(n), kunci, children }: {
  ringkasan: string; skalaY: ReturnType<typeof skala>; tikX: { pos: number; teks: string }[]; satuan?: string; format?: (n: number) => string;
  kunci?: { kelas: string; teks: string }[]; children: ReactNode;
}) {
  return (
    <figure className="grafik">
      {kunci && <ul className="grafik-kunci" aria-hidden="true">{kunci.map((k) => <li key={k.teks}><i className={k.kelas} />{k.teks}</li>)}</ul>}
      <div className="grafik-bidang" aria-hidden="true">
        {skalaY.tik.map((n) => <span key={n} className="grafik-y" style={{ top: `${skalaY.y(n)}%` }}>{format(n)}{satuan && n === skalaY.tik.at(-1) ? ` ${satuan}` : ''}</span>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {skalaY.tik.map((n) => <path key={n} className="grafik-bantu" d={`M0,${skalaY.y(n)}H100`} />)}
          {children}
        </svg>
      </div>
      <div className="grafik-x" aria-hidden="true">{tikX.map((k) => <span key={k.teks + k.pos} style={{ left: `${k.pos}%` }}>{k.teks}</span>)}</div>
      <figcaption className="redup kecil">{ringkasan}</figcaption>
    </figure>
  );
}
