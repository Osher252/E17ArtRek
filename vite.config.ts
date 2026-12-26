import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), tailwind(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icon-192.png', 'apple-touch-icon.png'],
    // The app shell only: no map tiles, no recordings, no database answers.
    workbox: { globPatterns: ['**/*.{js,css,html,png}'], navigateFallback: '/index.html' },
    manifest: {
      name: 'Time Detectives', short_name: 'Detectives', description: 'A mock-up for the Walthamstow Art Trail', lang: 'en-GB',
      start_url: '/', display: 'standalone', orientation: 'portrait', background_color: '#f5ecd4', theme_color: '#1b2733',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
  })],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
