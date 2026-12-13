import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode, command, isPreview }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')
  const proxyTarget = env.DEV_API_TARGET

  return {
    plugins: [vue()],
    server: {
      // Keep the frontend origin identical to the backend's CLIENT_ORIGIN.
      port: 5173,
      strictPort: true,
      ...(command === 'serve' && !isPreview && proxyTarget ? {
        proxy: {
          '/api': {
            target: proxyTarget,
            changeOrigin: true,
            // Store upstream cookies on localhost; retain Secure/HttpOnly/SameSite.
            cookieDomainRewrite: '',
          },
          '/socket.io': {
            target: proxyTarget,
            changeOrigin: true,
            ws: true,
            cookieDomainRewrite: '',
          },
        },
      } : {}),
    },
  }
})
