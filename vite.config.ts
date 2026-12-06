import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const BASE = process.env.VITE_BASE || '/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: '芳梅 HSK 7–9 · Học Tiếng Trung Cao Cấp',
        short_name: '芳梅 HSK',
        description: 'Ứng dụng luyện thi và học tiếng Trung cao cấp HSK 7–9 toàn diện (Nghe, Đọc, Viết, Dịch, Nói, Giáo trình & Flashcard SRS) chuẩn iOS & PC.',
        theme_color: '#FFF8FA',
        background_color: '#FFF8FA',
        display: 'standalone',
        orientation: 'any',
        start_url: BASE,
        scope: BASE,
        lang: 'vi',
        icons: [
          {
            src: `${BASE}icons/icon-192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: `${BASE}icons/icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}'],
        globIgnores: ['**/pdfjs/**', '**/data/units/**', '**/data/vocab-search-index.json'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/data\/(units\/.*\.json|vocab-search-index\.json)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'hsk79-vocab-units',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 60,
              },
            },
          },
          {
            urlPattern: /\/pdfjs\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'hsk79-pdfjs-decoders',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 60,
              },
            },
          },
          {
            urlPattern: /\/media\/(exams|mascot)\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'hsk79-exam-images',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
});
