/**
 * Chargement unique, en production, de Class 6 (First School Leaving
 * Certificate) : toutes les matières du curriculum anglophone, avec leurs
 * épreuves blanches et leurs combats. Même chemin que loadCep, avec sa propre
 * marque au journal. À lancer une fois par le build, puis à retirer du build.
 */
import { FSLC_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, type PrismaClient } from "../src/index";
import { loadCep } from "./cep-au-deploiement";

export const VIA_CLASS6 = "deploiement-class6";
export const loadClass6 = (db: PrismaClient) => loadCep(db, FSLC_CHAPTERS, VIA_CLASS6, "Class 6 : préparation au FSLC, toutes les matières, avec les épreuves blanches");

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Class 6 : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadClass6(db);
    console.log(r === "deja-fait" ? "Class 6 : déjà chargé, rien à faire." : `Class 6 : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux et ${r.exercises} exercices publiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("class6-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
