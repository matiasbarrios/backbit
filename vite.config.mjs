import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';


export default defineConfig({
    root: resolve('src/renderer'),
    // tinyjs serves the build from file://, so asset paths must be relative
    base: './',
    publicDir: false,
    resolve: {
        alias: {
            '@renderer': resolve('src/renderer'),
        },
    },
    plugins: [react()],
    server: {
        host: '127.0.0.1',
        port: 3010,
        strictPort: true,
    },
    build: {
        outDir: resolve('out/www'),
        emptyOutDir: true,
    },
});
