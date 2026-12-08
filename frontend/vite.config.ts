import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, '.', '')
  const apiTarget = environment.REPOPULSE_API_PROXY || 'http://localhost:8000'

  return {
    plugins: [react()],
    // The Architecture view is lazy-loaded; pre-bundle React Flow so the dev server never
    // re-optimizes and reloads mid-session when that chunk is first requested.
    optimizeDeps: { include: ['@xyflow/react'] },
    server: {
      port: 5174,
      proxy: {
        '/api': apiTarget,
        '/health': apiTarget,
      },
    },
    test: {
      exclude: [...configDefaults.exclude, 'e2e/**'],
    },
  }
})
