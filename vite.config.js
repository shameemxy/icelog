import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite' // REQUIRED IMPORT
import apiPlugin from './dev/api-plugin.js'

export default defineConfig({
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [
    apiPlugin(),
    react(),
    tailwindcss(), // REQUIRED PLUGIN
    VitePWA({
      registerType: 'autoUpdate',
      // The service worker must never answer API requests with the app shell
      workbox: { navigateFallbackDenylist: [/^\/api\//] },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'icelog',
        short_name: 'icelog',
        description: 'Food, water, sleep and training on one dial',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  build: {
    cssMinify: true // You can re-enable this now that Tailwind is properly integrated
  }
})