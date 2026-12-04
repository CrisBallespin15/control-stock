import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' hace que funcione igual en Vercel, en GitHub Pages (/control-stock/) o abriendo el build local.
export default defineConfig({
  plugins: [react()],
  base: './',
});
