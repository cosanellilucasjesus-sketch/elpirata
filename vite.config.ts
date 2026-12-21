import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'favicon.ico',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'push-handlers.js',
        ],
        manifest: {
          id: '/',
          name: 'El Pirata CBA - Importaciones',
          short_name: 'El Pirata',
          description:
            'El Pirata CBA - Tienda importadora y exportadora de artículos de China: electrónica, herramientas, hogar, iluminación LED, moda y más.',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait-primary',
          theme_color: '#0284C7',
          background_color: '#F4F8FB',
          lang: 'es-AR',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          importScripts: ['/push-handlers.js'],
          globPatterns: ['**/*.{js,css,html,ico,svg,woff2}', 'pwa-*.png', 'apple-touch-icon.png'],
          globIgnores: [
            '**/AdminDashboard-*.js',
            '**/pdf-vendor-*.js',
            '**/charts-vendor-*.js',
            '**/ai-vendor-*.js',
            '**/CategoryDetailHeader-*.js',
            '**/pwa-maskable-*.png',
          ],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/__\/auth/, /^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.(?:webp|png|jpg|jpeg)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'storefront-assets-cache',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/.*\.(?:png|jpg|jpeg|webp|svg)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'external-images-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    build: {
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react/') || id.includes('/react-dom/')) {
              return 'react-vendor';
            }
            if (id.includes('/@firebase/firestore') || id.includes('/firebase/firestore')) {
              return 'firebase-firestore';
            }
            if (id.includes('/@firebase/auth') || id.includes('/firebase/auth')) {
              return 'firebase-auth';
            }
            if (id.includes('/@firebase/storage') || id.includes('/firebase/storage')) {
              return 'firebase-storage';
            }
            if (id.includes('/firebase/') || id.includes('/@firebase/')) {
              return 'firebase-core';
            }
            if (id.includes('lucide-react')) {
              return 'icons-vendor';
            }
            if (id.includes('/recharts/') || id.includes('/d3-')) {
              return 'charts-vendor';
            }
            if (id.includes('/@google/genai')) {
              return 'ai-vendor';
            }
            if (id.includes('/jspdf') || id.includes('/html2canvas') || id.includes('/qrcode')) {
              return 'pdf-vendor';
            }
            return undefined;
          },
        }, 
      },
    }, 
    chunkSizeWarningLimit: 1600,
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
