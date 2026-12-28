/**
 * Fiches des 14 univers et des 210 modes. Idempotent : une fiche déjà en base n'est jamais
 * réécrite (l'administration a pu la renommer, la régler ou la couper). Tout arrive en
 * « brouillon » ; `publishUnivers` ouvre un univers et ses modes réellement construits.
 */
import { ENGINES, UNIVERSES, ombres } from "@p2/pedagogy";
import type { createPrisma, Prisma } from "../src/index";

type Db = ReturnType<typeof createPrisma>;
const EN: Record<string, string> = {
  "classe-furtive": "The Stealth Class",
  "classe-furtive/la-cible": "The Target", "classe-furtive/les-defenses": "The Shields", "classe-furtive/classe-contre-classe": "Class against Class",
  "classe-furtive/les-deux-camps": "The Two Camps", "classe-furtive/la-mission-secrete": "The Secret Mission", "classe-furtive/infiltration": "Break-in",
  "classe-furtive/la-traque": "The Hunt", "classe-furtive/protection-du-professeur": "Protect the Teacher", "classe-furtive/operation-ile": "Operation Island",
  "classe-furtive/examen-impossible": "The Impossible Exam", "classe-furtive/eleve-traitre": "The Traitor", "classe-furtive/dernier-survivant": "Last One Standing",
  "classe-furtive/conseil-des-elites": "The Elite Council", "classe-furtive/vol-des-notes": "Note Heist", "classe-furtive/bataille-generale": "All-out Battle",
  "trois-epreuves": "The Three Trials",
  "trois-epreuves/examen-ecrit": "Written Exam", "trois-epreuves/foret-de-la-mort": "Forest of Death", "trois-epreuves/parchemins-sacres": "Sacred Scrolls", "trois-epreuves/eliminatoires": "Qualifiers",
  "trois-epreuves/tournoi-final": "Final Tournament", "trois-epreuves/equipes-de-trois": "Teams of Three", "trois-epreuves/champ-des-pieges": "Field of Traps", "trois-epreuves/mission-d-infiltration": "Night Watch",
  "trois-epreuves/test-de-strategie": "Strategy Test", "trois-epreuves/mission-de-livraison": "Delivery Mission", "trois-epreuves/voile-d-illusion": "Veil of Illusion", "trois-epreuves/la-grande-promotion": "The Great Promotion",
  ...ombres.BUREAU_EN,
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
      // une fiche déjà là reste telle quelle ; seul un nom anglais encore vide est complété
      if (have.has(m.code)) { const en = EN[`${u.code}/${m.code}`]; if (en) await db.playMode.updateMany({ where: { universeId: row.id, code: m.code, nameEn: null }, data: { nameEn: en } }); continue; }
      await db.playMode.create({ data: { universeId: row.id, code: m.code, name: m.name, nameEn: EN[`${u.code}/${m.code}`] ?? null, families: m.families, rule: m.rule, order: k + 1 } });
      modes++;
    }
  }
  // un nom anglais écrit après coup complète une fiche qui n'en avait pas ; il n'en remplace jamais un
  for (const [key, nameEn] of Object.entries(EN)) { const [code, mode] = key.split("/") as [string, string?]; if (mode) await db.playMode.updateMany({ where: { code: mode, universe: { code }, nameEn: null }, data: { nameEn } }); else await db.universe.updateMany({ where: { code, nameEn: null }, data: { nameEn } }); }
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
