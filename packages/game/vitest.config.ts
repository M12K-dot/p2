import { defineConfig } from "vitest/config";

/** Tests du modèle d'affichage (sans Phaser ni navigateur). Séparé du banc d'essai Vite, dont la racine est dev/. */
export default defineConfig({ test: { include: ["tests/**/*.test.ts"], environment: "node" } });
