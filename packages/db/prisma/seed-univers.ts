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
  "academie-des-sceaux": "The Academy of Seals",
  "academie-des-sceaux/exorcisme": "Exorcism", "academie-des-sceaux/tournoi-des-ecoles": "Tournament of Schools", "academie-des-sceaux/missions-d-exorcisme": "Exorcism Missions", "academie-des-sceaux/techniques-maudites": "Cursed Techniques", "academie-des-sceaux/domaine-absolu": "Absolute Domain",
  "academie-des-sceaux/combat-des-fleaux": "Battle of the Plagues", "academie-des-sceaux/reliques-maudites": "Cursed Relics", "academie-des-sceaux/eclair-noir": "Black Lightning", "academie-des-sceaux/transfiguration": "Transfiguration", "academie-des-sceaux/la-nuit-des-breches": "The Night of Breaches",
  "academie-des-sceaux/echange-entre-ecoles": "School Exchange", "academie-des-sceaux/entrainement-des-exorcistes": "Exorcist Training", "academie-des-sceaux/chasse-aux-fleaux": "Plague Hunt", "academie-des-sceaux/les-vingt-fragments": "The Twenty Fragments", "academie-des-sceaux/la-loi-des-barrieres": "The Law of Barriers",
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
