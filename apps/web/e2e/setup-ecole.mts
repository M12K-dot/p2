/** Ouvre Le Lycée Sang-Froid et joue ce qu'il faut pour remplir ses pages : une partie seul finie, une partie à regarder, une partie de classe aux règles changées. */
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { ENGINES, Rng } from "../../../packages/pedagogy/src/index";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { answer, choose, createMatch, matchView, startMatch } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";

const U = "ecole-des-jeux", file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8"));
await publishUnivers(db, U);
const id = async (username: string) => (await db.user.findUniqueOrThrow({ where: { username }, select: { id: true } })).id, one = await id("jeux.cm2"), two = await id("jeux.cm2bis"), prof = await id("univers.prof");
const klass = await db.class.findFirstOrThrow({ where: { teacherId: prof, name: "CM2 Univers" } });
/** Un coup complet d'un élève, toujours juste. */
async function coup(user: string, match: string) {
  let v = (await matchView(user, match))!;
  if (v.step === "choose") { const e = ENGINES[`${U}/${v.mode}`]!, s = (await db.matchState.findUniqueOrThrow({ where: { matchId: match } })).state as { engine: unknown }; await choose(user, match, v.turn, e.check(s.engine, v.me!, e.bot(s.engine, v.me!, new Rng(v.turn)))); v = (await matchView(user, match))!; }
  if (v.step === "answer") { const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: match, studentId: user }, orderBy: { turn: "desc" } }); const q = t.question as { generator: never; seed: number; difficulty: 1 }; await answer(user, match, v.turn, answerTo(q.generator, q.seed, q.difficulty, true) as never, 0); v = (await matchView(user, match))!; }
  return v;
}
const solo = await createMatch(one, { universe: U, mode: "double-ou-rien", access: "SOLO", basket: {}, config: { short: true, seconds: 0 } });
if ((await matchView(one, solo))!.status === "LOBBY") await startMatch(one, solo);
for (let k = 0; k < 40 && (await coup(one, solo)).status !== "FINISHED"; k++);
const level = await createMatch(two, { universe: U, mode: "la-table-des-engagements", access: "LEVEL", basket: {}, config: { watch: true, seconds: 0 } });
await startMatch(two, level);
const classe = await createClassMatch({ id: prof, roles: ["TEACHER"] } as never, { classId: klass.id, universe: U, mode: "les-encheres", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { short: true, seconds: 0, watch: true, tune: { budget: 120 } } } as never);
writeFileSync(file, JSON.stringify({ ...prev, ecole: { solo, level, classe, univers: (await db.universe.findUniqueOrThrow({ where: { code: U } })).id } }, null, 1));
await db.$disconnect(); process.exit(0);
