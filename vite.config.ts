import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Warna hanya boleh tinggal di token.css, jadi manifest dan index.html membacanya dari sana.
function warnaToken(nama: string): string {
  const css = readFileSync(new URL('./src/gaya/token.css', import.meta.url), 'utf8');
  const cocok = css.match(new RegExp(`--${nama}:\\s*([^;]+);`));
  if (!cocok?.[1]) throw new Error(`Token --${nama} tidak ada di token.css`);
  return cocok[1].trim();
}

export default defineConfig(() => {
  const latar = warnaToken('latar');
  return {
    base: '/road-to-marathon/',
    plugins: [
      react(),
      {
        name: 'warna-dari-token',
        transformIndexHtml: (html: string) => html.replaceAll('%LATAR%', latar),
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
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    test: { include: ['tes/**/*.tes.ts'], environment: 'node' },
  };
});
