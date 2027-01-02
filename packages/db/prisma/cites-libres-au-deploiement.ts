/**
 * Mise en ligne unique de Les Cités Libres (univers 14) : complète les fiches (noms anglais, première
 * version des règles de ses quinze modes), puis ouvre cet univers et lui seul. Sa migration,
 * 20261228000014_cites_libres, doit être passée avant : elle ne fait qu'ajouter quatre tables.
 * Ne fait rien hors production Vercel, ni si la marque est déjà au journal : un univers que
 * l'administration aurait refermé n'est jamais rouvert. À lancer une fois par le build, après
 * un point de restauration, puis à retirer du build.
 */
import { createPrisma, type PrismaClient } from "../src/index";
import { publishUnivers, seedUnivers } from "./seed-univers";

const VIA = "deploiement-cites-libres", CODE = "cites-libres";
/** Une écriture longue veut une connexion directe : chez Neon, la même adresse sans « -pooler ». */
const direct = (url: string) => { const u = new URL(url); u.hostname = u.hostname.replace("-pooler.", "."); return u.toString(); };

export async function openCites(db: PrismaClient) {
  if (await db.auditLog.count({ where: { action: "universe.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait" as const;
  const made = await seedUnivers(db), open = await publishUnivers(db, CODE);
  await db.auditLog.create({ data: { action: "universe.publish", entityType: "universe", entityId: null, metadata: { via: VIA, ...made, open } } });
  return { ...made, open };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Les Cités Libres : hors production Vercel, rien à faire.");
  const db = createPrisma(direct(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? ""));
  try {
    const r = await openCites(db);
    console.log(r === "deja-fait" ? "Les Cités Libres : déjà en ligne, rien à faire." : `Les Cités Libres : ${r.open} modes ouverts, ${r.universes} univers et ${r.modes} fiches ajoutés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("cites-libres-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
