import { defineConfig } from "prisma/config";

// DATABASE_URL : connexion applicative (pooler possible).
// DIRECT_URL   : connexion directe pour les migrations (Supabase : port 5432).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
