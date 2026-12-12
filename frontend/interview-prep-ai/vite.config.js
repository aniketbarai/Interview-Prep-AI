import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import compression from 'vite-plugin-compression2'

export default defineConfig({
  // Local dev: accept tunnel/preview hosts and proxy API calls to the backend
  // so the browser only ever talks to this origin (no CORS, no localhost calls
  // from the user's machine).
  server: {
    host: true,
    allowedHosts: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:5000", changeOrigin: true },
      "/uploads": { target: "http://127.0.0.1:5000", changeOrigin: true },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    visualizer({
      filename: 'dist/bundle-analysis.html',
      open: false,
      gzipSize: true,
      brotliSize: true,
      template: 'treemap',
    }),
    compression({
      algorithm: 'gzip',
      include: [/\.(js|css|html|svg)$/],
      threshold: 10240,
    }),
    compression({
      algorithm: 'brotliCompress',
      include: [/\.(js|css|html|svg)$/],
      threshold: 10240,
      compressionOptions: { level: 11 },
    }),
  ],
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    reportCompressedSize: true,
    chunkSizeWarningLimit: 700,
    minify: 'esbuild',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('react')) {
              return 'react-vendor';
            }
            if (id.includes('framer-motion')) {
              return 'motion-vendor';
            }
            if (id.includes('react-hot-toast') || id.includes('react-icons')) {
              return 'ui-vendor';
            }
            if (id.includes('react-markdown') || id.includes('remark-gfm') || id.includes('react-syntax-highlighter')) {
              return 'markdown-vendor';
            }
            return 'vendor';
          }
        },
      },
    },
  },
  esbuild: {
    drop: ['console', 'debugger'],
  },
})
