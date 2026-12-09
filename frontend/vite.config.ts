import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const API_TARGET = process.env.VITE_DEV_API_TARGET ?? 'http://127.0.0.1:3333'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/auth': API_TARGET,
      '/users': API_TARGET,
      '/resumes': API_TARGET,
      '/interviews': API_TARGET,
      '/history': API_TARGET,
      '/dashboard': API_TARGET,
      '/health': API_TARGET,
    },
  },
})
