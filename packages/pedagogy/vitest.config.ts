import { defineConfig } from "vitest/config";
// Même délai que les essais du site : plusieurs essais parcourent des milliers d'exercices et dépassent 5 s quand la machine est chargée.
export default defineConfig({ test: { include: ["tests/**/*.test.ts"], testTimeout: 30000 } });
