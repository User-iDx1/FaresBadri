import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: {
      entry: resolve(process.cwd(), "src/main.tsx"),
      name: "FaresBadriEnhancements",
      formats: ["iife"],
      fileName: () => "react-enhancements.js"
    },
    rollupOptions: {
      output: { inlineDynamicImports: true }
    },
    sourcemap: false,
    minify: "esbuild"
  }
});
