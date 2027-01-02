/** Chargement unique des quêtes et des nouveaux graphiques, sur une base pareille à la production d'avant. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { MORE_GAMES } from "@p2/pedagogy";
import { ARCADE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { seedEq2 } from "../../../packages/db/prisma/seed-content";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { loadSciences } from "../../../packages/db/prisma/sciences-au-deploiement";
import { loadQuetes } from "../../../packages/db/prisma/quetes-au-deploiement";

const CLOSED = ["CAP", "PREMIERE_TECH", "TERMINALE_TECH", "BT", "CONCOURS_BEPC", "CONCOURS_BAC"], NEW = /^(figure|repere|tableau|region|aire|copie|proces|quete)-|^arbre-(conditionnel|tirage)/;
/** Les jeux ajoutés sont les derniers de leur chapitre, avant les jeux de situations, chargés plus tard. */
const added = new Map(ARCADE_CHAPTERS.flatMap((c) => { const k = MORE_GAMES[`${c.level}/${c.slug.replace(/^jeux-/, "")}`]?.length ?? 0; return k ? c.games.filter((g) => !g.code.includes("-situ-")).slice(-k).map((g) => [g.code, c.level] as const) : []; }));
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedEq2(db); await seedJeux(db);
  await db.game.deleteMany({ where: { code: { in: [...added.keys()] } } });
  const ex = await db.exercise.findMany({ where: { chapter: { slug: { startsWith: "jeux-" } } }, select: { id: true, generator: true } });
  await db.exercise.deleteMany({ where: { id: { in: ex.filter((e) => NEW.test(e.generator ?? "") && !/^(repere|proportion|tableau)\./.test(e.generator!)).map((e) => e.id) } } });
  await publishJeux(db, reviewer, { levels: [...new Set(ARCADE_CHAPTERS.map((c) => c.level))].filter((l) => !CLOSED.includes(l)) });
  await seedProgrammes(db); await loadSciences(db); // la physique et la chimie sont en ligne avant les quêtes : elles ne doivent pas bouger
}, 300_000);
afterAll(() => db?.$disconnect());

it("ajoute les nouveaux jeux à la suite, ne change aucun jeu en ligne, garde fermées les classes fermées, une seule fois", async () => {
  const read = () => db.game.findMany({ select: { id: true, code: true, name: true, rules: true, status: true, chapterId: true, createdAt: true } }), before = await read();
  expect(added.size).toBeGreaterThan(200); expect(before.some((g) => added.has(g.code))).toBe(false);
  const old = await db.lesson.findFirstOrThrow({ where: { status: "PUBLISHED", chapter: { slug: { startsWith: "jeux-" } } }, select: { id: true } }); await db.lesson.update({ where: { id: old.id }, data: { explanation: { blocks: [], ancienne: true } } }); // une fiche en ligne plus ancienne que le code reste telle quelle
  const lessons = () => db.lesson.findMany({ select: { id: true, explanation: true, status: true }, orderBy: { id: "asc" } }), l0 = await lessons();
  const r = await loadQuetes(db); if (r === "deja-fait") throw new Error("chargement sauté");
  const now = new Map((await read()).map((g) => [g.code, g]));
  expect(r.games).toBe(added.size); expect(r.newChapters).toBe(0);
  expect(before.filter((g) => JSON.stringify(now.get(g.code)) !== JSON.stringify(g)).map((g) => g.code)).toEqual([]);
  for (const [code, level] of added) expect(now.get(code)?.status, code).toBe(CLOSED.includes(level) ? "IN_REVIEW" : "PUBLISHED");
  expect(await lessons()).toEqual(l0);
  expect(await loadQuetes(db)).toBe("deja-fait");
}, 300_000);
