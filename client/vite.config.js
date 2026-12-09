import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiBaseUrl = process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL

  if (mode === 'production') {
    let apiUrl
    try {
      apiUrl = new URL(apiBaseUrl)
    } catch {
      throw new Error('VITE_API_BASE_URL must be a public HTTPS API URL ending in /api for production builds.')
    }

    if (
      apiUrl.protocol !== 'https:' ||
      apiUrl.pathname.replace(/\/$/, '') !== '/api' ||
      ['localhost', '127.0.0.1', '[::1]'].includes(apiUrl.hostname)
    ) {
      throw new Error('VITE_API_BASE_URL must be a public HTTPS API URL ending in /api for production builds.')
    }
  }

  return {
    plugins: [react()],
  }
})
