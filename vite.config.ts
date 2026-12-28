import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/tmdb': {
        target: 'https://api.themoviedb.org/3',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/tmdb/, ''),
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@services': path.resolve(__dirname, './src/services'),
      '@contexts': path.resolve(__dirname, './src/contexts'),
      '@types': path.resolve(__dirname, './src/types'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@assets': path.resolve(__dirname, './src/assets'),
      '@layouts': path.resolve(__dirname, './src/layouts'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // Core React runtime
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router/') ||
              id.includes('/react-router-dom/') ||
              id.includes('/scheduler/')
            ) {
              return 'vendor-react-core';
            }
            // Firebase sub-modules
            if (id.includes('/@firebase/firestore') || id.includes('/firebase/firestore')) {
              return 'vendor-firebase-firestore';
            }
            if (id.includes('/@firebase/auth') || id.includes('/firebase/auth')) {
              return 'vendor-firebase-auth';
            }
            if (id.includes('/firebase/') || id.includes('/@firebase/')) {
              return 'vendor-firebase-core';
            }
            // Video / Media Player
            if (id.includes('video-element')) {
              return 'vendor-video-player';
            }
            // Animation & Motion
            if (id.includes('/framer-motion/')) {
              return 'vendor-motion';
            }
            // Icons
            if (id.includes('/react-icons/')) {
              return 'vendor-icons';
            }
            // HTTP & Network
            if (id.includes('/axios/')) {
              return 'vendor-axios';
            }
          }
        },
      },
    },
  },
})
