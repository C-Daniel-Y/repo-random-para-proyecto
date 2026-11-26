import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  server: { proxy: { '/api': { target: process.env.CESFAM_API || 'http://127.0.0.1:8018', changeOrigin: false } } },
  preview: { proxy: { '/api': { target: process.env.CESFAM_API || 'http://127.0.0.1:8018', changeOrigin: false } } },
  plugins: [
    react(),
    tailwindcss(),
  ],
})
