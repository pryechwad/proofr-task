import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5180,
    // Same-origin API in development so the HTTP-only session cookie just works.
    proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } },
  },
  preview: { port: 5181, proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
});
