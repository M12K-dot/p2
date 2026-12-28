/**
 * Chargement unique, en production, des matières du secondaire écrites en
 * fiches : français, langues, histoire, géographie, citoyenneté, SVT,
 * informatique… Une classe à la fois, chacune avec sa marque au journal : coupé
 * en route, il reprend à la classe manquante. Que des chapitres nouveaux ; rien
 * de ce qui est en ligne n'est réécrit (mêmes règles que cep-au-deploiement.ts).
 * À lancer une fois par le build, après un point de restauration, puis à
 * retirer du build.
 */
import { SECONDAIRE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, type PrismaClient } from "../src/index";
import { loadCep } from "./cep-au-deploiement";

/** Toutes les classes du secondaire général, des deux sous-systèmes. */
export const CLASSES = ["SIXIEME", "CINQUIEME", "QUATRIEME", "TROISIEME", "SECONDE", "PREMIERE", "TERMINALE", "FORM_1", "FORM_2", "FORM_3", "FORM_4", "FORM_5", "LOWER_SIXTH", "UPPER_SIXTH"] as const;
export const viaSecondaire = (level: string) => `deploiement-secondaire-${level.toLowerCase()}`;
export async function loadSecondaire(db: PrismaClient, levels: readonly string[] = CLASSES) {
  const out = [];
  for (const level of levels) out.push([level, await loadCep(db, SECONDAIRE_CHAPTERS.filter((c) => c.level === level), viaSecondaire(level), "Matières du secondaire : leçons, jeux et combats")] as const);
  return out;
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Secondaire : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    for (const [level, r] of await loadSecondaire(db)) console.log(r === "deja-fait" ? `${level} : déjà chargé.` : `${level} : ${r.chapters} chapitres, ${r.lessons} leçons, ${r.games} jeux, ${r.exercises} exercices publiés.`);
  } finally {
    await db.$disconnect();
  }
}
if (process.argv[1]?.endsWith("secondaire-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
