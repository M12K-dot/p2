/**
 * Chargement unique, en production, des cultures nationales du CM2. Même chemin
 * que loadCep (en relecture, puis publication d'un coup), avec sa propre marque
 * au journal. À lancer une fois par le build, puis à retirer du build.
 */
import { CEP_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, type PrismaClient } from "../src/index";
import { loadCep } from "./cep-au-deploiement";

export const VIA_CULTURES = "deploiement-cultures";
export const CULTURES_CHAPTERS = CEP_CHAPTERS.filter((c) => c.subject === "CULTURES_NATIONALES");
export const loadCultures = (db: PrismaClient) => loadCep(db, CULTURES_CHAPTERS, VIA_CULTURES, "CM2 : cultures nationales");

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Cultures : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadCultures(db);
    console.log(r === "deja-fait" ? "Cultures : déjà chargé, rien à faire." : `Cultures : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux et ${r.exercises} exercices publiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("cultures-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
