import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(() => ({
  plugins: [
    react(),
    // Custom Vite dev-server middleware: add a plugin with configureServer
    // {
    //   name: 'my-middleware',
    //   configureServer(server) {
    //     server.middlewares.use((req, res, next) => {
    //       // your middleware logic
    //       next()
    //     })
    //   },
    // },
  ],
  server: {
    port: 5173,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY || 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
}))
