import { defineConfig, transformWithEsbuild } from 'vite';

// CRA used to inject PUBLIC_URL at build time; vite does not define `process`
// in the browser. Production matches the portfolio demo path; dev runs at the
// site root (same as CRA's unset PUBLIC_URL).
const publicUrl = (mode) => (mode === 'production' ? '/monorepo/demos/imagene-web/' : '');

export default defineConfig(({ mode }) => ({
  base: './',
  define: {
    'process.env.PUBLIC_URL': JSON.stringify(publicUrl(mode)),
  },
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!id.match(/src\/.*\.js$/)) return null;
        return transformWithEsbuild(code, id, {
          loader: 'jsx',
          jsx: 'transform',
          // This manual esbuild pass bypasses vite's define — apply it here
          // too, or store.js throws `process is not defined` at module init.
          define: { 'process.env.PUBLIC_URL': JSON.stringify(publicUrl(mode)) },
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
}));
