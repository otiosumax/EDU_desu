import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Запросы same-origin: cookie-сессия и http.CrossOriginProtection требуют,
      // чтобы Origin браузера совпадал с Host. changeOrigin: true сломает POST.
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: false,
      },
    },
  },
})
