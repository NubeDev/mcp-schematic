import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Tauri expects a fixed port; fail if it's already in use rather than picking another.
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 1450,
    strictPort: true,
    watch: {
      ignored: ['**/backend/**', '**/src-tauri/**', '**/target/**', '**/*.json'],
    },
  },
})
