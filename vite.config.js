import dns from 'node:dns'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

dns.setDefaultResultOrder('ipv4first')

const PROD_ORIGIN = 'https://coremega.ir'
const useLiveApi = process.env.LOCAL_API === '0'

function rewriteProdCookiesForLocalhost(cookie) {
  return String(cookie)
    .replace(/;\s*Secure/gi, '')
    .replace(/;\s*Domain=[^;]*/gi, '');
}

function stripClientAuthorization(proxyReq) {
  proxyReq.removeHeader('authorization');
  proxyReq.removeHeader('Authorization');
}

/** Strip before Vite copies headers onto the upstream request. */
function stripIncomingApiAuth() {
  return {
    name: 'strip-incoming-api-auth',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (String(req.url || '').startsWith('/api')) {
          delete req.headers.authorization;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [
    stripIncomingApiAuth(),
    react(),
    svgr({
      include: '**/*.svg?react',
    }),
  ],
  define: {
    'import.meta.env.VITE_PROD_API_PROXY': JSON.stringify(
      useLiveApi ? 'true' : 'false',
    ),
  },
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
          (useLiveApi ? PROD_ORIGIN : 'http://127.0.0.1:8000'),
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq) => {
            stripClientAuthorization(proxyReq);
          });
          proxy.on('proxyRes', (proxyRes) => {
            const cookies = proxyRes.headers['set-cookie'];
            if (!Array.isArray(cookies) || !cookies.length) return;
            proxyRes.headers['set-cookie'] = cookies.map(
              rewriteProdCookiesForLocalhost,
            );
          });
        },
      },
      '/media': {
        target: useLiveApi
          ? PROD_ORIGIN
          : 'https://coremega-media-staging.s3.ir-thr-at1.arvanstorage.ir',
        changeOrigin: true,
      },
    },
  },
})
