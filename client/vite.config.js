import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = process.env.VITE_API_URL || env.VITE_API_URL

  if (mode === 'production') {
    let parsedApiUrl
    try {
      parsedApiUrl = new URL(apiUrl)
    } catch {
      throw new Error('VITE_API_URL must be a public HTTPS API URL ending in /api for production builds.')
    }

    if (
      parsedApiUrl.protocol !== 'https:' ||
      parsedApiUrl.pathname.replace(/\/$/, '') !== '/api' ||
      parsedApiUrl.username ||
      parsedApiUrl.password ||
      parsedApiUrl.search ||
      parsedApiUrl.hash ||
      ['localhost', '127.0.0.1', '[::1]'].includes(parsedApiUrl.hostname)
    ) {
      throw new Error('VITE_API_URL must be a public HTTPS API URL ending in /api for production builds.')
    }
  }

  return {
    plugins: [react()],
  }
})
