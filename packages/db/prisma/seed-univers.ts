/**
 * Fiches des 14 univers et des 210 modes. Idempotent : une fiche déjà en base n'est jamais
 * réécrite (l'administration a pu la renommer, la régler ou la couper). Tout arrive en
 * « brouillon » ; `publishUnivers` ouvre un univers et ses modes réellement construits.
 */
import { ENGINES, UNIVERSES } from "@p2/pedagogy";
import type { createPrisma, Prisma } from "../src/index";

type Db = ReturnType<typeof createPrisma>;
const EN: Record<string, string> = {
  "classe-furtive": "The Stealth Class",
  "classe-furtive/la-cible": "The Target", "classe-furtive/les-defenses": "The Shields", "classe-furtive/classe-contre-classe": "Class against Class",
  "classe-furtive/les-deux-camps": "The Two Camps", "classe-furtive/la-mission-secrete": "The Secret Mission", "classe-furtive/infiltration": "Break-in",
  "age-de-l-etincelle": "The Age of the Spark",
  "age-de-l-etincelle/la-renaissance": "The Rebirth", "age-de-l-etincelle/le-laboratoire": "The Laboratory", "age-de-l-etincelle/la-course-aux-ressources": "The Race for Resources",
  "age-de-l-etincelle/la-grande-expedition": "The Great Expedition", "age-de-l-etincelle/la-crise-energetique": "The Energy Crisis", "age-de-l-etincelle/la-guerre-des-inventions": "The War of Inventions",
  "age-de-l-etincelle/la-revolution-scientifique": "The Scientific Revolution", "age-de-l-etincelle/la-grande-invention": "The Great Invention", "age-de-l-etincelle/la-chaine-de-production": "The Production Line",
  "age-de-l-etincelle/le-commerce-des-civilisations": "The Trade of Civilisations", "age-de-l-etincelle/le-conseil-scientifique": "The Scientific Council", "age-de-l-etincelle/la-catastrophe": "The Catastrophe", "age-de-l-etincelle/l-industrialisation": "Industrialisation", "age-de-l-etincelle/le-marche-des-inventions": "The Market of Inventions", "age-de-l-etincelle/la-civilisation-ultime": "The Ultimate Civilisation",
};
export const REWARDS = { base: 15, win: 35, star: 10 };

export async function seedUnivers(db: Db) {
  let universes = 0, modes = 0;
  for (const [i, u] of UNIVERSES.entries()) {
    const had = await db.universe.findUnique({ where: { code: u.code }, select: { id: true } });
    const row = had ?? (await db.universe.create({ data: { code: u.code, name: u.name, nameEn: EN[u.code] ?? null, order: i + 1 }, select: { id: true } }));
    if (!had) universes++;
    const have = new Set((await db.playMode.findMany({ where: { universeId: row.id }, select: { code: true } })).map((m) => m.code));
    for (const [k, m] of u.modes.entries()) {
      if (have.has(m.code)) continue;
      await db.playMode.create({ data: { universeId: row.id, code: m.code, name: m.name, nameEn: EN[`${u.code}/${m.code}`] ?? null, families: m.families, rule: m.rule, order: k + 1 } });
      modes++;
    }
  }
  // une fiche créée avant que son nom anglais existe le reçoit ; un nom déjà saisi n'est jamais touché
  for (const [key, nameEn] of Object.entries(EN)) {
    const [u, code] = key.split("/") as [string, string?];
    if (code) await db.playMode.updateMany({ where: { code, nameEn: null, universe: { code: u } }, data: { nameEn } }); else await db.universe.updateMany({ where: { code: u, nameEn: null }, data: { nameEn } });
  }
  // un mode qui vient d'être construit reçoit sa première version de règles
  for (const [key, e] of Object.entries(ENGINES)) {
    const [u, code] = key.split("/") as [string, string], mode = await db.playMode.findFirstOrThrow({ where: { code, universe: { code: u } }, select: { id: true, _count: { select: { versions: true } } } });
    if (!mode._count.versions) await db.playModeVersion.create({ data: { modeId: mode.id, version: 1, rules: e.rules.parse({}) as Prisma.InputJsonValue, rewards: REWARDS, note: "Règles de départ" } });
  }
  return { universes, modes };
}

/** Ouvre un univers aux élèves : lui, et ses modes qui ont un moteur. */
export async function publishUnivers(db: Db, code: string) {
  const built = Object.keys(ENGINES).filter((k) => k.startsWith(`${code}/`)).map((k) => k.split("/")[1]!);
  if (!built.length) throw new Error(`Aucun mode construit dans ${code}.`);
  await db.universe.update({ where: { code }, data: { status: "PUBLISHED" } });
  return (await db.playMode.updateMany({ where: { universe: { code }, code: { in: built } }, data: { status: "PUBLISHED" } })).count;
}
