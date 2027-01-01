// Bentuk data. Isinya sendiri tidak pernah ada di repo: datang dari seed.json lewat layar impor.

export type JenisHari =
  | 'Gym' | 'Easy' | 'Istirahat' | 'Rumah' | 'Long run' | 'Kualitas' | 'Tes' | 'Jalan' | 'Race';
export type ZonaPace = 'easy' | 'long' | 'marathon' | 'tempo' | 'interval';
export type NamaZonaHR = 'pemulihan' | ZonaPace;
export type SesiGym = 'Kaki' | 'Dorong' | 'Tarik' | 'Rumah';

export interface HariRencana {
  tanggal: string;
  jenis: JenisHari;
  sesi: string;
  km: number | null;
  /** Ada sesi lari/jalan dan ada sesi gym pada hari itu. */
  lari: boolean;
  gym: boolean;
  detail: string;
  /** Satu gerakan per baris teks, persis seperti di spreadsheet. */
  gerakan: string;
  /** Nama zona, atau teks apa adanya kalau bukan rumus. */
  zonaPace: string | null;
  zonaHR: string | null;
  info: string;
  minggu: number;
  fase: string;
}

export interface BarisLog {
  tanggal: string;
  gerakan: string;
  sesi: SesiGym;
  target: string;
  badan: boolean;
  alat: string;
}

export interface BarisProgram { sesi: string; gerakan: string; alat: string; target: string; bebanAwal: string }
export interface TahapProgram { judul: string; keterangan: string; tabel: BarisProgram[]; catatan: string }
export interface Program {
  judul: string;
  pengantar: string;
  pembagian: { hari: string; sesi: string; tempat: string; otot: string; alasan: string }[];
  aturan: string[];
  tahap: TahapProgram[];
  rabuGym: { judul: string; keterangan: string; tabel: BarisProgram[] };
  alatRumah: { judul: string; butir: string[] };
}

export interface GerakanKamus {
  gerakan: string; otot: string; alat: string; bebanAwal: string; cara: string; pengganti: string; diRumah: string;
}

export interface Makan {
  judul: string;
  pengantar: string;
  bawaan: { tinggi: number; umur: number; faktorAktivitas: number };
  keterangan: Record<'berat' | 'umur' | 'faktorAktivitas' | 'bmi' | 'beratMinimal' | 'targetBerat', string>;
  fase: { fase: string; surplus: number }[];
  catatanKebutuhan: string;
  catatanTimbangan: string;
  judulMenu: string;
  menu: { jam: string; makanan: string; kkal: number; protein: number; karbo: number; lemak: number }[];
  catatanMenu: string;
  penambah: { nama: string; kkal: number }[];
  aturan: string[];
}

export interface MingguRencana { minggu: number; mulai: string; fokus: string; targetBerat: number; fase: string }

export interface TesLari { tanggal: string; nama: string; km: number; hasilDetik: number | null }
export interface TesAerobik { tanggal: string | null; keterangan: string; paceDetik: number | null; hr: number | null }
export interface IsiPace {
  bawaan: { hrMaks: number; targetMarathonDetik: number };
  catatan: { pembuka: string; hrMaks: string; target: string; easy: string; format: string };
  tes: TesLari[];
  zona: { nama: string; rasa: string; porsi: string }[];
  judulAerobik: string;
  aerobik: TesAerobik[];
}

export interface Checkpoint { tanggal: string; tes: string; patokanDetik: number; kalauBelum: string }
export interface IsiRace {
  /** waktuDetik null = mengikuti target marathon di Pengaturan. */
  target: { nama: string; waktuDetik: number | null; arti: string }[];
  checkpoint: Checkpoint[];
  event: { tanggal: string; nama: string; pakaiUntuk: string; status: string; ikut: boolean; catatan: string }[];
  split: { segmen: string; km: number; gel: string; pikiran: string }[];
  checklist: { tugas: string; kapan: string; siap: boolean }[];
}

export interface IsiPanduan { judul: string; bagian: { judul: string; butir: { judul: string; isi: string }[] }[] }
export interface IsiAnalisis {
  judul: string;
  pengantar: string;
  temuan: { judul: string; isi: string }[];
  ukuran: string[];
  rekor: { jarak: string; km: number; detik: number; tanggal: string; catatan: string }[];
}

export interface AktivitasStrava {
  waktu: string; jenis: string; nama: string; km: number | null; detik: number | null;
  hr: number | null; hrMaks: number | null; elevasi: number | null; cadence: number | null;
  dihitung: boolean; catatan: string; link: string;
}

export interface KontrolPribadi {
  beratAwal: number; beratAkhir: number; jumlahTargetBerat: number;
  strava: number; stravaLari: number; stravaYa: number; stravaTidak: number; stravaKm: number; stravaHR: number;
  lari2025: number; km2025: number; lari2026: number; km2026: number;
}

export interface Seed {
  versi: string;
  kontrol: KontrolPribadi;
  /** Catatan yang sudah terisi di spreadsheet. Ditulis hanya kalau belum ada. */
  awal: { mingguan: Record<string, { berat: number }> };
  rencana: HariRencana[];
  logGym: BarisLog[];
  program: Program;
  kamus: GerakanKamus[];
  makan: Makan;
  mingguan: MingguRencana[];
  fokusBulan: string[];
  pace: IsiPace;
  race: IsiRace;
  panduan: IsiPanduan;
  analisis: IsiAnalisis;
  strava: AktivitasStrava[];
}

// ── Yang diisi pengguna ──────────────────────────────────────────────
/** `ganti` = nama gerakan yang benar-benar dikerjakan, kalau alatnya sedang dipakai orang. */
export interface CatatanGerakan { beban?: number; rep?: (number | null)[]; catatan?: string; ganti?: string }
export interface CatatanHari {
  lari?: boolean; gym?: boolean; km?: number; durasiDetik?: number;
  hr?: number; rpe?: number; nyeri?: number; catatan?: string;
  versiRabu?: 'rumah' | 'gym';
  /** Sesi gym lain yang dikerjakan di hari itu. */
  sesiPengganti?: SesiGym;
  ubah?: { sesi?: string; km?: number; detail?: string };
  gerakan?: Record<string, CatatanGerakan | undefined>;
}
export interface CatatanMinggu { berat?: number; hrIstirahat?: number; refleksi?: string }
export interface CatatanTes {
  lari: Record<string, number | undefined>;
  /** Kuncinya tanggal. Dua tes tambahan memakai kunci "tambahan-1" dan "tambahan-2" dengan tanggal sendiri. */
  aerobik: Record<string, { paceDetik?: number; hr?: number; tanggal?: string } | undefined>;
}
export interface CatatanRace { event: Record<string, boolean | undefined>; checklist: Record<string, boolean | undefined>; hasilMarathonDetik?: number }
export type Tema = 'sistem' | 'terang' | 'gelap';
export interface Pengaturan {
  tinggi: number; umur: number; faktorAktivitas: number; hrMaks: number; targetMarathonDetik: number;
  surplus?: Record<string, number | undefined>;
  tema?: Tema;
}
