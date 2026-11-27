import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:preview` makes a single self-contained HTML file that runs
// without the API (demo mode, edits saved in the browser only).
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "preview" ? [viteSingleFile()] : [])],
  define: { __DEMO__: JSON.stringify(mode === "preview") },
  build:
    mode === "preview"
      ? { outDir: "dist-preview", assetsInlineLimit: 100000000 }
      : { outDir: "dist" },
  server: {
    fs: { allow: [".."] },
    proxy: {
      "/api": {
        target: "https://infinity-automation.onrender.com",
        changeOrigin: true,
        secure: true,
      },
      "/uploads": {
        target: "https://infinity-automation.onrender.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
}));
