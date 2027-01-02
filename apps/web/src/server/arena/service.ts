import "server-only";
import { randomInt } from "node:crypto";
import {
  ARENA, FIGHTER_SEED_MAX, Rng, arenaSeed, auraOf, botAssault, cut, drawBots, drawFighters, fighterOf, generate, grade, isExtraChapter, isGeneratorKey, isMemoChapter, localeOfGenerator,
  shortName, strike, survivorsAfter, tournamentXp, weekBounds, weekKey, type BotLevel, type Contender, type Difficulty, type GeneratorKey, type Look, type RewardRules, type TournamentKind, type Verdict,
} from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { asUser, system } from "../db";
import { QuotaExceeded, consumeActivity, quotaMessage } from "../billing/entitlements";
import { award, loadRewardRules, lockStudent, type RewardSummary } from "../gamification/service";
import { hintsOf, reviewOf, type Review } from "../learning/review";
import { LearningError, forStudent, loadRules, recordMastery, viewOf, type ExerciseView } from "../learning/service";
import { stableUuid } from "../learning/token";

/**
 * Le Tournoi Suprême : une arène par classe, arbitrée par le serveur.
 *
 *  - QUICK, « combat immédiat » : les élèves de la classe présents se retrouvent dans la
 *    même arène ; après l'attente, des bots prennent les places libres et le combat part.
 *  - WEEKLY, « grand tournoi » : un par semaine et par classe, un assaut par jour, du jeudi
 *    au dimanche.
 *
 * Aucune tâche planifiée : chaque lecture appelle `sync`, qui ferme les assauts dont
 * l'heure est passée. Les questions, les réponses attendues et le hasard des bots restent
 * ici ; le navigateur ne reçoit que l'énoncé et la puissance. Que des bots complètent
 * l'arène est écrit dans les règles affichées ; aucun combattant n'est désigné comme tel.
 */

type Lang = "fr" | "en";
const DAY = ARENA.dayMinutes * 60_000;
/** Une réponse partie juste avant la fin de l'assaut compte encore. */
const GRACE = 5_000;
const lock = (tx: Tx, key: string) => tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))::text`;
const lockShared = (tx: Tx, key: string) => tx.$queryRaw`SELECT pg_advisory_xact_lock_shared(hashtext(${key}))::text`;
const T = (lang: Lang) => (fr: string, en: string) => (lang === "en" ? en : fr);

type Question = { generator: GeneratorKey; difficulty: Difficulty; seed: number; exerciseId: string; exerciseVersion: number; skillId: string };
type Result = { score: number; correct: boolean; power: number };
/** `last` : les deux versions du dernier coup ; l'élève choisit (`ultimate`) avant de voir la question. */
type Assault = { questions: Question[]; last: { safe: Question; ultimate: Question }; ultimate: boolean | null; results: Result[] };

async function studentOf(userId: string) {
  const st = await asUser(userId, (tx) => tx.student.findUnique({ where: { userId }, select: { userId: true, academicLevelId: true, trackId: true, fighterSeed: true, academicLevel: { select: { name: true } } } }));
  if (!st) throw new LearningError(403, "Réservé aux élèves.");
  if (!st.academicLevelId) throw new LearningError(403, "Ta classe n'est pas renseignée.");
  return { ...st, academicLevelId: st.academicLevelId };
}

// ───────── calendrier du grand tournoi ─────────

/** Le grand tournoi auquel on peut s'inscrire maintenant : celui de la semaine, ou le suivant une fois le premier assaut commencé. */
export function openWeek(rules: RewardRules, now: Date): { key: string; startsAt: Date } {
  const start = (d: Date) => new Date(weekBounds(rules, d).start.getTime() + ARENA.weeklyStartDay * DAY);
  const at = start(now) > now ? now : new Date(now.getTime() + 7 * DAY);
  return { key: weekKey(rules, at), startsAt: start(at) };
}

// ───────── entrer dans l'arène ─────────

const newSeed = () => randomInt(1, FIGHTER_SEED_MAX);

/** Combat immédiat : rejoint l'arène de sa classe qui attend encore du monde, ou en ouvre une. */
export async function enterQuick(userId: string, now = new Date(), lang: Lang = "fr"): Promise<string> {
  const st = await studentOf(userId);
  const live = await asUser(userId, (tx) => tx.arenaFighter.findFirst({ where: { studentId: userId, outRound: null, rank: null, tournament: { kind: "QUICK", academicLevelId: st.academicLevelId, status: { in: ["ENROLLING", "FIGHTING"] } } }, orderBy: { createdAt: "desc" }, select: { tournamentId: true } }));
  if (live) {
    await sync(live.tournamentId, now);
    const still = await asUser(userId, (tx) => tx.arenaFighter.count({ where: { studentId: userId, tournamentId: live.tournamentId, rank: null, tournament: { status: { in: ["ENROLLING", "FIGHTING"] } } } }));
    if (still) return live.tournamentId;
  }
  if (!(await hasQuestions(userId, st))) throw new LearningError(404, T(lang)("Ta classe n'a pas encore d'exercices pour un tournoi.", "Your class has no exercises for a tournament yet."));
  return system("entrée de l'élève connecté dans l'arène de sa classe").$transaction(async (tx) => {
    await lock(tx, `arena-level:${st.academicLevelId}`);
    const mine = await tx.arenaFighter.findFirst({ where: { studentId: userId, rank: null, tournament: { kind: "QUICK", status: "ENROLLING", startsAt: { gt: now } } }, select: { tournamentId: true } });
    if (mine) return mine.tournamentId; // deux touchers, une seule entrée
    try {
      await consumeActivity(tx, userId, now); // un combat lancé = une activité, comme une partie
    } catch (e) {
      if (e instanceof QuotaExceeded) throw new LearningError(402, quotaMessage(e, lang));
      throw e;
    }
    const open = await tx.arenaTournament.findMany({ where: { academicLevelId: st.academicLevelId, kind: "QUICK", status: "ENROLLING", startsAt: { gt: new Date(now.getTime() + 2_000) } }, orderBy: { startsAt: "asc" }, select: { id: true, _count: { select: { fighters: true } } } });
    const room = open.find((o) => o._count.fighters < ARENA.size)
      ?? (await tx.arenaTournament.create({ data: { academicLevelId: st.academicLevelId, kind: "QUICK", seed: newSeed(), rounds: ARENA.rounds, startsAt: new Date(now.getTime() + ARENA.lobbySeconds * 1000) }, select: { id: true } }));
    await tx.arenaFighter.create({ data: { tournamentId: room.id, studentId: userId, fighterSeed: st.fighterSeed } });
    return room.id;
  });
}

/** Seul élève dans l'arène : il peut lancer le combat sans attendre. */
export async function startNow(userId: string, id: string, now = new Date()): Promise<void> {
  const mine = await asUser(userId, (tx) => tx.arenaFighter.findFirst({ where: { tournamentId: id, studentId: userId, tournament: { kind: "QUICK" } }, select: { id: true } }));
  if (!mine) throw new LearningError(404, "Tournoi introuvable.");
  await system("départ anticipé demandé par le seul élève de l'arène").$transaction(async (tx) => {
    await lock(tx, `arena:${id}`);
    if ((await tx.arenaFighter.count({ where: { tournamentId: id } })) > 1) return;
    await tx.arenaTournament.updateMany({ where: { id, status: "ENROLLING", startsAt: { gt: now } }, data: { startsAt: now } });
  });
}

export async function enterWeekly(userId: string, now = new Date(), lang: Lang = "fr"): Promise<string> {
  const st = await studentOf(userId), { key, startsAt } = openWeek(await loadRewardRules(), now);
  if (!(await hasQuestions(userId, st))) throw new LearningError(404, T(lang)("Ta classe n'a pas encore d'exercices pour un tournoi.", "Your class has no exercises for a tournament yet."));
  return system("inscription de l'élève connecté au grand tournoi de sa classe").$transaction(async (tx) => {
    await lock(tx, `arena-level:${st.academicLevelId}`);
    const where = { academicLevelId: st.academicLevelId, kind: "WEEKLY" as const, periodKey: key };
    const t = (await tx.arenaTournament.findFirst({ where, select: { id: true } }))
      ?? (await tx.arenaTournament.create({ data: { ...where, seed: newSeed(), rounds: ARENA.rounds, startsAt }, select: { id: true } }));
    await tx.arenaFighter.upsert({ where: { tournamentId_studentId: { tournamentId: t.id, studentId: userId } }, create: { tournamentId: t.id, studentId: userId, fighterSeed: st.fighterSeed }, update: {} });
    return t.id;
  });
}

// ───────── arbitre : fermer les assauts, faire tomber, finir ─────────

/** Amène un tournoi à l'heure qu'il est. Rejouable sans effet : un verrou par tournoi. */
export async function sync(id: string, now = new Date()): Promise<void> {
  const db = system("arbitrage d'un tournoi (heures et puissances)");
  const peek = await db.arenaTournament.findUnique({ where: { id }, select: { status: true } });
  if (!peek || peek.status === "CANCELLED") return;
  if (peek.status !== "FINISHED") {
    await db.$transaction(async (tx) => {
      await lock(tx, `arena:${id}`);
      // quatre assauts au plus : la boucle finit toujours
      for (let i = 0; i <= ARENA.rounds + 1; i++) if (!(await step(tx, id, now))) return;
    }, { timeout: 30_000, maxWait: 10_000 });
  }
  await reward(id);
}

const roundEnd = (kind: TournamentKind, startsAt: Date, round: number, from: Date) =>
  kind === "WEEKLY" ? new Date(startsAt.getTime() + round * DAY) : new Date(from.getTime() + ARENA.quickRoundSeconds * 1000);

/** Une transition ; faux quand il n'y a rien à faire pour l'instant. */
async function step(tx: Tx, id: string, now: Date): Promise<boolean> {
  const t = await tx.arenaTournament.findUniqueOrThrow({ where: { id } });
  if (t.status === "ENROLLING") {
    if (t.startsAt > now) return false;
    const humans = await tx.arenaFighter.findMany({ where: { tournamentId: id }, select: { fighterSeed: true } });
    if (!humans.length) { await tx.arenaTournament.update({ where: { id }, data: { status: "CANCELLED", finishedAt: now } }); return false; }
    const free = Math.max(0, ARENA.size - humans.length), bots = drawBots(t.seed, free), seeds = drawFighters(arenaSeed(t.seed, "noms"), free, humans.map((h) => h.fighterSeed));
    if (free) await tx.arenaFighter.createMany({ data: bots.map((b, i) => ({ tournamentId: id, fighterSeed: seeds[i]!, botLevel: b.level, botSkill: b.skill })) });
    await tx.arenaTournament.update({ where: { id }, data: { status: "FIGHTING", round: 1, size: humans.length + free, roundEndsAt: roundEnd(t.kind, t.startsAt, 1, t.startsAt) } });
    return true;
  }
  if (t.status !== "FIGHTING") return false;

  const alive = await tx.arenaFighter.findMany({ where: { tournamentId: id, outRound: null }, orderBy: { id: "asc" }, include: { assaults: { where: { round: t.round } } } });
  const humans = alive.filter((f) => f.studentId !== null), over = t.roundEndsAt !== null && t.roundEndsAt.getTime() + GRACE <= now.getTime();
  const everyoneDone = humans.every((f) => f.assaults[0]?.endedAt);
  // Combat immédiat : l'assaut se ferme dès que tous les élèves debout ont fini. Plus aucun élève debout : la suite se joue d'un trait.
  if (!over && !(everyoneDone && (t.kind === "QUICK" || humans.length === 0))) return false;

  const questions = ARENA.questions[t.kind], difficulty = ARENA.difficulty[t.round - 1] ?? 2;
  const done = alive.map((f) => {
    if (f.studentId === null) {
      const b = botAssault({ level: f.botLevel as BotLevel, skill: f.botSkill! }, arenaSeed(t.seed, f.id, t.round), { questions, difficulty, combo: f.combo });
      return { f, power: b.power, combo: b.combo, played: true };
    }
    const a = f.assaults[0], played = !!a && (a.endedAt !== null || (a.state as unknown as Assault).results.length > 0);
    return { f, power: a?.power ?? 0, combo: f.combo, played };
  });
  const byId = new Map(done.map((d) => [d.f.id, d]));
  const { stay, fall } = cut(done.map((d): Contender => ({ id: d.f.id, bot: d.f.studentId === null, played: d.played, power: d.power, before: d.f.power })), survivorsAfter(t.size, t.round, t.rounds));
  const last = t.round >= t.rounds;
  const rows = [...stay.map((c) => ({ c, rank: last ? 1 : null as number | null, out: null as number | null })), ...fall.map((c, i) => ({ c, rank: stay.length + i + 1, out: t.round as number | null }))]
    .map(({ c, rank, out }) => { const d = byId.get(c.id)!; return { id: c.id, gain: d.power, combo: d.combo, rank, out }; });
  await tx.$executeRaw`
    UPDATE arena_fighters f SET power = f.power + r.gain, combo = r.combo, round_powers = f.round_powers || r.gain, rank = r.rank, out_round = r.out
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS r(id uuid, gain int, combo int, rank int, out int) WHERE f.id = r.id`;
  const closedAt = over ? t.roundEndsAt! : now;
  await tx.arenaTournament.update({
    where: { id },
    data: last || stay.length === 0 ? { status: "FINISHED", finishedAt: closedAt } : { round: t.round + 1, roundEndsAt: roundEnd(t.kind, t.startsAt, t.round + 1, closedAt) },
  });
  return !last;
}

/** Remet l'XP et les badges, élève par élève, dès qu'il est tombé ou que le tournoi est fini. Une seule fois chacun. */
async function reward(id: string, first?: string): Promise<void> {
  const db = system("remise des récompenses d'un tournoi");
  const due = await db.arenaFighter.findMany({ where: { tournamentId: id, studentId: { not: null }, rank: { not: null }, rewardedAt: null }, take: 25, orderBy: { rank: "asc" }, select: { id: true, studentId: true, rank: true, outRound: true, tournament: { select: { kind: true, size: true, rounds: true } } } });
  if (!due.length) return;
  const rules = await loadRewardRules();
  for (const f of due.sort((a, b) => Number(b.studentId === first) - Number(a.studentId === first))) {
    const survived = f.outRound === null ? f.tournament.rounds : f.outRound - 1;
    await db.$transaction(async (tx) => {
      await lockStudent(tx, f.studentId!);
      if (!(await tx.arenaFighter.updateMany({ where: { id: f.id, rewardedAt: null }, data: { rewardedAt: new Date() } })).count) return;
      await award(tx, f.studentId!, [{ kind: "tournament", fighterId: f.id, rank: f.rank!, size: f.tournament.size, xp: tournamentXp(f.tournament.kind, f.rank!, survived) }], rules);
    }, { timeout: 15_000 });
  }
}

// ───────── questions ─────────

type PoolRow = { generator: string; exerciseId: string; exerciseVersion: number; skillId: string; subject: string };

/** Types d'exercice publiés de la classe et de la série de l'élève : les maths, ou toutes les matières quand la classe n'en a pas assez. */
async function pool(tx: Tx, st: { academicLevelId: string; trackId: string | null }, difficulty: Difficulty): Promise<PoolRow[]> {
  const chapters = (await tx.chapter.findMany({ where: { status: "PUBLISHED", ...forStudent(st) }, select: { id: true, slug: true } })).filter((c) => !isMemoChapter(c.slug) && !isExtraChapter(c.slug)).map((c) => c.id);
  if (!chapters.length) return [];
  // les manches d'une quête racontent une seule histoire : sorties d'elle, elles n'ont plus de sens
  const rows = await tx.$queryRaw<PoolRow[]>`
    SELECT DISTINCT ON (x.generator) x.generator, x.id AS "exerciseId", x.version AS "exerciseVersion", x.skill_id AS "skillId", s.code AS subject
    FROM exercises x JOIN chapters c ON c.id = x.chapter_id JOIN subjects s ON s.id = c.subject_id
    WHERE x.chapter_id = ANY(${chapters}::uuid[]) AND x.status = 'PUBLISHED' AND x.generator IS NOT NULL AND x.difficulty = ${difficulty}
      AND x.generator NOT IN (SELECT r->>'generator' FROM games g, jsonb_array_elements(g.rules->'rounds') r WHERE g.chapter_id = ANY(${chapters}::uuid[]) AND g.rules ? 'thread')
    ORDER BY x.generator, x.created_at, x.id`;
  const known = rows.filter((r) => isGeneratorKey(r.generator)), maths = known.filter((r) => r.subject.includes("MATH"));
  return maths.length >= 5 ? maths : known;
}
/** Le vivier à cette difficulté, ou à la plus proche en dessous (toutes les leçons n'ont pas trois niveaux). */
async function poolAt(tx: Tx, st: { academicLevelId: string; trackId: string | null }, wanted: Difficulty): Promise<{ rows: PoolRow[]; difficulty: Difficulty }> {
  for (let d = wanted as number; d >= 1; d--) { const rows = await pool(tx, st, d as Difficulty); if (rows.length) return { rows, difficulty: d as Difficulty }; }
  return { rows: [], difficulty: 1 };
}
const hasQuestions = (userId: string, st: { academicLevelId: string; trackId: string | null }) => asUser(userId, async (tx) => (await poolAt(tx, st, 1)).rows.length > 0);

/** Les questions d'un assaut : même tirage de sujets pour toute la série, nombres différents pour chacun. */
async function draw(tx: Tx, t: { seed: number; kind: TournamentKind; round: number }, st: { academicLevelId: string; trackId: string | null }, fighterId: string): Promise<Assault> {
  const n = ARENA.questions[t.kind], base = ARENA.difficulty[t.round - 1] ?? 2;
  const normal = await poolAt(tx, st, base), hard = await poolAt(tx, st, Math.min(3, base + 1) as Difficulty);
  if (!normal.rows.length) throw new LearningError(404, "Aucune question disponible pour cet assaut.");
  const take = (p: typeof normal, count: number, tag: string): Question[] => {
    const mixed = new Rng(arenaSeed(t.seed, tag, t.round)).shuffle(p.rows), seen = new Set<string>();
    // une compétence différente à chaque question, tant qu'il y en a assez
    const spread = [...mixed.filter((r) => !seen.has(r.skillId) && seen.add(r.skillId)), ...mixed];
    return Array.from({ length: count }, (_, i) => { const r = spread[i % spread.length]!; return { generator: r.generator as GeneratorKey, difficulty: p.difficulty, seed: arenaSeed(t.seed, fighterId, tag, t.round, i), exerciseId: r.exerciseId, exerciseVersion: r.exerciseVersion, skillId: r.skillId }; });
  };
  const questions = take(normal, n, "coups");
  return { questions: questions.slice(0, n - 1), last: { safe: questions[n - 1]!, ultimate: take(hard, 1, "ultime")[0]! }, ultimate: null, results: [] };
}

const totalOf = (a: Assault) => a.questions.length + 1;
/** La question attendue ; null si l'élève doit d'abord choisir son dernier coup, ou si l'assaut est fini. */
function current(a: Assault): Question | null {
  const i = a.results.length;
  if (i < a.questions.length) return a.questions[i]!;
  return i === a.questions.length && a.ultimate !== null ? (a.ultimate ? a.last.ultimate : a.last.safe) : null;
}

/** L'élève et son combattant, encore debout dans l'assaut ouvert ; refus clair sinon. */
async function standing(userId: string, id: string, now: Date) {
  const f = await asUser(userId, (tx) => tx.arenaFighter.findFirst({ where: { tournamentId: id, studentId: userId }, include: { tournament: true } }));
  if (!f) throw new LearningError(404, "Tournoi introuvable.");
  const t = f.tournament;
  if (t.status !== "FIGHTING" || f.outRound !== null) throw new LearningError(409, "Ce tournoi n'attend plus ta réponse.");
  if (t.roundEndsAt && t.roundEndsAt.getTime() + GRACE <= now.getTime()) throw new LearningError(409, "Cet assaut est terminé.");
  return { f, t };
}

/** Commence l'assaut du moment (ou le reprend). */
export async function startAssault(userId: string, id: string, now = new Date()): Promise<void> {
  const st = await studentOf(userId);
  await sync(id, now);
  const { f, t } = await standing(userId, id, now);
  if (t.academicLevelId !== st.academicLevelId) throw new LearningError(403, "Ce tournoi est celui de ton ancienne classe.");
  const state = await asUser(userId, (tx) => draw(tx, t, st, f.id));
  await system("ouverture d'un assaut pour l'élève connecté (combattant vérifié)").arenaAssault.createMany({ data: [{ fighterId: f.id, studentId: userId, round: t.round, state: state as unknown as Prisma.InputJsonValue }], skipDuplicates: true });
}

type Locked = { id: string; state: Assault; power: number; ended_at: Date | null };
/** Verrouille l'assaut ouvert ; l'arbitre ne peut pas le fermer pendant ce temps. */
async function openAssault(tx: Tx, id: string, fighterId: string, round: number): Promise<Locked> {
  await lockShared(tx, `arena:${id}`);
  const t = await tx.arenaTournament.findUniqueOrThrow({ where: { id }, select: { round: true, status: true } });
  const [a] = await tx.$queryRaw<Locked[]>`SELECT id, state, power, ended_at FROM arena_assaults WHERE fighter_id = ${fighterId}::uuid AND round = ${round}::int FOR UPDATE`;
  if (!a || a.ended_at || t.round !== round || t.status !== "FIGHTING") throw new LearningError(409, "Cet assaut est terminé.");
  return a;
}

/** Dernier coup : frappe sûre, ou attaque ultime (question plus dure, puissance doublée). Le choix est définitif. */
export async function chooseLast(userId: string, id: string, ultimate: boolean, now = new Date()): Promise<void> {
  const { f, t } = await standing(userId, id, now);
  await system("choix du dernier coup par l'élève connecté").$transaction(async (tx) => {
    const a = await openAssault(tx, id, f.id, t.round);
    if (a.state.results.length !== a.state.questions.length || a.state.ultimate !== null) throw new LearningError(409, "Ce choix est déjà fait.");
    await tx.arenaAssault.update({ where: { id: a.id }, data: { state: { ...a.state, ultimate } as unknown as Prisma.InputJsonValue } });
  });
}

export type StrikeOutcome = { unreadable: string } | { verdict: Verdict; solution: string[]; review: Review; power: number; rewards: RewardSummary; view: ArenaView };

export async function submitStrike(userId: string, id: string, round: number, index: number, answer: unknown, hintsUsed: number, now = new Date(), lang: Lang = "fr"): Promise<StrikeOutcome> {
  const { f, t } = await standing(userId, id, now);
  if (t.round !== round) throw new LearningError(409, "Cet assaut est terminé.");
  const row = await asUser(userId, (tx) => tx.arenaAssault.findUnique({ where: { fighterId_round: { fighterId: f.id, round } } }));
  if (!row) throw new LearningError(404, "Assaut introuvable.");
  const st0 = row.state as unknown as Assault, q = current(st0);
  if (!q || st0.results.length !== index) throw new LearningError(409, "Ce coup a déjà été joué.");
  const inst = generate(q.generator, q.seed, q.difficulty), ql = localeOfGenerator(q.generator);
  const result = grade(inst.spec, answer, ql);
  if (result.status === "unreadable") return { unreadable: result.message };
  const hints = Math.max(0, Math.min(hintsOf({ ...inst, lang: ql }).length, Math.floor(Number(hintsUsed) || 0)));
  const [adaptive, rewardRules] = await Promise.all([loadRules(), loadRewardRules()]);

  const out = await system("coup de tournoi corrigé par le serveur").$transaction(async (tx) => {
    const a = await openAssault(tx, id, f.id, round);
    if (a.state.results.length !== index) throw new LearningError(409, "Ce coup a déjà été joué.");
    await lockStudent(tx, userId);
    const attempt = await tx.exerciseAttempt.create({
      select: { id: true },
      data: {
        studentId: userId, exerciseId: q.exerciseId, exerciseVersion: q.exerciseVersion, context: "GAME", contextId: a.id,
        params: { seed: q.seed, difficulty: q.difficulty, round: index, generator: q.generator, arena: true }, answer: answer as Prisma.InputJsonValue,
        isCorrect: result.correct, score: result.score, errorType: result.errorType, durationMs: 0, hintsUsed: hints, clientAttemptId: stableUuid(`arena:${a.id}:${index}`),
      },
    });
    await recordMastery(tx, userId, q.skillId, result, hints, adaptive, now, ql);
    const combo = (await tx.arenaFighter.findUniqueOrThrow({ where: { id: f.id }, select: { combo: true } })).combo;
    const blow = strike(combo, { score: result.score, hints, ultimate: index === a.state.questions.length && a.state.ultimate === true });
    const state: Assault = { ...a.state, results: [...a.state.results, { score: result.score, correct: result.correct, power: blow.power }] };
    await tx.arenaFighter.update({ where: { id: f.id }, data: { combo: blow.combo } });
    await tx.arenaAssault.update({ where: { id: a.id }, data: { state: state as unknown as Prisma.InputJsonValue, power: a.power + blow.power, endedAt: state.results.length >= totalOf(state) ? now : null } });
    const rewards = await award(tx, userId, [{ kind: "answer", attemptId: attempt.id, skillId: q.skillId, difficulty: q.difficulty, score: result.score, correct: result.correct, hintsUsed: hints }], rewardRules, now, lang);
    return { power: blow.power, rewards };
  });
  return { verdict: result, solution: inst.solution, review: reviewOf(inst.spec, inst.solution, q.generator, ql, index + q.seed), power: out.power, rewards: out.rewards, view: await arenaView(userId, id, now, lang) };
}

// ───────── ce que voit l'élève ─────────

export type FighterView = { id: string; name: string; short: string; look: Look; me: boolean; power: number; aura: 0 | 1 | 2 | 3; rounds: number[]; out: number | null; rank: number | null };
export type AssaultView = {
  round: number; total: number; power: number; results: { score: number; correct: boolean; power: number }[];
  /** Il faut choisir le dernier coup. */
  choose: boolean; ultimate: boolean; done: boolean;
  question: (ExerciseView & { index: number }) | null;
};
export type ArenaView = {
  id: string; kind: TournamentKind; status: "ENROLLING" | "FIGHTING" | "FINISHED" | "CANCELLED"; levelName: string;
  round: number; rounds: number; size: number; standing: number;
  /** Élèves de la classe inscrits. */
  students: number;
  /** Prochaine échéance (départ ou fin de l'assaut), et l'heure du serveur pour le compte à rebours. */
  until: string | null; now: string;
  /** Debout d'abord, puis du dernier tombé au premier. Les 24 premiers, et toujours l'élève. */
  fighters: FighterView[]; me: FighterView | null; assault: AssaultView | null;
  xp: number | null;
};

export async function arenaView(userId: string, id: string, now = new Date(), lang: Lang = "fr"): Promise<ArenaView> {
  // le droit d'abord (RLS), l'arbitrage ensuite
  if (!(await asUser(userId, (tx) => tx.arenaTournament.count({ where: { id } })))) throw new LearningError(404, "Tournoi introuvable.");
  await sync(id, now);
  const { t, mine, assault, all, students } = await asUser(userId, async (tx) => {
    const t = await tx.arenaTournament.findUniqueOrThrow({ where: { id }, include: { academicLevel: { select: { name: true } } } });
    const all = await tx.$queryRaw<{ id: string; me: boolean; fighter_seed: number; power: number; combo: number; round_powers: number[]; out_round: number | null; rank: number | null }[]>`
      SELECT * FROM (SELECT id, student_id IS NOT DISTINCT FROM ${userId}::uuid AS me, fighter_seed, power, combo, round_powers, out_round, rank,
        row_number() OVER (ORDER BY rank NULLS FIRST, power DESC, id) AS n FROM arena_fighters WHERE tournament_id = ${id}::uuid) x WHERE n <= 24 OR me ORDER BY n`;
    const mine = all.find((f) => f.me) ?? null;
    const assault = mine && t.status === "FIGHTING" ? await tx.arenaAssault.findUnique({ where: { fighterId_round: { fighterId: mine.id, round: t.round } } }) : null;
    return { t, mine, assault, all, students: await tx.arenaFighter.count({ where: { tournamentId: id, studentId: { not: null } } }) };
  });
  const standingNow = await asUser(userId, (tx) => tx.arenaFighter.count({ where: { tournamentId: id, outRound: null } }));
  const show = (f: (typeof all)[number]): FighterView => { const x = fighterOf(f.fighter_seed, lang); return { id: f.id, name: x.name, short: shortName(x.name), look: x.look, me: f.me, power: f.power, aura: auraOf(f.combo), rounds: f.round_powers, out: f.out_round, rank: f.rank }; };
  const fighters = all.map(show), me = mine ? show(mine) : null;
  const survived = me ? (me.out === null ? t.rounds : me.out - 1) : 0;
  return {
    id: t.id, kind: t.kind, status: t.status, levelName: t.academicLevel.name, round: t.round, rounds: t.rounds, size: t.size || all.length, standing: standingNow, students,
    until: (t.status === "ENROLLING" ? t.startsAt : t.status === "FIGHTING" ? t.roundEndsAt : null)?.toISOString() ?? null, now: now.toISOString(),
    fighters, me, assault: assault ? assaultView(assault.round, assault.state as unknown as Assault, assault.power) : null,
    xp: me && me.rank !== null ? tournamentXp(t.kind, me.rank, survived) : null,
  };
}

function assaultView(round: number, a: Assault, power: number): AssaultView {
  const q = current(a), i = a.results.length;
  return {
    round, total: totalOf(a), power, results: a.results, choose: i === a.questions.length && a.ultimate === null, ultimate: a.ultimate === true, done: i >= totalOf(a),
    question: q ? { ...viewOf("", { ...generate(q.generator, q.seed, q.difficulty), lang: localeOfGenerator(q.generator) }), index: i } : null,
  };
}

// ───────── accueil du tournoi ─────────

export type Champion = { name: string; look: Look; me: boolean; wins: number; weekly: number };
export type Hub = {
  levelName: string; me: { name: string; look: Look }; ready: boolean;
  quick: { id: string; standing: boolean } | null;
  /** Le grand tournoi où l'élève se bat encore ou qu'il peut suivre, puis celui qui prend des inscriptions. */
  weekly: { id: string; round: number; rounds: number; standing: number; size: number; until: string | null; mine: boolean; out: boolean; played: boolean } | null;
  next: { startsAt: string; enrolled: boolean; students: number; id: string | null };
  champions: Champion[]; past: { id: string; kind: TournamentKind; at: string; rank: number; size: number }[];
};

export async function arenaHub(userId: string, now = new Date(), lang: Lang = "fr"): Promise<Hub> {
  const st = await studentOf(userId), week = openWeek(await loadRewardRules(), now);
  // les tournois de la classe dont l'heure est passée, et ceux de l'élève
  const stale = await system("tournois de la classe à mettre à l'heure").arenaTournament.findMany({ where: { academicLevelId: st.academicLevelId, OR: [{ status: "ENROLLING", startsAt: { lte: now } }, { status: "FIGHTING", roundEndsAt: { lte: now } }] }, take: 10, orderBy: { startsAt: "asc" }, select: { id: true } });
  for (const s of stale) await sync(s.id, now);
  return asUser(userId, async (tx) => {
    const quick = await tx.arenaFighter.findFirst({ where: { studentId: userId, tournament: { kind: "QUICK", status: { in: ["ENROLLING", "FIGHTING"] } }, outRound: null }, orderBy: { createdAt: "desc" }, select: { tournamentId: true } });
    const w = await tx.arenaTournament.findFirst({ where: { academicLevelId: st.academicLevelId, kind: "WEEKLY", status: "FIGHTING" }, orderBy: { startsAt: "desc" }, include: { fighters: { where: { studentId: userId }, select: { outRound: true, assaults: { select: { round: true, endedAt: true } } } }, _count: { select: { fighters: { where: { outRound: null } } } } } });
    const n = await tx.arenaTournament.findFirst({ where: { academicLevelId: st.academicLevelId, kind: "WEEKLY", periodKey: week.key }, select: { id: true, fighters: { where: { studentId: userId }, select: { id: true } }, _count: { select: { fighters: { where: { studentId: { not: null } } } } } } });
    const past = await tx.arenaFighter.findMany({ where: { studentId: userId, rank: { not: null } }, orderBy: { createdAt: "desc" }, take: 5, select: { rank: true, tournament: { select: { id: true, kind: true, size: true, startsAt: true } } } });
    const ready = (await poolAt(tx, st, 1)).rows.length > 0, mine = w?.fighters[0], face = fighterOf(st.fighterSeed, lang);
    return {
      levelName: st.academicLevel!.name, me: face, ready, quick: quick ? { id: quick.tournamentId, standing: true } : null,
      weekly: w ? { id: w.id, round: w.round, rounds: w.rounds, standing: w._count.fighters, size: w.size, until: w.roundEndsAt?.toISOString() ?? null, mine: !!mine, out: !!mine && mine.outRound !== null, played: !!mine?.assaults.some((a) => a.round === w.round && a.endedAt) } : null,
      next: { startsAt: week.startsAt.toISOString(), enrolled: !!n?.fighters.length, students: n?._count.fighters ?? 0, id: n?.id ?? null },
      champions: await champions(st.academicLevelId, userId, lang),
      past: past.map((p) => ({ id: p.tournament.id, kind: p.tournament.kind, at: p.tournament.startsAt.toISOString(), rank: p.rank!, size: p.tournament.size })),
    };
  });
}

/** Les élèves de la classe qui ont gagné le plus de tournois, sous leur nom de combat ; ceux qui se sont retirés des classements n'y sont pas. */
async function champions(levelId: string, userId: string, lang: Lang): Promise<Champion[]> {
  const rows = await system("palmarès de la classe (noms de combat des élèves visibles)").$queryRaw<{ user_id: string; fighter_seed: number; wins: number; weekly: number }[]>`
    SELECT s.user_id, s.fighter_seed, count(*)::int AS wins, (count(*) FILTER (WHERE t.kind = 'WEEKLY'))::int AS weekly
    FROM arena_fighters f JOIN arena_tournaments t ON t.id = f.tournament_id JOIN students s ON s.user_id = f.student_id
    WHERE f.rank = 1 AND t.academic_level_id = ${levelId}::uuid AND s.academic_level_id = ${levelId}::uuid AND (s.leaderboard_opt_in OR s.user_id = ${userId}::uuid)
    GROUP BY 1, 2 ORDER BY 4 DESC, 3 DESC, 1 LIMIT 5`;
  return rows.map((r) => ({ ...fighterOf(r.fighter_seed, lang), me: r.user_id === userId, wins: r.wins, weekly: r.weekly }));
}

// ───────── nom de combat ─────────

/** Six combattants proposés pour une page de tirage ; mêmes propositions tant que la page est la même. */
export const proposals = (userId: string, page: number, lang: Lang = "fr") =>
  drawFighters(arenaSeed(1, userId, page), 6).map((seed) => ({ seed, ...fighterOf(seed, lang) }));

/** Seules les graines proposées à cet élève sont acceptées : le nom reste toujours composé par P2. */
export async function chooseFighter(userId: string, page: number, seed: number): Promise<void> {
  await studentOf(userId);
  if (!proposals(userId, page).some((p) => p.seed === seed)) throw new LearningError(403, "Ce combattant ne t'a pas été proposé.");
  await system("choix du combattant par l'élève connecté").student.update({ where: { userId }, data: { fighterSeed: seed } });
}
