import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// En GitHub Pages la app vive en /nombre-del-repo/.
const base = process.env.BASE ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // La versión nueva entra al cerrar y abrir la app, nunca a mitad de una conversación.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      manifest: {
        name: 'Barrio: alemán para tu día a día', short_name: 'Barrio', lang: 'es',
        description: 'Aprende el alemán del parque, la escalera y la oficina hablando en voz alta.',
        start_url: base, scope: base, display: 'standalone', orientation: 'portrait',
        background_color: '#E6EDF5', theme_color: '#1F4E9E',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,wasm,svg,png}'],
        maximumFileSizeToCacheInBytes: 20e6,
        clientsClaim: true,
        runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/audio/'), handler: 'CacheFirst', options: { cacheName: 'voces' } }],
      },
    }),
  ],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  test: { include: ['tests/unit/**/*.test.ts'] },
})
