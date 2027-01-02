import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { FIGHTER_SEED_MAX, engineOf, fighterOf, shortName } from "@p2/pedagogy";
import type { Prisma } from "@p2/db";
import { system } from "../db";
import { assertTeachesClass, type Actor } from "../authz";
import { LearningError } from "../learning/service";
import { matiereDe } from "./atelier";
import { Basket, poolOf, topicsOf } from "./basket";
import { exigeCartes } from "./cent-cartes";
import { Config, openMode, sync, tunedRules, verifieEnonces } from "./service";
import { drawFacts } from "./affirmations";
import { subjectsOf, tunables } from "./catalog";

/** Parties qu'un enseignant ouvre pour sa classe, et ce qu'elles apprennent sur ses élèves. */
const Input = z.object({ classId: z.uuid(), rivalClassId: z.uuid().nullable().default(null), universe: z.string().max(40), mode: z.string().max(60), basket: Basket, config: Config });
export type TeacherMatch = z.input<typeof Input>;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export async function createClassMatch(actor: Actor, raw: unknown, now = new Date()): Promise<string> {
  const o = Input.parse(raw), db = system("partie de classe : enseignant de la classe vérifié");
  await assertTeachesClass(db, actor, o.classId);
  if (o.rivalClassId) { await assertTeachesClass(db, actor, o.rivalClassId); if (o.rivalClassId === o.classId) throw new LearningError(422, "Choisissez deux classes différentes."); }
  const c = await db.class.findFirst({ where: { id: o.classId, archivedAt: null } });
  if (!c) throw new LearningError(404, "Classe introuvable.");
  return db.$transaction(async (tx) => {
    const mode = await openMode(tx, o.universe, o.mode), e = engineOf(o.universe, o.mode)!, pool = await poolOf(tx, c), versus = e.teams === 2 && o.config.split === "classes";
    if (o.config.variant && !e.variants.includes(o.config.variant)) throw new LearningError(422, "Variante inconnue.");
    const rules = tunedRules(e, {}, o.config.tune);
    if (o.rivalClassId && !versus) throw new LearningError(422, "Ce mode ne se joue pas à deux classes.");
    if (!topicsOf(pool, o.basket, { whole: false, withShapes: false }).length || (e.stock && !(await matiereDe(tx, e, { assis: [{ place: c, pool }], basket: o.basket, seats: e.seats.max, short: o.config.short, rules, seed: 1 })))) throw new LearningError(404, "Aucune question n'est prête avec ce choix pour cette classe.");
    await exigeCartes(e, pool, o.basket, o.config);
    verifieEnonces(pool, e, o.basket, o.config, "fr");
    if (e.facts && !e.sansFaits) { const n = e.facts({ seats: Math.max(e.seats.min, e.seats.fill), short: o.config.short, rules }); if (drawFacts(pool, topicsOf(pool, o.basket, { whole: false, withShapes: false }), o.basket.difficulty, n, 1).length < n) throw new LearningError(404, "Trop peu de cartes prêtes avec ce choix. Prenez plus de matières."); }
    let code: string | null = null;
    for (let i = 0; versus && !o.rivalClassId && !code && i < 20; i++) { const x = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(""); if (!(await tx.match.count({ where: { code: x } }))) code = x; }
    const m = await tx.match.create({
      data: { modeId: mode.id, modeVersion: mode.version, hostUserId: actor.id, access: "CLASS", classId: c.id, rivalClassId: o.rivalClassId, academicLevelId: versus ? null : c.academicLevelId, code, basket: o.basket as Prisma.InputJsonValue, config: o.config as Prisma.InputJsonValue, seed: randomInt(1, FIGHTER_SEED_MAX), createdAt: now }, select: { id: true },
    });
    return m.id;
  });
}

/** Matières et chapitres qui ont des questions, pour chaque classe de l'enseignant. */
export async function classBaskets(actor: Actor) {
  const db = system("classes de l'enseignant connecté"), classes = await db.class.findMany({ where: { teacherId: actor.id, archivedAt: null }, orderBy: { name: "asc" }, include: { academicLevel: { select: { name: true } }, track: { select: { code: true } } } });
  return Promise.all(classes.map(async (c) => ({ id: c.id, name: c.name, level: `${c.academicLevel.name}${c.track ? ` ${c.track.code}` : ""}`, subjects: await db.$transaction(async (tx) => subjectsOf(tx, topicsOf(await poolOf(tx, c), { subjects: [], chapters: [], difficulty: 1 }, { whole: false, withShapes: false }), "fr")) })));
}
export async function openModes() {
  const rows = await system("modes ouverts, pour l'enseignant qui prépare une partie").playMode.findMany({ where: { status: "PUBLISHED", universe: { status: "PUBLISHED" } }, orderBy: [{ universe: { order: "asc" } }, { order: "asc" }], include: { universe: true, versions: { select: { version: true, rules: true } } } });
  return rows.flatMap((m) => { const e = engineOf(m.universe.code, m.code); return e ? [{ universe: m.universe.code, universeName: m.universe.name, code: m.code, name: m.name, rule: m.rule, variants: [...e.variants], teams: e.teams, max: e.seats.max, tunable: tunables(e, m.versions.find((v) => v.version === m.version)?.rules) }] : []; });
}
export async function teacherMatches(actor: Actor) {
  const rows = await system("parties de l'enseignant connecté").match.findMany({ where: { OR: [{ hostUserId: actor.id }, { class: { teacherId: actor.id } }, { rivalClass: { teacherId: actor.id } }], access: "CLASS" }, orderBy: { createdAt: "desc" }, take: 30, include: { mode: true, class: { select: { name: true } }, rivalClass: { select: { name: true } }, _count: { select: { seats: { where: { studentId: { not: null } } } } } } });
  return rows.map((m) => ({ id: m.id, name: m.mode.name, status: m.status, at: m.createdAt, className: m.class?.name ?? "", rival: m.rivalClass?.name ?? null, players: m._count.seats }));
}
export async function cancelMatch(actor: Actor, id: string): Promise<void> {
  const db = system("arrêt d'une partie par l'enseignant qui l'a ouverte"), m = await db.match.findFirst({ where: { id, hostUserId: actor.id, access: "CLASS" }, select: { id: true } });
  if (!m) throw new LearningError(404, "Partie introuvable.");
  await db.match.updateMany({ where: { id, status: { in: ["LOBBY", "PLAYING"] } }, data: { status: "CANCELLED", finishedAt: new Date(), code: null, version: { increment: 1 } } });
}

/** Le bilan pédagogique : par élève et par notion. L'enseignant voit le vrai nom de ses élèves, jamais celui d'une autre classe. */
export async function matchReport(actor: Actor, id: string) {
  const db = system("bilan d'une partie : enseignant hôte ou de la classe, vérifié ici");
  const m = z.uuid().safeParse(id).success ? await db.match.findFirst({ where: { id, access: "CLASS", OR: [{ hostUserId: actor.id }, { class: { teacherId: actor.id } }, { rivalClass: { teacherId: actor.id } }] }, include: { mode: { include: { universe: true } }, class: true, rivalClass: true } }) : null;
  if (!m) throw new LearningError(404, "Partie introuvable.");
  await sync(id);
  const now = await db.match.findUniqueOrThrow({ where: { id }, select: { status: true, turn: true } });
  const seats = await db.matchSeat.findMany({ where: { matchId: id, studentId: { not: null } }, orderBy: { position: "asc" }, include: { student: { select: { user: { select: { profile: { select: { displayName: true } } } }, classes: { where: { status: "ACTIVE", class: { teacherId: actor.id } }, select: { classId: true } } } }, turns: { where: { answeredAt: { not: null } } } } });
  const attempts = await db.exerciseAttempt.findMany({ where: { context: "GAME", contextId: id }, select: { studentId: true, durationMs: true, exercise: { select: { skill: { select: { id: true, name: true } }, chapter: { select: { title: true, subject: { select: { name: true } } } } } }, isCorrect: true, score: true } });
  const mine = new Set(seats.filter((s) => s.student!.classes.length).map((s) => s.studentId!)), seen = attempts.filter((a) => mine.has(a.studentId));
  const skills = new Map<string, { name: string; chapter: string; subject: string; asked: number; right: number }>();
  for (const a of seen) { const k = a.exercise.skill, x = skills.get(k.id) ?? { name: k.name, chapter: a.exercise.chapter.title, subject: a.exercise.chapter.subject.name, asked: 0, right: 0 }; x.asked++; if (a.isCorrect) x.right++; skills.set(k.id, x); }
  return {
    id, name: m.mode.name, universe: m.mode.universe.name, status: now.status, turn: now.turn, code: now.status === "LOBBY" ? m.code : null, className: m.class?.name ?? "", rival: m.rivalClass?.name ?? null, host: m.hostUserId === actor.id, at: m.createdAt,
    players: seats.map((s) => {
      const own = mine.has(s.studentId!), a = seen.filter((x) => x.studentId === s.studentId);
      return { id: s.id, studentId: own ? s.studentId : null, classId: own ? s.student!.classes[0]!.classId : null, name: own ? s.student!.user.profile?.displayName ?? "Élève" : null, fighter: shortName(fighterOf(s.fighterSeed).name), team: s.team, answered: a.length, right: a.filter((x) => x.isCorrect).length, seconds: a.length ? Math.round(a.reduce((n, x) => n + x.durationMs, 0) / a.length / 1000) : null, score: s.score, rank: s.rank, won: s.won };
    }),
    skills: [...skills.values()].sort((a, b) => a.right / a.asked - b.right / b.asked || b.asked - a.asked),
  };
}
