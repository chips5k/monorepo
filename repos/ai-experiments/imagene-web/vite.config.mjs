import { defineConfig, transformWithEsbuild } from 'vite';

// No PUBLIC_URL define: the router basename is derived from the served URL
// in src/store.js, so one build works at /demos/imagene-web/ and
// /monorepo/demos/imagene-web/ alike.
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!id.match(/src\/.*\.js$/)) return null;
        return transformWithEsbuild(code, id, {
          loader: 'jsx',
          jsx: 'transform',
        });
      },
    },
  ],
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
