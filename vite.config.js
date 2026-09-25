import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// React plugin, relative base for sub-folder hosting, and a dev proxy that
// forwards /api calls to the Express server in server/ (port 4000).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    open: true,
    proxy: { '/api': 'http://localhost:4000' }
  }
});