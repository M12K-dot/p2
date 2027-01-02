/**
 * Mise en ligne unique de L'Âge de l'Étincelle (univers 6) : passe la migration du monde partagé
 * (une table ajoutée, rien d'existant n'est touché), complète les fiches de ses quinze modes, puis
 * ouvre cet univers et lui seul. Ne fait rien hors production Vercel, ni si la marque est déjà au
 * journal : un univers que l'administration aurait refermé n'est jamais rouvert. À lancer une fois
 * par le build, après un point de restauration, puis à retirer du build.
 * Retour : fermer l'univers dans l'administration suffit ; pour défaire la table, `retours/20261228060000_monde_partage.sql`.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createPrisma, type PrismaClient } from "../src/index";
import { publishUnivers, seedUnivers } from "./seed-univers";

const VIA = "deploiement-etincelle", CODE = "age-de-l-etincelle";
/** Une migration veut une connexion directe : chez Neon, la même adresse sans « -pooler ». */
const direct = (url: string) => { const u = new URL(url); u.hostname = u.hostname.replace("-pooler.", "."); return u.toString(); };

export async function openEtincelle(db: PrismaClient) {
  if (await db.auditLog.count({ where: { action: "universe.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait" as const;
  const made = await seedUnivers(db), open = await publishUnivers(db, CODE);
  await db.auditLog.create({ data: { action: "universe.publish", entityType: "universe", entityId: null, metadata: { via: VIA, ...made, open } } });
  return { ...made, open };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Étincelle : hors production Vercel, rien à faire.");
  const url = direct(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "");
  execFileSync("npx", ["prisma", "migrate", "deploy"], { cwd: fileURLToPath(new URL("..", import.meta.url)), env: { ...process.env, DIRECT_URL: url }, stdio: "inherit" });
  const db = createPrisma(url);
  try {
    const r = await openEtincelle(db);
    console.log(r === "deja-fait" ? "Étincelle : déjà en ligne, rien à faire." : `Étincelle : ${r.open} modes ouverts, ${r.universes} univers et ${r.modes} fiches ajoutés.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("etincelle-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
