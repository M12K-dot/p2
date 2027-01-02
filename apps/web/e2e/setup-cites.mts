/** Ouvre Les Cités Libres ; pour chaque mode : une partie au choix, une à la question, une en route, une finie. Puis une guilde fondée, une partie de classe et une avec code. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { complete, fresh, merge, champs, outgoing } from "../src/components/univers/cites-libres/choix";
import { answer, choose, createMatch, matchView } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";
import { fonder } from "../src/server/univers/cites/monde";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8")), universe = "cites-libres";
await publishUnivers(db, universe);
// Les parcours des autres univers usent les mêmes élèves et le même quart d'heure : chacun repart avec ses dix essais de code.
const eleves = await db.user.findMany({ where: { username: { in: ["jeux.cm2", "jeux.cm2bis"] } }, select: { id: true } });
await db.$executeRaw`DELETE FROM rate_limit_buckets WHERE key = ANY(${eleves.map((e) => `code:partie:${e.id}`)})`;
const modes = (await db.playMode.findMany({ where: { universe: { code: universe } }, orderBy: { order: "asc" }, select: { code: true } })).map((m) => m.code);
const who = async (username: string) => (await db.user.findUniqueOrThrow({ where: { username } })).id, one = await who("jeux.cm2"), en = await who("jeux.class6"), config = { short: true };
// une seule partie en cours par élève et par mode : chaque étape a donc son élève
const role = await db.role.findUniqueOrThrow({ where: { code: "STUDENT" } }), cm2 = await db.academicLevel.findFirstOrThrow({ where: { code: "CM2", curriculum: { code: "CM-FR" } } }), tokens: Record<string, string> = {}, ids: Record<string, string> = {};
for (const k of ["first", "ask", "mid", "end"]) {
  const token = randomBytes(32).toString("base64url"), u = await db.user.create({ data: { username: `cite.${k}`, passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Élève test" } }, student: { create: { pseudonym: `Test-cite-${k}`, academicLevelId: cm2.id } } } });
  await db.session.create({ data: { userId: u.id, tokenHash: createHash("sha256").update(token).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } }); tokens[`cite.${k}`] = token; ids[k] = u.id;
}
// la première guilde du monde de niveau : ses parties laissent leur trace
await fonder(ids.end!, "niveau", 2, { nom: [3, 4], forme: 1, motif: 2, teinte: 3, spec: 1, devise: 2, appel: null });
const step = async (u: string, id: string, good: boolean) => {
  const v = (await matchView(u, id))!;
  if (v.step === "choose") { let d = fresh(v); for (let i = 0; i < 12 && !complete(v, d); i++) { const c = champs(v, d).find((x) => d[x.cle] === undefined)!; d = merge(v, d, { [c.cle]: c.options.find((o) => o.ok)!.val }); } return void (await choose(u, id, v.turn, outgoing(v, d), new Date())); }
  const q = (await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u }, orderBy: { turn: "desc" } })).question as { generator: never; seed: number; difficulty: 1 };
  await answer(u, id, v.turn, answerTo(q.generator, q.seed, q.difficulty, good), 0, new Date());
};
const solo = async (mode: string, moves: number, u: string, lang: "fr" | "en" = "fr") => { const id = await createMatch(u, { universe, mode, access: "SOLO", basket: {}, config }, new Date(), lang); for (let i = 0; i < moves; i++) { const v = (await matchView(u, id))!; if (v.status !== "PLAYING" || (v.step !== "choose" && v.step !== "answer")) break; await step(u, id, true); } return id; };
const played: Record<string, { first: string; ask: string; mid: string; end: string; en: string }> = {};
for (const m of modes) played[m] = { first: await solo(m, 0, ids.first!), ask: await solo(m, 1, ids.ask!), mid: await solo(m, 6, ids.mid!), end: await solo(m, 200, ids.end!), en: await solo(m, 0, en, "en") };
const prof = await who("univers.prof"), klass = await db.class.findFirstOrThrow({ where: { name: "CM2 Univers" } });
const open = await createClassMatch({ id: prof, roles: ["TEACHER" as const] }, { classId: klass.id, universe, mode: "la-conquete-des-territoires", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { short: true, seconds: 0, split: "libre" } });
const coded = await createMatch(one, { universe, mode: "les-guerres-de-guildes", access: "CODE", basket: {}, config: {} });
const other = await db.class.create({ data: { name: "Classe d'un autre", teacherId: (await db.user.create({ data: { username: "cite.autreprof", passwordHash: "x", profile: { create: { displayName: "Autre" } }, teacher: { create: {} } } })).id, academicLevelId: cm2.id, schoolYear: "2026-2027" } });
writeFileSync(file, JSON.stringify({ ...prev, tokens: { ...prev.tokens, ...tokens }, cites: { modes, played, open, coded, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code, klass: klass.id, other: other.id } }, null, 1));
await db.$disconnect(); process.exit(0);
