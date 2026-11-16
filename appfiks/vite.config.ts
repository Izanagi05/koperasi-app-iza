import react from '@vitejs/plugin-react'
// import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
// import { createMockHandler } from './server/mockApi.ts'

/** Mock BE (server/mockApi.ts) aktif otomatis di `npm run dev` pada prefix /api. */
// function mockApi(): Plugin {
//   return {
//     name: 'koperasi-mock-api',
//     apply: 'serve',
//     configureServer(server) {
//       server.middlewares.use('/api', createMockHandler())
//     },
//   }
// }

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  plugins: [
    react(),
    tailwindcss()
  ],
  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'noncrenated-addisyn-leptophyllous.ngrok-free.dev',
      '.ngrok-free.dev',
      'localhost',
      '127.0.0.1'
    ],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4080',
        changeOrigin: true,
        secure: false,
      },
      '/storage': {
        target: 'http://127.0.0.1:4080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: [
      'noncrenated-addisyn-leptophyllous.ngrok-free.dev',
      '.ngrok-free.dev',
      'localhost',
      '127.0.0.1'
    ],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4080',
        changeOrigin: true,
        secure: false,
      },
      '/storage': {
        target: 'http://127.0.0.1:4080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
