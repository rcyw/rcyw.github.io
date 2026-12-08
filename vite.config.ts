import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Keep unkernel's import.meta.url asset references (unkernel.wasm, etc.) intact.
    exclude: ['unkernel'],
  },
  build: {
    target: 'es2022',
  },
});
