import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                // Points Vite to your HTML entry points
                main: 'index.html',
                panel: 'panel.html',
                devtools: 'devtools.html'
            },
            output: {
                entryFileNames: '[name].js', // Keeps names simple for the manifest
            }
        }
    }
});