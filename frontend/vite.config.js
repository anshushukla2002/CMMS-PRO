import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    host: true, 
    port: 5173,
    allowedHosts: true, // Allow any IP
    proxy: {
      '/api': {
        target: 'http://localhost:5000', // Backend is always on "localhost" relative to the PC
        changeOrigin: true,
        secure: false, // This allows us to use self-signed certs without errors
      }
    }
  }
})