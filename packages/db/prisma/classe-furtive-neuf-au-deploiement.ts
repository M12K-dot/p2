/**
 * Mise en ligne unique des neuf derniers modes de La Classe Furtive (univers 1) : complète leurs fiches
 * (noms anglais, première version de leurs règles), puis les ouvre, eux et eux seuls. Aucune migration.
 * Les six premiers modes et l'univers ne sont pas touchés : ce que l'administration aurait fermé reste fermé.
 * Ne fait rien hors production Vercel, ni si la marque est déjà au journal. À lancer une fois par le
 * build, après un point de restauration, puis à retirer du build.
 */
import { createPrisma, type PrismaClient } from "../src/index";
import { ENGINES } from "@p2/pedagogy";
import { seedUnivers } from "./seed-univers";

const VIA = "deploiement-classe-furtive-neuf", CODE = "classe-furtive";
export const NEUF = ["la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"] as const;
/** Une écriture longue veut une connexion directe : chez Neon, la même adresse sans « -pooler ». */
const direct = (url: string) => { const u = new URL(url); u.hostname = u.hostname.replace("-pooler.", "."); return u.toString(); };

export async function openNeuf(db: PrismaClient) {
  if (await db.auditLog.count({ where: { action: "universe.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait" as const;
  const missing = NEUF.filter((m) => !ENGINES[`${CODE}/${m}`]); if (missing.length) throw new Error(`Modes non construits : ${missing.join(", ")}.`);
  const made = await seedUnivers(db), { count: open } = await db.playMode.updateMany({ where: { universe: { code: CODE }, code: { in: [...NEUF] } }, data: { status: "PUBLISHED" } });
  await db.auditLog.create({ data: { action: "universe.publish", entityType: "universe", entityId: null, metadata: { via: VIA, ...made, open } } });
  return { ...made, open };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Classe Furtive, neuf modes : hors production Vercel, rien à faire.");
  const db = createPrisma(direct(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? ""));
  try {
    const r = await openNeuf(db);
    console.log(r === "deja-fait" ? "Classe Furtive, neuf modes : déjà en ligne, rien à faire." : `Classe Furtive : ${r.open} modes ouverts, ${r.universes} univers et ${r.modes} fiches ajoutés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("classe-furtive-neuf-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
