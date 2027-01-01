// Semua pemeriksaan. Yang tidak saling bergantung jalan bersamaan; cek:privasi menunggu dist/.
import { spawn } from 'node:child_process';

const jalankan = (nama) => new Promise((selesai) => {
  const mulai = Date.now();
  const p = spawn(`npm run --silent ${nama}`, { shell: true });
  let keluaran = '';
  p.stdout.on('data', (d) => (keluaran += d));
  p.stderr.on('data', (d) => (keluaran += d));
  p.on('close', (kode) => {
    console.log(`\n── ${nama}: ${kode === 0 ? 'lolos' : 'GAGAL'} (${((Date.now() - mulai) / 1000).toFixed(1)} dtk)\n${keluaran.trim()}`);
    selesai(kode === 0);
  });
});

const hasil = await Promise.all(['tipe', 'tes', 'cek:batas', 'bangun'].map(jalankan));
hasil.push(await jalankan('cek:privasi'));
process.exit(hasil.every(Boolean) ? 0 : 1);
