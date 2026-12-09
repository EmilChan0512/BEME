import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const fromWebRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: process.env.NODE_ENV === 'production' ? '/BEME/' : '/',
  build: {
    rollupOptions: {
      input: {
        beme: fromWebRoot('./index.html'),
        tideline: fromWebRoot('./tideline/index.html'),
      },
    },
  },
  server: {
    port: 5173,
  },
});
