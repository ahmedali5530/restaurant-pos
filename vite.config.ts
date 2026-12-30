import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
import { visualizer } from 'rollup-plugin-visualizer'
import { VitePWA } from 'vite-plugin-pwa'
import { buildModuleDefineMap } from './src/lib/build-modules.resolve.ts'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // QR self-order page (order.html) calls /self-order/* on its own origin so
  // customers' phones only need to reach this web server.
  const gatewayTarget = env.SELF_ORDER_GATEWAY_URL || env.VITE_GATEWAY_URL || 'http://localhost:3142'
  const buildModuleDefines = buildModuleDefineMap(
    env.VITE_APP_MODULES,
    env.VITE_APP_MODULES_EXCLUDE,
  )

  return {
    // Worktree shares a read-only node_modules symlink; keep Vite's dep cache writable.
    cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
    define: {
      ...buildModuleDefines,
    },
    server: {
      port: 5173,
      strictPort: true,
      host: '127.0.0.1',
      proxy: {
        '/self-order': { target: gatewayTarget, changeOrigin: true },
        '/feedback/': { target: gatewayTarget, changeOrigin: true },
        '/customer-display-api': { target: gatewayTarget, changeOrigin: true },
        '/backup': { target: gatewayTarget, changeOrigin: true },
      },
      // QR ordering and kitchen screens are opened from phones / other PCs on
      // the LAN (and Tailscale). A fixed hostname list blocks those Host
      // headers with a plain-text 403 that the self-order page shows as
      // "Something went wrong" with nothing in the console.
      allowedHosts: true,
      // Gateway license heartbeat writes *.tmp under gateway/data; watching those
      // paths crashes Vite's FSWatcher (EINVAL) and takes down the dev server.
      watch: {
        ignored: ['**/gateway/data/**', '**/database/**'],
      },
    },
    preview: {
      proxy: {
        '/self-order': { target: gatewayTarget, changeOrigin: true },
        '/feedback/': { target: gatewayTarget, changeOrigin: true },
        '/customer-display-api': { target: gatewayTarget, changeOrigin: true },
        '/backup': { target: gatewayTarget, changeOrigin: true },
      },
    },
    plugins: [
      // Post-hook only: runs after Vite's proxy. If /self-order still reaches
      // here, the proxy missed and SPA fallback would return index.html (200).
      {
        name: 'posr-self-order-no-spa-fallback',
        configureServer(server) {
          return () => {
            server.middlewares.use((req, res, next) => {
              if (!req.url?.startsWith('/self-order') && !req.url?.startsWith('/feedback/')) return next()
              res.setHeader('Content-Type', 'application/json')
              res.statusCode = 502
              res.end(JSON.stringify({
                ok: false,
                error: 'Guest proxy did not reach the gateway. Is the gateway container running?',
                code: 'PROXY_MISS',
              }))
            })
          }
        },
        configurePreviewServer(server) {
          return () => {
            server.middlewares.use((req, res, next) => {
              if (!req.url?.startsWith('/self-order') && !req.url?.startsWith('/feedback/')) return next()
              res.setHeader('Content-Type', 'application/json')
              res.statusCode = 502
              res.end(JSON.stringify({
                ok: false,
                error: 'Guest proxy did not reach the gateway. Is the gateway container running?',
                code: 'PROXY_MISS',
              }))
            })
          }
        },
      },
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        strategies: 'generateSW',
        includeAssets: ['favicon-32.png', 'pwa-192.png', 'pwa-512.png', 'vite.svg'],
        manifest: {
          name: 'Restaurant POS',
          short_name: 'POS',
          description: 'Restaurant point of sale — works offline after first load',
          theme_color: '#1a1a1a',
          background_color: '#fdfdfd',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: 'pwa-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          navigateFallback: '/index.html',
          // The customer QR menu is a separate page; never serve the POS shell for it.
          navigateFallbackDenylist: [/^\/order\.html/, /^\/self-order\//, /^\/feedback\.html/, /^\/feedback\//],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,webp}'],
          globIgnores: ['**/stats.html'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith('/auth/') ||
                url.pathname.startsWith('/sync/') ||
                url.pathname.startsWith('/self-order/') ||
                url.pathname.startsWith('/feedback/') ||
                url.port === '3142' ||
                url.pathname.includes('/rpc'),
              handler: 'NetworkOnly',
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      visualizer({
        filename: './dist/stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
    ],
    resolve: {
      alias: { "@": path.resolve(__dirname, "./src") }
    },
    // Keep lodash CJS + @nivo on one optimized graph so named-export rewrites
    // (e.g. `import { r } from 'lodash/get'`) do not break after a partial cache refresh.
    optimizeDeps: {
      include: [
        "lodash",
        "lodash/get",
        "lodash/uniqueId",
        "@nivo/core",
        "@nivo/line",
        "@nivo/bar",
        "@nivo/pie",
        "@nivo/legends",
        "@nivo/theming",
        "@nivo/colors",
      ],
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          order: path.resolve(__dirname, 'order.html'),
          feedback: path.resolve(__dirname, 'feedback.html'),
        },
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (
              id.includes('/antd/') ||
              id.includes('\\antd\\') ||
              id.includes('@rc-component') ||
              id.includes('@ant-design')
            ) {
              return 'antd'
            }
            if (
              id.includes('/react-dom/') ||
              id.includes('\\react-dom\\') ||
              id.includes('/react/') ||
              id.includes('\\react\\')
            ) {
              // Only core react packages, not react-* siblings
              if (
                /node_modules[/\\]react[/\\]/.test(id) ||
                /node_modules[/\\]react-dom[/\\]/.test(id) ||
                /node_modules[/\\]scheduler[/\\]/.test(id)
              ) {
                return 'react-vendor'
              }
            }
          },
        },
      },
    },
  }
})
