import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base:'/admin/' porque el backend sirve este build en /admin
export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
