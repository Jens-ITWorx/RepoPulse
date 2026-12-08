import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

// Exercise the compiled assets used by the application, including lazy routes.
await preview({
  root: fileURLToPath(new URL('..', import.meta.url)),
  configFile: false,
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:8001', '/health': 'http://127.0.0.1:8001' },
  },
})
