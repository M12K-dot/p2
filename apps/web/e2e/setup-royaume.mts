/** Ouvre Le Royaume des Règles ; pour chaque mode : une partie à choisir, à la question, avancée, finie, et en anglais. Puis une partie de classe et une avec code. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { royaume } from "@p2/pedagogy";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { answer, choose, createMatch, matchView } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";
import { joue } from "../tests/royaume-joueur";
import { fresh, merge } from "../src/components/univers/royaume-des-regles/choix";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8")), universe = royaume.ROYAUME, modes = Object.keys(royaume.ROYAUME_ENGINES).map((k) => k.split("/")[1]!);
await publishUnivers(db, universe);
const who = async (username: string) => (await db.user.findUniqueOrThrow({ where: { username } })).id, one = await who("jeux.cm2"), en = await who("jeux.class6"), config = { short: true };
// une seule affaire en cours par élève et par mode : chaque étape a donc son élève
const role = await db.role.findUniqueOrThrow({ where: { code: "STUDENT" } }), cm2 = await db.academicLevel.findFirstOrThrow({ where: { code: "CM2", curriculum: { code: "CM-FR" } } }), tokens: Record<string, string> = {}, ids: Record<string, string> = {};
for (const k of ["first", "ask", "mid", "end"]) {
  const token = randomBytes(32).toString("base64url"), u = await db.user.create({ data: { username: `regle.${k}`, passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Élève test" } }, student: { create: { pseudonym: `Test-regle-${k}`, academicLevelId: cm2.id } } } });
  await db.session.create({ data: { userId: u.id, tokenHash: createHash("sha256").update(token).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } }); tokens[`regle.${k}`] = token; ids[k] = u.id;
}
const step = async (u: string, id: string, good: boolean) => {
  const v = (await matchView(u, id))!;
  if (v.step === "choose") { const s = (await db.match.findUniqueOrThrow({ where: { id }, include: { secret: true } })).secret!.state as unknown as { engine: unknown }; return void (await choose(u, id, v.turn, merge(v, fresh(v), joue(v, s.engine)), new Date())); }
  const q = (await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u }, orderBy: { turn: "desc" } })).question as { generator: never; seed: number; difficulty: 1 };
  await answer(u, id, v.turn, answerTo(q.generator, q.seed, q.difficulty, good), 0, new Date());
};
const solo = async (mode: string, moves: number, u: string, lang: "fr" | "en" = "fr") => { const id = await createMatch(u, { universe, mode, access: "SOLO", basket: {}, config }, new Date(), lang); for (let i = 0; i < moves; i++) { const v = (await matchView(u, id))!; if (v.status !== "PLAYING" || (v.step !== "choose" && v.step !== "answer")) break; await step(u, id, true); } return id; };
const played: Record<string, { first: string; ask: string; mid: string; end: string; en: string }> = {};
for (const m of modes) played[m] = { first: await solo(m, 0, ids.first!), ask: await solo(m, 1, ids.ask!), mid: await solo(m, 6, ids.mid!), end: await solo(m, 200, ids.end!), en: await solo(m, 0, en, "en") };
const prof = await who("univers.prof"), klass = await db.class.findFirstOrThrow({ where: { name: "CM2 Univers" } });
const open = await createClassMatch({ id: prof, roles: ["TEACHER" as const] }, { classId: klass.id, universe, mode: "la-regle-cachee", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { short: true, seconds: 0, split: "libre" } });
const coded = await createMatch(one, { universe, mode: "le-jeu-des-alliances", access: "CODE", basket: {}, config: {} });
writeFileSync(file, JSON.stringify({ ...prev, tokens: { ...prev.tokens, ...tokens }, royaume: { modes, played, open, coded, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
