/**
 * Chargement unique, en production, des quatre dernières leçons de maths et de
 * sciences du CM2 : deux chapitres nouveaux. Même chemin que loadCep, avec sa
 * propre marque au journal. À lancer une fois par le build, puis à en retirer.
 */
import { CEP_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, type PrismaClient } from "../src/index";
import { loadCep } from "./cep-au-deploiement";

export const VIA_CM2_FIN = "deploiement-cm2-fin";
const SLUGS = ["jeux-cep-pour-aller-plus-loin-en-maths", "jeux-sci-l-electricite-et-le-sous-sol"];
export const CM2_FIN_CHAPTERS = CEP_CHAPTERS.filter((c) => SLUGS.includes(c.slug));
export const loadCm2Fin = async (db: PrismaClient) => {
  if (CM2_FIN_CHAPTERS.length !== SLUGS.length) throw new Error("CM2, fin : les deux chapitres attendus ne sont pas là.");
  return loadCep(db, CM2_FIN_CHAPTERS, VIA_CM2_FIN, "CM2 : les quatre dernières leçons de maths et de sciences");
};

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("CM2, fin : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadCm2Fin(db);
    console.log(r === "deja-fait" ? "CM2, fin : déjà chargé, rien à faire." : `CM2, fin : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux et ${r.exercises} exercices publiés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("cm2-fin-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
