import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
//
// `base` matches the GitHub Pages project sub-path so the built asset URLs
// resolve under https://alibowbow.github.io/lyricpl/. It is set for every
// command (build, dev and preview) so `npm run preview` serves the app at the
// same /lyricpl/ path the production build expects — otherwise preview would
// look for assets at the wrong path and render a blank page.
export default defineConfig({
  base: '/lyricpl/',
  plugins: [react()],
  build: {
    // The isolated, lazy Three.js vendor bundle is ~525 kB minified. It is not
    // part of the initial app payload, so keep warnings focused on regressions
    // beyond that known framework cost.
    chunkSizeWarningLimit: 550,
    // The WebGL runtime is lazy-loaded by ComeOverVisuals. Keep Three itself
    // in a stable vendor chunk so the procedural scene code can evolve without
    // invalidating the larger framework payload in browser caches.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three';
          return undefined;
        },
      },
    },
  },
});
