import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 會把網站放在 /<repo>/ 子路徑下。
// CI 會傳入 BASE_PATH=/<repo>/；本機開發或其他靜態主機則使用相對路徑 './'。
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
})
