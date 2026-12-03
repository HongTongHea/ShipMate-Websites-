import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const DEV_API_TARGET = process.env.VITE_DEV_API_TARGET || 'https://shipmate-api.tonghear1111.workers.dev';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: DEV_API_TARGET,
        changeOrigin: true,
      },
      '/uploads': {
        target: DEV_API_TARGET,
        changeOrigin: true,
      },
    },
  },
});
