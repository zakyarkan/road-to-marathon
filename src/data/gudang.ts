// Keadaan aplikasi di satu tempat. Layar membaca dari sini; penyimpanan sungguhannya ("belakang") bisa diganti.
import { useSyncExternalStore } from 'react';
import type { Seed } from '../inti/jenis.ts';
import { terapkanPerubahan, type KumpulanDok, type Nilai, type Perubahan } from './bentuk.ts';

export type Tahap = 'memuat' | 'keluar' | 'ditolak' | 'kosong' | 'siap';
export type Sinkron =
  | { jenis: 'tersinkron'; jam: string } | { jenis: 'menyimpan' } | { jenis: 'menyambung' }
  | { jenis: 'offline'; menunggu: number } | { jenis: 'ditolak' } | { jenis: 'galat'; pesan: string } | { jenis: 'contoh' };
export interface Keadaan {
  tahap: Tahap; isi: Seed | null; dok: KumpulanDok; sinkron: Sinkron; akun: string | null; pesan: string;
  /** Ada kalau versi baru aplikasi sudah terunduh. Memanggilnya memuat ulang halaman. */
  versiBaru: (() => void) | null;
}
export interface Belakang {
  tulis(id: string, perubahan: Perubahan[]): void;
  /** Menyambung lagi setelah server menolak atau kuota habis. */
  cobaLagi(): void;
  masuk(): Promise<void>;
  keluar(): Promise<void>;
  /** Menulis seluruh isi dari seed. Tidak pernah menyentuh catatan. */
  impor(seed: Seed, lapor: (selesai: number, total: number) => void): Promise<void>;
  /** Menulis catatan dari cadangan, kolom demi kolom. */
  pulihkan(dok: KumpulanDok): Promise<void>;
}

let keadaan: Keadaan = { tahap: 'memuat', isi: null, dok: {}, sinkron: { jenis: 'menyambung' }, akun: null, pesan: '', versiBaru: null };
let belakang: Belakang | null = null;
const pendengar = new Set<() => void>();

export const lihat = () => keadaan;
export function atur(ubah: Partial<Keadaan>) {
  keadaan = { ...keadaan, ...ubah };
  pendengar.forEach((f) => f());
}
export const pakaiBelakang = (b: Belakang) => { belakang = b; };
export const ambilBelakang = () => belakang;
const langgan = (f: () => void) => { pendengar.add(f); return () => { pendengar.delete(f); }; };
export const useKeadaan = () => useSyncExternalStore(langgan, lihat);

/** Layar berubah seketika; penyimpanan menyusul. */
export function simpanBanyak(id: string, perubahan: Perubahan[]) {
  atur({ dok: { ...keadaan.dok, [id]: terapkanPerubahan(keadaan.dok[id], perubahan) } });
  belakang?.tulis(id, perubahan);
}
export const simpan = (id: string, jalur: string[], nilai: Nilai) => simpanBanyak(id, [[jalur, nilai]]);
