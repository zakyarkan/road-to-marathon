import { useId, type ReactNode } from 'react';
import { Ikon } from './Ikon.tsx';

/** Satu pilihan dari beberapa, memakai radio supaya tombol panah dan pembaca layar jalan sendiri. */
export function Pilihan<N extends string>({ nama, nilai, pilihan, ubah, tampilNama }: { nama: string; nilai: N; pilihan: readonly (readonly [N, string])[]; ubah: (n: N) => void; tampilNama?: boolean }) {
  const id = useId();
  return (
    <fieldset className="pilihan">
      <legend className={tampilNama ? 'redup kecil' : 'sr'}>{nama}</legend>
      {pilihan.map(([n, teks]) => (
        <label key={n}><input type="radio" name={id} checked={n === nilai} onChange={() => ubah(n)} /><span>{teks}</span></label>
      ))}
    </fieldset>
  );
}

export function Centang({ teks, lari, nilai, ubah, keterangan }: { teks: ReactNode; lari?: boolean; nilai: boolean; ubah: (n: boolean) => void; keterangan?: ReactNode }) {
  return (
    <label className={`centang ${lari ? 'untuk-lari' : ''}`}>
      <input type="checkbox" checked={nilai} onChange={(e) => ubah(e.target.checked)} />
      <span className="kotak"><Ikon nama="cek" ukuran={20} /></span>
      <span>{teks}{keterangan && <span className="redup kecil baris-bawah">{keterangan}</span>}</span>
    </label>
  );
}

export function Subnav({ nama, tujuan, aktif }: { nama: string; tujuan: [string, string][]; aktif: string }) {
  return (
    <nav className="subnav" aria-label={nama}>
      {tujuan.map(([ke, teks]) => <a key={ke} href={ke} aria-current={ke === aktif ? 'page' : undefined}>{teks}</a>)}
    </nav>
  );
}

export function Cari({ label, nilai, ubah }: { label: string; nilai: string; ubah: (t: string) => void }) {
  const id = useId();
  return (
    <div className="cari">
      <label htmlFor={id} className="sr">{label}</label>
      <Ikon nama="cari" ukuran={20} />
      <input id={id} type="search" value={nilai} placeholder={label} autoComplete="off" onChange={(e) => ubah(e.target.value)} />
    </div>
  );
}
export function Saring({ label, nilai, pilihan, ubah }: { label: string; nilai: string; pilihan: [string, string][]; ubah: (t: string) => void }) {
  const id = useId();
  return (
    <div className="saring">
      <label htmlFor={id} className="sr">{label}</label>
      <select id={id} value={nilai} onChange={(e) => ubah(e.target.value)}>{pilihan.map(([n, t]) => <option key={n} value={n}>{t}</option>)}</select>
    </div>
  );
}
/** Semua kata harus ada, urutannya bebas, huruf besar kecil tidak berpengaruh. */
export const cocok = (cari: string, ...teks: (string | null | undefined)[]) => {
  const t = teks.join(' ').toLowerCase();
  return cari.toLowerCase().split(/\s+/).every((k) => t.includes(k));
};

export interface Kolom { nama: string; kanan?: boolean; lari?: boolean }
/** Tabel yang di HP berubah menjadi daftar "nama: nilai", jadi tidak pernah perlu digeser ke samping. */
export function Tabel({ nama, kolom, baris, kini }: { nama: string; kolom: Kolom[]; baris: { kunci: string; sel: ReactNode[] }[]; kini?: string }) {
  return (
    <table className="tabel">
      <caption className="sr">{nama}</caption>
      <thead><tr>{kolom.map((k) => <th key={k.nama} scope="col" className={k.kanan ? 'kanan' : undefined}>{k.nama}</th>)}</tr></thead>
      <tbody>
        {baris.map((b) => (
          <tr key={b.kunci} data-kini={b.kunci === kini ? 'ya' : undefined}>
            {b.sel.map((s, i) => {
              const k = kolom[i]!;
              if (i === 0) return <th key={k.nama} scope="row">{s}</th>;
              const kosong = s === '' || s === null || s === undefined;
              return <td key={k.nama} data-nama={k.nama} className={`${k.kanan ? 'kanan' : ''} ${k.lari ? 'lari' : ''} ${kosong ? 'kosong' : ''}`}>{s}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Bagian({ judul, samping, children, id }: { judul: ReactNode; samping?: ReactNode; children: ReactNode; id?: string }) {
  const sendiri = useId();
  return (
    <section className="bagian" aria-labelledby={id ?? sendiri}>
      <div className="bagian-kepala"><h2 className="subjudul" id={id ?? sendiri} tabIndex={id ? -1 : undefined}>{judul}</h2>{samping && <span className="redup kecil">{samping}</span>}</div>
      {children}
    </section>
  );
}
export const Kosong = ({ children }: { children: ReactNode }) => <p className="keadaan-kosong redup">{children}</p>;
