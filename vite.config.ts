import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-cuervos.png', 'logo-cuervos.svg'],
      manifest: {
        name: 'CuervosApp - Táctica & Sustituciones',
        short_name: 'CuervosApp',
        description: 'Pizarra táctica interactiva, sustituciones inteligentes y base de conocimiento para Cuervos Básquetbol',
        theme_color: '#0A0A0C',
        background_color: '#050505',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/logo-cuervos.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: '/logo-cuervos.png',
            sizes: '640x640',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/logo-cuervos.png',
            sizes: '640x640',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      }
    })
  ],
  server: {
    host: true,
    port: 3000
  }
});
