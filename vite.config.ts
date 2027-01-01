import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Warna hanya boleh tinggal di token.css, jadi manifest dan index.html membacanya dari sana.
function warnaToken(nama: string): [terang: string, gelap: string] {
  const css = readFileSync(new URL('./src/gaya/token.css', import.meta.url), 'utf8');
  const cocok = css.match(new RegExp(`--${nama}:\\s*light-dark\\(([^,]+),([^)]+)\\);`));
  if (!cocok) throw new Error(`Token --${nama} tidak ada di token.css`);
  return [cocok[1]!.trim(), cocok[2]!.trim()];
}

/** Menyajikan data-pribadi/ hanya di server dev laptop ini. Tidak aktif saat build, jadi isinya tidak bisa ikut tayang. */
const dataLokal: Plugin = {
  name: 'data-lokal',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/road-to-marathon/__lokal', (req, res) => {
      const nama = req.url?.slice(1) ?? '';
      const berkas = new URL(`./data-pribadi/${nama}`, import.meta.url);
      const boleh = ['seed.json', 'uji-rumus.json'].includes(nama) && existsSync(berkas);
      res.statusCode = boleh ? 200 : 404;
      res.setHeader('content-type', 'application/json');
      res.end(boleh ? readFileSync(berkas) : '{}');
    });
  },
};

export default defineConfig(() => {
  const [latar, latarGelap] = warnaToken('latar');
  return {
    base: '/road-to-marathon/',
    plugins: [
      react(),
      dataLokal,
      {
        name: 'warna-dari-token',
        transformIndexHtml: (html: string) => html.replaceAll('%LATAR%', latar).replaceAll('%LATAR_GELAP%', latarGelap),
      },
      VitePWA({
        registerType: 'prompt',
        manifest: {
          name: 'Road to Marathon 2027',
          short_name: 'Marathon 2027',
          description: 'Rencana lari dan gym setahun.',
          lang: 'id',
          start_url: './',
          scope: './',
          display: 'standalone',
          background_color: latar,
          theme_color: latar,
          icons: [
            { src: 'ikon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'ikon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'ikon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,bin}'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    test: { include: ['tes/**/*.tes.ts'], environment: 'node' },
  };
});
