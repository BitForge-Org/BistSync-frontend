import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist-marketing',
    emptyOutDir: true,
    rollupOptions: {
      input: 'marketing.html',
    },
  },
});
