/** Ouvre L'Âge de l'Étincelle et prépare une partie de classe, une partie avec code et une partie finie. Après setup-univers. */
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { answer, choose, createMatch, matchView } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8")), F = "age-de-l-etincelle";
await publishUnivers(db, F);
const prof = await db.user.findFirstOrThrow({ where: { username: "univers.prof" } }), klass = await db.class.findFirstOrThrow({ where: { name: "CM2 Univers" } }), one = await db.user.findFirstOrThrow({ where: { username: "jeux.cm2" } });
const open = await createClassMatch({ id: prof.id, roles: ["TEACHER" as const] }, { classId: klass.id, universe: F, mode: "la-renaissance", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { short: true, seconds: 0, split: "libre" } });
const coded = await createMatch(one.id, { universe: F, mode: "la-guerre-des-inventions", access: "CODE", basket: {}, config: {} });
// une partie jouée jusqu'au bout : pour lire l'écran de fin
const over = await createMatch(one.id, { universe: F, mode: "la-crise-energetique", access: "SOLO", basket: {}, config: { short: true } });
for (let i = 0; i < 40; i++) {
  const v = (await matchView(one.id, over))!; if (v.status !== "PLAYING") break;
  if (v.step === "choose") { await choose(one.id, over, v.turn, { source: v.turn % 2 }); continue; }
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: over, studentId: one.id }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof answerTo>[0]; seed: number; difficulty: 1 | 2 | 3 };
  await answer(one.id, over, v.turn, answerTo(q.generator, q.seed, q.difficulty, i % 3 > 0), 0);
}
writeFileSync(file, JSON.stringify({ ...prev, etincelle: { open, coded, over, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
