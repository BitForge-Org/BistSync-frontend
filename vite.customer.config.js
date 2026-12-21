import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const buildId = Date.now().toString(36);

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist-customer',
    emptyOutDir: true,
    rollupOptions: {
      input: 'customer.html',
      output: {
        entryFileNames: `assets/[name]-[hash]-${buildId}.js`,
        chunkFileNames: `assets/[name]-[hash]-${buildId}.js`,
        assetFileNames: `assets/[name]-[hash]-${buildId}.[ext]`,
      },
    },
  },
});
