import { defineConfig } from "vite";

/** Banc d'essai des scènes, sans Next ni base : `npm run dev -w @p2/game`. */
export default defineConfig({
  root: "dev",
  server: { port: 5173, host: "127.0.0.1" },
  build: { outDir: "../dist-harness", emptyOutDir: true },
});
