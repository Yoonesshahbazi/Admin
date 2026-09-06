import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

export default defineConfig({
  plugins: [
    react(),
    svgr({
      include: '**/*.svg?react',
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
  },
  build: {
    cssMinify: false,
  },
  server: {
    // Listen on loopback + LAN so localhost and 127.0.0.1 both work on macOS.
    // Prefer http://127.0.0.1:5174 — Network IPs also work via the /api proxy.
    host: true,
    // Front occupies 5173; Admin local-dev is 5174.
    port: 5174,
    strictPort: true,
    /* Same-origin /api/v1 so httpOnly admin cookies (SameSite=Lax) are sent.
       Direct browser calls to :8000 look logged-in after POST /login, then 401 on GET. */
    proxy: {
      '/api': {
        target:
          process.env.DEV_API_TARGET ||
          (process.env.LOCAL_API === '0'
            ? 'https://coremega-api-staging-4929ecf2dd-coremega-api.apps.ir-central1.arvancaas.ir'
            : 'http://127.0.0.1:8000'),
        changeOrigin: true,
      },
      '/media': {
        target: 'https://coremega-media-staging.s3.ir-thr-at1.arvanstorage.ir',
        changeOrigin: true,
      },
    },
  },
})
