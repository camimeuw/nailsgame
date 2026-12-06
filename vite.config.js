import { defineConfig } from 'vite';

export default defineConfig({
    base: './', // funciona en cualquier carpeta o hosting
    build: { target: 'es2020', chunkSizeWarningLimit: 1500 }
});
