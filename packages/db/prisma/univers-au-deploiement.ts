/**
 * Mise en ligne unique du tournoi et de La Classe Furtive : passe les migrations 19 et 20 (ajouts
 * seulement), écrit les fiches des 14 univers et des 210 modes, puis ouvre La Classe Furtive.
 * Ne fait rien hors production Vercel, ni si la marque est déjà au journal : un univers que
 * l'administration aurait refermé n'est jamais rouvert. À lancer une fois par le build, après
 * un point de restauration, puis à retirer du build.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createPrisma, type PrismaClient } from "../src/index";
import { publishUnivers, seedUnivers } from "./seed-univers";

const VIA = "deploiement-univers";
/** Une migration veut une connexion directe : chez Neon, la même adresse sans « -pooler ». */
const direct = (url: string) => { const u = new URL(url); u.hostname = u.hostname.replace("-pooler.", "."); return u.toString(); };

export async function loadUnivers(db: PrismaClient) {
  if (await db.auditLog.count({ where: { action: "universe.publish", metadata: { path: ["via"], equals: VIA } } })) return "deja-fait" as const;
  const made = await seedUnivers(db), open = await publishUnivers(db, "classe-furtive");
  await db.auditLog.create({ data: { action: "universe.publish", entityType: "universe", entityId: null, metadata: { via: VIA, ...made, open } } });
  return { ...made, open };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Univers : hors production Vercel, rien à faire.");
  const url = direct(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "");
  execFileSync("npx", ["prisma", "migrate", "deploy"], { cwd: fileURLToPath(new URL("..", import.meta.url)), env: { ...process.env, DIRECT_URL: url }, stdio: "inherit" });
  const db = createPrisma(url);
  try {
    const r = await loadUnivers(db);
    console.log(r === "deja-fait" ? "Univers : déjà en ligne, rien à faire." : `Univers : ${r.universes} univers, ${r.modes} modes, ${r.open} ouverts.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("univers-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
