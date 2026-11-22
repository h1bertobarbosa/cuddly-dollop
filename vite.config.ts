import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

const mode = process.env.NODE_ENV ?? 'development'
const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: env.VITE_API_PROXY_TARGET
    ? {
        proxy: {
          '/api': {
            target: env.VITE_API_PROXY_TARGET,
            changeOrigin: true,
          },
        },
      }
    : undefined,
})
