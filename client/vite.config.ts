import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Docker环境中使用后端服务名，本地开发使用localhost
const backendUrl = process.env.DOCKER_ENV === 'true' 
  ? 'http://backend:5000' 
  : 'http://localhost:5000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: backendUrl,
        changeOrigin: true,
      }
    }
  }
})
