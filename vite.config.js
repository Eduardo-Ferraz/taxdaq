import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rollupOptions: {
      input: "src/client.jsx",
      output: {
        entryFileNames: "assets/app.js",
        assetFileNames: "assets/[name][extname]",
      },
    },
    chunkSizeWarningLimit: 2400,
  },
});
