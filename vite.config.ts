/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages: Seite liegt unter /<repo-name>/. Repo-Name hier anpassen, falls er abweicht.
const base = process.env.GITHUB_PAGES === 'true' ? '/histamin-app/' : '/';

// App-Stand (UTC), erscheint im Feedback, damit klar ist, welche Version gemeint ist.
const stand = new Date().toISOString().slice(0, 16).replace('T', ' ');

export default defineConfig({
  base,
  define: { __APP_STAND__: JSON.stringify(stand) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Histamin-App',
        short_name: 'Histamin',
        description: 'Verträglichkeit von Zutaten, Gerichten und Rezepten bei Histaminintoleranz',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#fafaf9',
        theme_color: '#0f766e',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // .wasm = Barcode-Scanner (ca. 1 MB), damit er auch offline funktioniert
        globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest,wasm}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Texterkennung für Kassenbons (tesseract.js) lädt Programm und Sprachdaten beim ersten Mal vom CDN
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'texterkennung',
              expiration: { maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
