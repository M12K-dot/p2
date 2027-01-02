import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import {
  FIGHTER_SEED_MAX, Rng, RuleError, arenaSeed, botScore, botSkill, copieDe, drawFighters, engineOf, fighterOf, generate, grade, holdBack, isExtraChapter, localeOfGenerator, matchXp, merit, shortName,
  type Engine, type Enonce, type Ev, type Fact, type Ligne, type Look, type Move, type Outcome, type Topic, type Verdict, type cartes,
} from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { asUser, system } from "../db";
import { SCIENCE_SUBJECTS } from "../billing/benefits";
import { QuotaExceeded, benefitsOf, consumeActivity, quotaMessage } from "../billing/entitlements";
import { AccountError, limitAttempts } from "../accounts/codes";
import { award, loadRewardRules, lockStudent, type RewardSummary } from "../gamification/service";
import { hintsOf, reviewOf, type Review } from "../learning/review";
import { LearningError, loadRules, recordMastery, viewOf, type ExerciseView } from "../learning/service";
import { stableUuid } from "../learning/token";
import { drawFacts } from "./affirmations";
import { REFUS_ECOLE } from "./refus-ecole";
import { classee, compterPartie, gains, reglagesDe, titreDe } from "./saisons";
import { REFUS_ROYAUME } from "./refus-royaume";
import { Basket, drawQuestion, poolOf, topicsOf, type Place, type Pool, type Question } from "./basket";
import { REFUS_COMPTOIR } from "./refus-comptoir";
import { matiereDe, saisonPour, type Matiere } from "./atelier";
import { REFUS_ATELIER } from "./refus-atelier";
import { REFUS_EPREUVES } from "./refus-epreuves";
import { REFUS_CITES } from "./refus-cites";
import { laisserAuMonde, regardPour } from "./cites/monde";
import { REFUS_PLATEAU } from "./refus-plateau";
import { REFUS_CARTES, aLui, coupDeCartes, exigeCartes, juger, paquetPour, revueDe, vueDe } from "./cent-cartes";
import { REFUS_DOMAINE } from "./refus-domaine";
import { assez, tireEnonces } from "./enonces";
import { REFUS_SIX } from "./refus-six";
import { rencontres } from "./rencontres";

/**
 * Les parties de tous les univers : salon, départ, manches, coupures, fin.
 *
 * Le moteur du mode (`@p2/pedagogy`, pur) dit les règles ; ce fichier tient l'horloge, les
 * sièges et les questions. Aucune tâche planifiée : chaque lecture appelle `sync`, qui ferme la
 * manche quand tout le monde a répondu ou que l'heure est passée. Un joueur absent deux manches
 * de suite est remplacé par un guerrier de l'arène, et reprend sa place en revenant.
 *
 * Restent sur le serveur : les réponses attendues, les rôles, les missions, et le fait qu'un
 * combattant n'est pas un élève. Les règles affichées disent que des guerriers de l'arène
 * prennent les places libres.
 */
type Lang = "fr" | "en";
type Json = Prisma.InputJsonValue;
const T = (lang: Lang) => (fr: string, en: string) => (lang === "en" ? en : fr);
/** Nom de matière tel qu'un élève le dit : sans la précision entre parenthèses du programme. */
export const subjectName = (s: { name: string; nameEn: string | null }, lang: Lang) => (lang === "en" ? s.nameEn ?? s.name : s.name).replace(/\s*\(.*\)$/, "");
const GRACE = 4_000, AWAY_TURNS = 2, OPEN_SECONDS = 40;
const lock = (tx: Tx, id: string) => tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`match:${id}`}))::text`;
const newSeed = () => randomInt(1, FIGHTER_SEED_MAX);
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const missing = (lang: Lang) => new LearningError(404, T(lang)("Partie introuvable.", "Game not found."));

/** Secondes ajoutées à chaque manche : le temps d'entrer dans la salle, puis de raconter la manche d'avant. Le même pour tous, que l'on joue en 3D (récits plus longs) ou en Classique. */
export const RECIT = 12;
export const SECONDS = [90, 150, 240] as const;
export const Config = z.object({
  variant: z.string().max(20).default(""), short: z.boolean().default(false),
  /** Durée d'une manche à plusieurs ; 0 : sans limite. Seul, il n'y a jamais d'horloge. */
  seconds: z.union([z.literal(0), z.literal(90), z.literal(150), z.literal(240)]).default(150),
  /** Équipes : au choix des joueurs, ou une classe contre ceux qui ont le code. */
  split: z.enum(["libre", "classes"]).default("libre"),
  /** Règles changées pour cette partie, parmi celles que le mode ouvre (`tunable`). */
  tune: z.record(z.string().max(30), z.number()).default({}),
  /** Niveau choisi des guerriers de l'arène, de 1 à 3 ; 0 : variés. */
  rivals: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).default(0),
  /** Des spectateurs peuvent entrer. */
  watch: z.boolean().default(false),
  /** Cent Cartes : plus de temps pour regarder et pour toucher, la vitesse ne départage plus. */
  calme: z.boolean().default(false),
});
export type Config = z.infer<typeof Config>;
/** Les règles d'une partie : celles du mode, plus les changements permis. Hors bornes : refusé. */
export function tunedRules(e: Engine, base: unknown, tune: Config["tune"]): unknown {
  if (Object.keys(tune).some((k) => !e.tunable?.includes(k))) throw new LearningError(422, "Cette règle ne se change pas ici.");
  const r = e.rules.safeParse({ ...(base as object), ...tune });
  if (!r.success) throw new LearningError(422, "Une règle sort des limites permises.");
  return r.data;
}
const RIVALS = [null, [0.4, 0.55], [0.58, 0.72], [0.78, 0.92]] as const;

type Log = { turn: number; events: Ev[] };
/** Tout ce que le navigateur ne doit pas savoir. `skill` : niveau de chaque guerrier. */
type Secret = { engine: unknown; topics: Topic[]; skill: number[]; misses: number[]; away: boolean[]; log: Log[]; signals: { seat: number; key: number; turn: number }[]; turnAt: string; outcome: Outcome | null; /** Monde partagé que cette partie agrandira. */ world?: World };
type MatchRow = Prisma.MatchGetPayload<{ include: { mode: { include: { universe: true } }; seats: true } }>;
const FULL = { mode: { include: { universe: true } }, seats: { orderBy: { position: "asc" as const } } };

export async function studentOf(userId: string) {
  const st = await asUser(userId, (tx) => tx.student.findUnique({ where: { userId }, select: { userId: true, academicLevelId: true, trackId: true, fighterSeed: true, academicLevel: { select: { name: true } } } }));
  if (!st) throw new LearningError(403, "Réservé aux élèves.");
  if (!st.academicLevelId || !st.academicLevel) throw new LearningError(403, "Ta classe n'est pas renseignée.");
  return { ...st, academicLevelId: st.academicLevelId, levelName: st.academicLevel.name };
}
type Student = Awaited<ReturnType<typeof studentOf>>;

const engineFor = (m: { mode: { code: string; universe: { code: string } } }): Engine => {
  const e = engineOf(m.mode.universe.code, m.mode.code);
  if (!e) throw new LearningError(404, "Ce mode n'est pas encore construit.");
  return e;
};
/** Le mode publié, ou 404 : un mode en construction ou coupé n'existe pas pour un joueur. */
export async function openMode(tx: Tx, universe: string, code: string) {
  const mode = await tx.playMode.findFirst({ where: { code, status: "PUBLISHED", universe: { code: universe, status: "PUBLISHED" } }, include: { universe: true } });
  if (!mode || !engineOf(universe, code)) throw new LearningError(404, "Mode introuvable.");
  return mode;
}
export async function pay(tx: Tx, userId: string, now: Date, lang: Lang) {
  try { await consumeActivity(tx, userId, now); } catch (e) { if (e instanceof QuotaExceeded) throw new LearningError(402, quotaMessage(e, lang)); throw e; }
}

/** Les exercices de l'élève, sans les matières que son abonnement ne couvre pas. */
export async function poolFor(tx: Tx, userId: string, place: Place) {
  const pool = await poolOf(tx, place);
  if (!pool.rows.some((r) => SCIENCE_SUBJECTS.has(r.subject)) || (await benefitsOf(system("droits d'accès d'un joueur"), userId)).has("sciences")) return pool;
  const open = (r: { subject: string }) => !SCIENCE_SUBJECTS.has(r.subject);
  return { rows: pool.rows.filter(open), chapters: pool.chapters.filter(open) };
}

// ───────── ouvrir, rejoindre ─────────

export type NewMatch = { universe: string; mode: string; access: "SOLO" | "LEVEL" | "CODE"; basket: unknown; config: unknown };

/** Un élève ouvre une partie : seul, avec son niveau, ou avec un code. */
export async function createMatch(userId: string, o: NewMatch, now = new Date(), lang: Lang = "fr"): Promise<string> {
  const st = await studentOf(userId), basket = Basket.parse(o.basket), config = Config.parse(o.config), t = T(lang);
  const { mode, topics, pool, ready } = await asUser(userId, async (tx) => { const mode = await openMode(tx, o.universe, o.mode), pool = await poolFor(tx, userId, st), e = engineFor({ mode });
    return { mode, pool, ready: !e.stock || (await matiereDe(tx, e, { assis: [{ place: st, pool }], basket, seats: e.seats.max, short: config.short, rules: e.rules.parse({}), seed: 1 })) !== null, topics: topicsOf(pool, basket, { whole: false, withShapes: false }) }; });
  if (!topics.length || !ready) throw new LearningError(404, t("Aucune question n'est prête avec ce choix. Prends une autre matière.", "No question is ready for that choice. Pick another subject."));
  const e = engineFor({ mode });
  if (config.variant && !e.variants.includes(config.variant)) throw new LearningError(422, t("Variante inconnue.", "Unknown variant."));
  tunedRules(e, {}, config.tune);
  if (e.facts && !e.sansFaits) await enoughFacts(userId, st, basket, e, config, lang);
  await exigeCartes(e, pool, basket, config, lang);
  verifieEnonces(pool, e, basket, config, lang);
  if (o.access === "LEVEL" && Object.keys(config.tune).length) await onCouncil(userId, mode.universeId, st.academicLevelId, now, t);
  return system("ouverture d'une partie par l'élève connecté").$transaction(async (tx) => {
    // deux touchers sur « Jouer » : la partie en attente qu'on vient d'ouvrir sert
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`match-host:${userId}`}))::text`;
    const twin = await tx.match.findFirst({ where: { hostUserId: userId, modeId: mode.id, access: o.access, createdAt: { gt: new Date(now.getTime() - 3_000) }, status: { in: ["LOBBY", "PLAYING"] } }, select: { id: true } });
    if (twin) return twin.id;
    if (o.access === "LEVEL" && !Object.keys(config.tune).length) { const open = await joinOpen(tx, mode.id, st, now, lang); if (open) return open; }
    await pay(tx, userId, now, lang);
    const m = await tx.match.create({
      data: {
        modeId: mode.id, modeVersion: mode.version, hostUserId: userId, access: o.access, academicLevelId: st.academicLevelId, basket: basket as Json, config: config as Json, seed: newSeed(), createdAt: now,
        code: o.access === "CODE" ? await freeCode(tx) : null, startsAt: o.access === "LEVEL" ? new Date(now.getTime() + OPEN_SECONDS * 1000) : o.access === "SOLO" ? now : null,
        seats: { create: { position: 0, studentId: userId, fighterSeed: st.fighterSeed, lastSeenAt: now } },
      }, select: { id: true },
    });
    return m.id;
  });
}
type Say = ReturnType<typeof T>;
/** Proposer ses règles à tout un niveau : le privilège de son conseil. */
async function onCouncil(userId: string, universeId: string, levelId: string, now: Date, t: Say): Promise<void> {
  const ok = await system("siège au conseil de l'élève connecté").$transaction(async (tx) => { const c = await reglagesDe(tx, universeId); return !!c && !!(await titreDe(tx, universeId, userId, levelId, c, now)); });
  if (!ok) throw new LearningError(403, t("Seul le conseil de ton niveau propose ses règles à tout le monde. Joue-les avec un code.", "Only your level's council may offer house rules to everyone. Play yours with a code."));
}
/** Un mode à affirmations a besoin d'assez de cartes : on le dit avant d'ouvrir, pas au départ. */
async function enoughFacts(userId: string, st: Student, basket: Basket, e: Engine, c: Config, lang: Lang): Promise<void> {
  const pool = await asUser(userId, (tx) => poolFor(tx, userId, st)), n = e.facts!({ seats: Math.max(e.seats.min, e.seats.fill), short: c.short, rules: tunedRules(e, {}, c.tune) });
  if (drawFacts(pool, topicsOf(pool, basket, { whole: false, withShapes: false }), basket.difficulty, n, 1).length < n) throw new LearningError(404, REFUS_ROYAUME["sans-affirmation"]![lang === "en" ? 1 : 0]);
}
/** Un mode qui montre des énoncés n'ouvre que si le choix en offre assez, et le dit avant de compter la partie. */
export function verifieEnonces(pool: Pool, e: Engine, basket: Basket, c: Config, lang: Lang): void {
  if (!e.enonces) return;
  const n = assez(e.enonces({ seats: Math.max(e.seats.min, e.seats.fill), short: c.short, rules: e.rules.parse({}) }));
  if (tireEnonces(pool, topicsOf(pool, basket, { whole: false, withShapes: false }), basket.difficulty, n, 1).length < n) throw new LearningError(404, T(lang)(...REFUS_SIX["sans-enonce"]!));
}
async function freeCode(tx: Tx): Promise<string> {
  for (let i = 0; i < 20; i++) { const code = newCode(); if (!(await tx.match.count({ where: { code } }))) return code; }
  throw new Error("aucun code libre");
}
/** Une partie ouverte à ce niveau, dans ce mode, qui attend encore du monde. */
async function joinOpen(tx: Tx, modeId: string, st: Student, now: Date, lang: Lang): Promise<string | null> {
  const open = await tx.match.findMany({ where: { modeId, access: "LEVEL", status: "LOBBY", academicLevelId: st.academicLevelId, startsAt: { gt: new Date(now.getTime() + 2_000) } }, orderBy: { startsAt: "asc" }, take: 8, select: { id: true, config: true } });
  // on ne tombe jamais par hasard dans une partie aux règles changées : on y entre en la choisissant
  for (const m of open) if (!Object.keys((m.config as Partial<Config>).tune ?? {}).length) if (await sit(tx, m.id, st, now, lang)) return m.id;
  return null;
}

/** Prend un siège, si la partie attend encore et qu'il en reste. Rejouable : le même élève garde le sien. */
async function sit(tx: Tx, id: string, st: Student, now: Date, lang: Lang, team?: number): Promise<boolean> {
  await lock(tx, id);
  const m = await tx.match.findUniqueOrThrow({ where: { id }, include: FULL }), e = engineFor(m);
  if (m.seats.some((s) => s.studentId === st.userId)) return true;
  if (m.status !== "LOBBY" || m.seats.length >= e.seats.max) return false;
  await pay(tx, st.userId, now, lang);
  const size = (t: number) => m.seats.filter((s) => s.team === t).length;
  await tx.matchSeat.create({ data: { matchId: id, position: Math.max(-1, ...m.seats.map((s) => s.position)) + 1, studentId: st.userId, fighterSeed: st.fighterSeed, lastSeenAt: now, team: e.teams ? team ?? (size(1) < size(0) ? 1 : 0) : 0 } });
  await tx.matchWatcher.deleteMany({ where: { matchId: id, studentId: st.userId } });
  await tx.match.update({ where: { id }, data: { version: { increment: 1 } } });
  return true;
}

/** Rejoint par code. Les essais sont limités ; un code faux ne dit rien de plus. */
export async function joinByCode(userId: string, raw: string, now = new Date(), lang: Lang = "fr"): Promise<string> {
  const st = await studentOf(userId), t = T(lang), db = system("partie cherchée par son code, pour l'élève connecté");
  try { await limitAttempts(db, `partie:${userId}`, now); } catch (e) { if (e instanceof AccountError) throw new LearningError(429, t("Trop d'essais. Réessaie dans un quart d'heure.", "Too many tries. Try again in fifteen minutes.")); throw e; }
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^[A-Z2-9]{6}$/.test(code) ? await db.match.findUnique({ where: { code }, include: { mode: { include: { universe: true } }, seats: { where: { studentId: userId }, select: { id: true } } } }) : null;
  if (!m || m.status === "CANCELLED" || m.status === "FINISHED") throw new LearningError(404, t("Aucune partie n'attend avec ce code.", "No game is waiting with that code."));
  if (m.seats.length) return m.id;
  const config = m.config as Config;
  if (m.academicLevelId && m.academicLevelId !== st.academicLevelId) throw new LearningError(403, t("Cette partie est pour une autre classe.", "This game is for another class."));
  // « classe contre classe » d'un enseignant : ses élèves d'un côté, ceux qui ont le code de l'autre
  const mine = m.classId ? await db.classMembership.count({ where: { classId: m.classId, studentId: userId, status: "ACTIVE" } }) : 0;
  const ok = await db.$transaction((tx) => sit(tx, m.id, st, now, lang, config.split === "classes" ? (mine ? 0 : 1) : undefined));
  if (!ok) throw new LearningError(409, t("Cette partie est complète ou déjà commencée.", "This game is full or has already started."));
  return m.id;
}

// ───────── regarder ─────────

export const WATCHERS = 40;
/** Entre comme spectateur, par code : la partie doit l'accepter. Il ne voit que ce que tout le monde voit. */
export async function watchByCode(userId: string, raw: string, now = new Date(), lang: Lang = "fr"): Promise<string> {
  await studentOf(userId);
  const t = T(lang), db = system("partie à regarder cherchée par son code, pour l'élève connecté");
  try { await limitAttempts(db, `partie:${userId}`, now); } catch (e) { if (e instanceof AccountError) throw new LearningError(429, t("Trop d'essais. Réessaie dans un quart d'heure.", "Too many tries. Try again in fifteen minutes.")); throw e; }
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, ""), m = /^[A-Z2-9]{6}$/.test(code) ? await db.match.findUnique({ where: { code }, select: { id: true, status: true, config: true } }) : null;
  if (!m || !(m.config as Partial<Config>).watch || (m.status !== "LOBBY" && m.status !== "PLAYING")) throw new LearningError(404, t("Aucune partie ouverte aux spectateurs avec ce code.", "No game open to spectators with that code."));
  await seatWatcher(userId, m.id, t); return m.id;
}
/** Regarde une partie de son niveau, ou de sa classe, que son hôte a ouverte aux spectateurs. */
export async function watchMatch(userId: string, id: string, lang: Lang = "fr"): Promise<void> {
  const st = await studentOf(userId), t = T(lang), db = system("partie à regarder : niveau de l'élève vérifié ici");
  const m = await db.match.findFirst({ where: { id, access: "LEVEL", academicLevelId: st.academicLevelId, status: { in: ["LOBBY", "PLAYING"] } }, select: { config: true } });
  if (!m || !(m.config as Partial<Config>).watch) throw missing(lang);
  await seatWatcher(userId, id, t);
}
async function seatWatcher(userId: string, id: string, t: Say): Promise<void> {
  await system("place de spectateur pour l'élève connecté").$transaction(async (tx) => {
    await lock(tx, id);
    if (await tx.matchSeat.count({ where: { matchId: id, studentId: userId } })) return;
    if (await tx.matchWatcher.count({ where: { matchId: id, studentId: userId } })) return;
    if ((await tx.matchWatcher.count({ where: { matchId: id } })) >= WATCHERS) throw new LearningError(409, t("Il n'y a plus de place dans la tribune.", "The stands are full."));
    await tx.matchWatcher.create({ data: { matchId: id, studentId: userId } });
    await tx.match.update({ where: { id }, data: { version: { increment: 1 } } });
  });
}
export async function stopWatching(userId: string, id: string): Promise<void> {
  await system("départ d'un spectateur connecté").matchWatcher.deleteMany({ where: { matchId: id, studentId: userId } });
}

/** Rejoint la partie que l'enseignant a ouverte pour la classe de l'élève. */
export async function joinClassMatch(userId: string, id: string, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const st = await studentOf(userId), t = T(lang);
  const m = await asUser(userId, (tx) => tx.match.findUnique({ where: { id }, select: { id: true, access: true, classId: true, rivalClassId: true, config: true } }));
  if (!m || m.access !== "CLASS") throw missing(lang);
  const db = system("élève de la classe vérifié avant d'entrer dans la partie de l'enseignant");
  const classes = (await db.classMembership.findMany({ where: { studentId: userId, status: "ACTIVE", classId: { in: [m.classId, m.rivalClassId].filter((x): x is string => !!x) } }, select: { classId: true } })).map((x) => x.classId);
  if (!classes.length) throw missing(lang);
  const ok = await db.$transaction((tx) => sit(tx, id, st, now, lang, (m.config as Config).split === "classes" ? (classes.includes(m.classId!) ? 0 : 1) : undefined));
  if (!ok) throw new LearningError(409, t("Cette partie est complète ou déjà commencée.", "This game is full or has already started."));
}

/** Entre dans une partie ouverte à son niveau, vue dans la liste. */
export async function joinLevelMatch(userId: string, id: string, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const st = await studentOf(userId);
  const m = await asUser(userId, (tx) => tx.match.findFirst({ where: { id, access: "LEVEL", academicLevelId: st.academicLevelId }, select: { id: true } }));
  if (!m) throw missing(lang);
  if (!(await system("élève du même niveau, vérifié").$transaction((tx) => sit(tx, id, st, now, lang)))) throw new LearningError(409, T(lang)("Cette partie est complète ou déjà commencée.", "This game is full or has already started."));
}

// ───────── salon ─────────

async function seatOf(userId: string, id: string, lang: Lang) {
  const s = await asUser(userId, (tx) => tx.matchSeat.findUnique({ where: { matchId_studentId: { matchId: id, studentId: userId } } }));
  if (!s) throw missing(lang);
  return s;
}
/** Change de camp avant le départ, quand les équipes sont libres. */
export async function switchTeam(userId: string, id: string, lang: Lang = "fr"): Promise<void> {
  const s = await seatOf(userId, id, lang);
  await system("changement de camp par l'élève assis").$transaction(async (tx) => {
    await lock(tx, id);
    const m = await tx.match.findUniqueOrThrow({ where: { id }, include: FULL });
    if (m.status !== "LOBBY" || !engineFor(m).teams || (m.config as Config).split === "classes") throw new LearningError(409, T(lang)("Les équipes ne changent plus.", "Teams can no longer change."));
    await tx.matchSeat.update({ where: { id: s.id }, data: { team: 1 - s.team } });
    await tx.match.update({ where: { id }, data: { version: { increment: 1 } } });
  });
}
/** Quitter. Au salon, le siège se libère ; en jeu, un guerrier prend la suite et la place reste gardée. */
export async function leaveMatch(userId: string, id: string, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const mine = await seatOf(userId, id, lang);
  await system("départ de l'élève assis").$transaction(async (tx) => {
    await lock(tx, id);
    const m = await tx.match.findUniqueOrThrow({ where: { id }, include: { ...FULL, secret: true } }), others = m.seats.filter((s) => s.studentId && s.id !== mine.id && !s.leftAt);
    if (m.status === "LOBBY") {
      await tx.matchSeat.delete({ where: { id: mine.id } });
      // celui qui avait ouvert le salon s'en va : le suivant le tient, ou il ferme
      const host = m.access === "CLASS" || m.hostUserId !== userId ? undefined : others[0]?.studentId;
      await tx.match.update({ where: { id }, data: { version: { increment: 1 }, ...(host ? { hostUserId: host } : {}), ...(!others.length && m.access !== "CLASS" ? { status: "CANCELLED", finishedAt: now } : {}) } });
    } else if (m.status === "PLAYING") {
      await tx.matchSeat.update({ where: { id: mine.id }, data: { leftAt: now } });
      if (!others.length && m.access !== "CLASS") { await tx.match.update({ where: { id }, data: { status: "CANCELLED", finishedAt: now, version: { increment: 1 } } }); return; }
      const s = m.secret!.state as unknown as Secret; s.away[m.seats.findIndex((x) => x.id === mine.id)] = true;
      await save(tx, id, s, {});
    }
  });
  await sync(id, now);
}

/** Lance la partie : celui qui l'a ouverte, élève ou enseignant. */
export async function startMatch(userId: string, id: string, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const seen = await asUser(userId, (tx) => tx.match.findUnique({ where: { id }, select: { hostUserId: true } }));
  if (!seen) throw missing(lang);
  if (seen.hostUserId !== userId) throw new LearningError(403, T(lang)("Seule la personne qui a ouvert la partie peut la lancer.", "Only the person who opened the game can start it."));
  await system("départ demandé par l'hôte vérifié").$transaction(async (tx) => {
    await lock(tx, id);
    const m = await tx.match.findUniqueOrThrow({ where: { id }, include: FULL });
    if (m.status !== "LOBBY") return;
    if (!m.seats.some((s) => s.studentId)) throw new LearningError(409, T(lang)("Personne n'est encore entré.", "Nobody has joined yet."));
    await begin(tx, m, now);
  }, { timeout: 30_000, maxWait: 10_000 });
}

async function save(tx: Tx, id: string, s: Secret, data: Prisma.MatchUpdateInput) {
  await tx.matchState.upsert({ where: { matchId: id }, create: { matchId: id, state: s as unknown as Json }, update: { state: s as unknown as Json } });
  await tx.match.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
}

/** Le départ : les guerriers prennent les places libres, le moteur distribue rôles, plan et sujets. */
async function begin(tx: Tx, m: MatchRow, now: Date): Promise<void> {
  const e = engineFor(m), basket = Basket.parse(m.basket), config = Config.parse(m.config), r = new Rng(arenaSeed(m.seed, "sieges"));
  const version = await tx.playModeVersion.findUnique({ where: { modeId_version: { modeId: m.modeId, version: m.modeVersion } } });
  if (!version) throw new Error(`règles absentes : ${m.mode.code} v${m.modeVersion}`);
  const people = m.seats, seats = people.map((s, position) => ({ id: s.id, position, team: s.team }));
  // seul, on joue aux modes qui le permettent sans compagnon ; à plusieurs, on complète jusqu'au nombre conseillé
  // un mode peut demander un nombre de places précis (par paires, par huit) : c'est alors lui qui compte
  let free = Math.max(0, Math.min(e.seats.max, e.room?.(people.length) ?? Math.max(e.seats.min, e.seats.fill)) - people.length);
  const size = (t: number) => seats.filter((s) => s.team === t).length;
  // des équipes de `by`, par ordre des sièges : la dernière se complète aussi
  if (e.by) free = Math.min(e.seats.max, Math.ceil((people.length + free) / e.by) * e.by) - people.length;
  if (e.teams) free = Math.max(free, Math.abs(size(0) - size(1)) + (people.length === 1 ? 1 : 0));
  const faces = drawFighters(arenaSeed(m.seed, "visages"), free, people.map((p) => p.fighterSeed)), extra: { position: number; team: number; fighterSeed: number }[] = [];
  for (let i = 0; i < free; i++) { const team = e.teams ? (size(1) < size(0) ? 1 : 0) : 0; extra.push({ position: people.length + i, team, fighterSeed: faces[i]! }); seats.push({ id: "", position: people.length + i, team }); }
  for (const s of seats) if (s.id && people[s.position]!.position !== s.position) await tx.matchSeat.update({ where: { id: s.id }, data: { position: s.position } });
  if (extra.length) await tx.matchSeat.createMany({ data: extra.map((x) => ({ ...x, matchId: m.id })) });

  const rules = tunedRules(e, version.rules, config.tune) as { niveau?: number }, house = await reglagesDe(tx, m.mode.universeId), eleves = seats.map((_, i) => people[i]?.studentId ?? null);
  if (config.rivals && typeof rules.niveau === "number") rules.niveau = config.rivals;
  // un mode qui fabrique à partir des leçons reçoit ses pièces ; ses questions portent sur les mêmes leçons
  const matiere: Matiere | null = e.stock ? await matiereDe(tx, e, { assis: await Promise.all((await placesOf(tx, m)).map(async (p) => ({ place: p, pool: await poolFor(tx, p.userId, p) }))), basket, seats: seats.length, short: config.short, rules, seed: m.seed, modeId: m.modeId, levelId: m.academicLevelId, eleves: eleves.filter((x) => x !== null) }) : null;
  const topics = e.stock ? matiere?.topics ?? [] : await matchTopics(tx, m, basket, m.mode.code === "les-defenses" || !!e.shapes);
  if (!topics.length) { await tx.match.update({ where: { id: m.id }, data: { status: "CANCELLED", finishedAt: now, version: { increment: 1 } } }); return; }
  const paquet = e.cartes ? await paquetPour(basket, e.cartes({ rules: e.rules.parse(version.rules), short: config.short, seats: seats.length }), arenaSeed(m.seed, "paquet"), (b) => matchRows(tx, m, b)) : null;
  const band = RIVALS[config.rivals], skill = seats.map(() => (band ? Math.round((band[0] + (band[1] - band[0]) * r.next()) * 1000) / 1000 : botSkill(r))), week = Math.floor((now.getTime() / 86_400_000 + 3) / 7);
  const facts = e.facts ? await matchFacts(tx, m, topics, basket, e.facts({ seats: seats.length, short: config.short, rules })) : null;
  if (facts && !facts.length && !e.sansFaits) { await tx.match.update({ where: { id: m.id }, data: { status: "CANCELLED", finishedAt: now, version: { increment: 1 } } }); return; }
  const home: World | null = e.shared && m.academicLevelId ? { modeId: m.modeId, academicLevelId: m.academicLevelId, season: e.shared.season(week) } : null;
  const world = home ? await readWorld(tx, home) : null;
  const missed = e.recall ? { missed: await missedTopics(tx, people.flatMap((p) => (p.studentId ? [p.studentId] : [])), topics, now) } : {};
  const pieces = matiere ? { stock: matiere.stock, vitrine: matiere.vitrine, saison: await saisonPour(tx, e, { modeId: m.modeId, levelId: m.academicLevelId, eleves }, now) } : {};
  // les Cités Libres se jouent sur la carte du monde qui dure
  const monde = await regardPour(tx, m, seats.length, now);
  const pret = () => e.setup({ seed: arenaSeed(m.seed, "moteur"), seats: seats.map((s, i) => ({ bot: i >= people.length, skill: skill[i]!, team: s.team })), topics, rules, difficulty: basket.difficulty, variant: config.variant || e.variants[0]!, short: config.short, week, ...(facts ? { facts } : {}), ...pieces, ...missed, ...(home ? { world } : {}), ...(monde ? { monde } : {}), ...(paquet ? { paquet, calme: config.calme } : {}), ...(enonces ? { enonces } : {}), ...passe, ...(house ? { temperaments: house.adversaires } : {}) });
  const enonces = e.enonces ? await matchEnonces(tx, m, topics, basket, e.enonces({ seats: seats.length, short: config.short, rules })) : null;
  if (enonces && !enonces.length) { await tx.match.update({ where: { id: m.id }, data: { status: "CANCELLED", finishedAt: now, version: { increment: 1 } } }); return; }
  const passe = e.memoire ? { passe: await rencontres(tx, m) } : {};
  let engine: unknown; try { engine = pret(); } catch (x) { if (!paquet || !(x instanceof RuleError) || x.code !== "sans-sujet") throw x; await tx.match.update({ where: { id: m.id }, data: { status: "CANCELLED", finishedAt: now, version: { increment: 1 } } }); return; }
  const s: Secret = { ...(home ? { world: home } : {}), engine, topics, skill, misses: seats.map(() => 0), away: seats.map(() => false), log: [], signals: [], turnAt: now.toISOString(), outcome: null };
  await save(tx, m.id, s, { status: "PLAYING", startedAt: now, turn: 1, turnEndsAt: deadline(m, people.length, config, now) });
}
const deadline = (m: { access: string }, present: number, c: Config, now: Date) => (c.seconds && (present > 1 || (m.access === "CLASS" && present > 0)) ? new Date(now.getTime() + (c.seconds + RECIT) * 1000) : null);

/** Le monde partagé d'un mode : un par niveau et par saison. */
type World = { modeId: string; academicLevelId: string; season: number };
const readWorld = async (tx: Tx, w: World): Promise<unknown> => (await tx.sharedWorld.findUnique({ where: { modeId_academicLevelId_season: w }, select: { state: true } }))?.state ?? null;
/** Une partie finie y laisse ce qu'elle a bâti, une seule fois, à la suite des autres. */
async function leaveInWorld(tx: Tx, w: World, gift: unknown, add: (world: unknown, gift: unknown) => unknown): Promise<void> {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`monde:${w.modeId}:${w.academicLevelId}:${w.season}`}))::text`;
  const state = add(await readWorld(tx, w), gift) as Json;
  await tx.sharedWorld.upsert({ where: { modeId_academicLevelId_season: w }, create: { ...w, state, matches: 1 }, update: { state, matches: { increment: 1 } } });
}

/** Les affirmations d'une partie, au programme du premier joueur ; vide si, même en élargissant, il en manque. */
async function matchFacts(tx: Tx, m: MatchRow, topics: Topic[], basket: Basket, n: number): Promise<Fact[]> {
  const first = m.seats.find((s) => s.studentId)!.studentId!, st = await tx.student.findUniqueOrThrow({ where: { userId: first }, select: { academicLevelId: true, trackId: true } }), pool = await poolFor(tx, first, { academicLevelId: st.academicLevelId!, trackId: st.trackId });
  const got = drawFacts(pool, topics, basket.difficulty, n, m.seed); if (got.length >= n) return got;
  // plus de joueurs que prévu pour un petit panier : on complète avec les autres matières de la classe
  const more = drawFacts(pool, topicsOf(pool, { subjects: [], chapters: [], difficulty: basket.difficulty }, { whole: false, withShapes: false }), basket.difficulty, n, m.seed + 1);
  const all = [...got, ...more.filter((x) => !got.some((g) => g.ask === x.ask && g.left === x.left))]; return all.length >= n ? all.slice(0, n) : [];
}
/** Les énoncés d'une partie, au programme du premier joueur ; vide si, même en élargissant aux autres matières, il en manque. */
async function matchEnonces(tx: Tx, m: MatchRow, topics: readonly Topic[], basket: Basket, n: number): Promise<Enonce[]> {
  const first = m.seats.find((s) => s.studentId)!.studentId!, st = await tx.student.findUniqueOrThrow({ where: { userId: first }, select: { academicLevelId: true, trackId: true } }), pool = await poolFor(tx, first, { academicLevelId: st.academicLevelId!, trackId: st.trackId });
  const got = tireEnonces(pool, topics, basket.difficulty, n, m.seed); if (got.length >= assez(n)) return got;
  const more = tireEnonces(pool, topicsOf(pool, { subjects: [], chapters: [], difficulty: basket.difficulty }, { whole: false, withShapes: false }), basket.difficulty, n, m.seed + 1);
  const all = [...got, ...more.filter((x) => !got.some((g) => g.texte === x.texte))].slice(0, n); return all.length >= assez(n) ? all : [];
}
/** Les classes et séries autour de la table, chacune avec un de ses élèves. */
async function placesOf(tx: Tx, m: MatchRow): Promise<(Place & { userId: string })[]> {
  const people = await tx.student.findMany({ where: { userId: { in: m.seats.flatMap((s) => (s.studentId ? [s.studentId] : [])) } }, select: { userId: true, academicLevelId: true, trackId: true } });
  return [...new Map(people.filter((p) => p.academicLevelId).map((p) => [`${p.academicLevelId}/${p.trackId ?? ""}`, { userId: p.userId, academicLevelId: p.academicLevelId!, trackId: p.trackId }])).values()];
}
/** Les sujets de la partie : les chapitres d'un même niveau, ou les matières communes de plusieurs. */
async function matchTopics(tx: Tx, m: MatchRow, basket: Basket, withShapes: boolean): Promise<Topic[]> {
  const places = await placesOf(tx, m);
  const levels = new Set(places.map((p) => p.academicLevelId)), whole = levels.size > 1, all: Topic[][] = [];
  for (const p of places) all.push(topicsOf(await poolFor(tx, p.userId, p), whole ? { ...basket, chapters: [] } : basket, { whole, withShapes }));
  // ce que tous ont à leur programme ; à défaut, ce que le premier a
  const [first = [], ...rest] = all, shared = first.filter((t) => rest.every((ts) => ts.some((x) => x.id === t.id)));
  return shared.length ? shared : first;
}

/** Les exercices d'une partie de cartes : ceux des sujets communs, dans le programme du premier élève. */
async function matchRows(tx: Tx, m: MatchRow, basket: Basket) {
  const ids = new Set((await matchTopics(tx, m, basket, false)).map((t) => t.id)), first = m.seats.find((s) => s.studentId)!.studentId!, p = await tx.student.findUniqueOrThrow({ where: { userId: first }, select: { academicLevelId: true, trackId: true } });
  return (await poolFor(tx, first, { academicLevelId: p.academicLevelId!, trackId: p.trackId })).rows.filter((r) => ids.has(`c:${r.chapterId}`) || ids.has(`s:${r.subject}`));
}

/** Les sujets où les élèves assis se sont trompés le plus ces trente derniers jours : de quoi prendre sa revanche. */
async function missedTopics(tx: Tx, students: string[], topics: readonly Topic[], now: Date): Promise<string[]> {
  const rows = await tx.exerciseAttempt.findMany({ where: { studentId: { in: students }, isCorrect: false, createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } }, orderBy: { createdAt: "desc" }, take: 200, select: { exercise: { select: { chapterId: true, chapter: { select: { subject: { select: { code: true } } } } } } } });
  const n = new Map<string, number>(); for (const { exercise: x } of rows) for (const id of [`c:${x.chapterId}`, `s:${x.chapter?.subject.code}`]) n.set(id, (n.get(id) ?? 0) + 1);
  return topics.map((t) => t.id).filter((id) => n.has(id)).sort((a, b) => n.get(b)! - n.get(a)! || a.localeCompare(b));
}

// ───────── horloge ─────────

/** Amène une partie à l'heure qu'il est. Rejouable sans effet : un verrou par partie. */
export async function sync(id: string, now = new Date()): Promise<void> {
  const db = system("arbitrage d'une partie (heures, coups et fin)");
  const peek = await db.match.findUnique({ where: { id }, select: { status: true, startsAt: true } });
  if (!peek || peek.status === "CANCELLED" || (peek.status === "LOBBY" && (!peek.startsAt || peek.startsAt > now))) return;
  if (peek.status !== "FINISHED") await db.$transaction(async (tx) => {
    await lock(tx, id);
    const m = await tx.match.findUniqueOrThrow({ where: { id }, include: FULL });
    if (m.status === "LOBBY") await begin(tx, m, now);
    for (let i = 0; i < 60; i++) if (!(await step(tx, id, now))) return;
  }, { timeout: 30_000, maxWait: 10_000 });
  await reward(id);
}

/** Ferme la manche si elle peut l'être. Vrai s'il faut regarder la suivante tout de suite. */
async function step(tx: Tx, id: string, now: Date): Promise<boolean> {
  const m = await tx.match.findUniqueOrThrow({ where: { id }, include: { ...FULL, secret: true } });
  if (m.status !== "PLAYING" || !m.secret) return false;
  const e = engineFor(m), s = m.secret.state as unknown as Secret, n = m.seats.length;
  const present = m.seats.map((x, i) => i).filter((i) => m.seats[i]!.studentId && !s.away[i]), waiting = present.filter((i) => e.active(s.engine, i));
  const rows = await tx.matchTurn.findMany({ where: { matchId: id, turn: m.turn } }), bySeat = new Map(rows.map((r) => [r.seatId, r]));
  const answered = (i: number) => !!bySeat.get(m.seats[i]!.id)?.answeredAt, over = m.turnEndsAt !== null && m.turnEndsAt.getTime() + GRACE <= now.getTime();
  if (present.length ? !waiting.every(answered) && !over : !over) return false;

  const moves: Move<unknown>[] = [];
  for (let i = 0; i < n; i++) {
    if (!e.active(s.engine, i)) continue;
    const row = bySeat.get(m.seats[i]!.id);
    if (row?.answeredAt) { moves.push({ seat: i, choice: row.choice, score: row.question ? Number(row.score) : 1, strength: row.question ? Number(row.strength) : 1, ...(row.question ? { ms: Math.max(0, row.answeredAt.getTime() - row.createdAt.getTime()) } : {}), ...coupDeCartes(row) }); if (waiting.includes(i)) s.misses[i] = 0; continue; }
    if (m.seats[i]!.studentId && !s.away[i]) {
      // pas de réponse à temps : ni gain, ni faute ; au deuxième oubli, un guerrier prend le relais
      if (++s.misses[i]! >= AWAY_TURNS) s.away[i] = true;
      moves.push({ seat: i, choice: null, score: 0, strength: 0 }); continue;
    }
    moves.push(botMove(e, s, m.seed, m.turn, i));
  }
  // sans une bonne réponse d'élève dans leur camp, les guerriers retiennent leur coup
  const kept = holdBack(e, s.engine, moves, m.seats.map((x, i) => ({ student: !!x.studentId, real: !!x.studentId && (!s.away[i] || !!bySeat.get(x.id)?.answeredAt), team: x.team })));
  const out = e.resolve(s.engine, kept.moves, new Rng(arenaSeed(m.seed, "manche", m.turn)));
  s.engine = out.state; s.outcome = out.outcome; s.log.push({ turn: m.turn, events: [...kept.events, ...out.events] }); s.turnAt = now.toISOString();
  s.signals = s.signals.filter((x) => x.turn >= m.turn);
  if (out.outcome) {
    for (const r of out.outcome.results) await tx.matchSeat.update({ where: { id: m.seats[r.seat]!.id }, data: { won: r.won, rank: r.rank, score: r.score, stars: r.stars } });
    if (s.world && e.shared) await leaveInWorld(tx, s.world, e.shared.gift(s.engine), e.shared.add);
    await save(tx, id, s, { status: "FINISHED", finishedAt: now, turnEndsAt: null, code: null });
    await laisserAuMonde(tx, m, s.engine, now);
    return false;
  }
  const here = m.seats.filter((x, i) => x.studentId && !s.away[i]).length, c = Config.parse(m.config);
  await save(tx, id, s, { turn: m.turn + 1, turnEndsAt: here ? deadline(m, here, c, now) : new Date(now.getTime() + (c.seconds || 150) * 1000) });
  return here > 0;
}
/** Le coup d'un guerrier : toujours le même pour une manche donnée, donc on peut le montrer avant la fin. */
function botMove(e: Engine, s: Secret, seed: number, turn: number, seat: number): Move<unknown> {
  const choice = botChoice(e, s, seed, turn, seat), d = e.demand(s.engine, seat, choice);
  const score = d ? botScore(s.skill[seat]!, d.difficulty, new Rng(arenaSeed(seed, "reussite", turn, seat))) : 1;
  return { seat, choice, score, strength: score };
}
const botChoice = (e: Engine, s: Secret, seed: number, turn: number, seat: number) => e.check(s.engine, seat, e.bot(s.engine, seat, new Rng(arenaSeed(seed, "choix", turn, seat))));

// ───────── jouer ─────────

const refuse = (e: unknown, lang: Lang): never => { if (e instanceof RuleError) throw new LearningError(409, RULE_TEXT[e.code]?.[lang === "en" ? 1 : 0] ?? T(lang)("Ce choix n'est pas possible maintenant.", "That choice isn't possible right now.")); throw e; };
export const RULE_TEXT: Record<string, [string, string]> = {
  "ressort-ferme": ["Le ressort est encore protégé : brise d'abord deux points.", "The mainspring is still covered: break two points first."], "deja-brise": ["Celui-là est déjà brisé.", "That one is already broken."],
  "deja-pret": ["Tu es déjà prêt : attaque.", "You are already set: attack."], "trop-loin": ["Cet endroit n'est pas voisin.", "That place isn't next to yours."], "plus-de-leurre": ["Il ne reste plus de leurre.", "No decoys left."],
  "rien-a-fuir": ["Personne ne te cherche : avance.", "Nobody is looking for you: move on."], "soi-meme": ["Choisis quelqu'un d'autre que toi.", "Pick someone other than yourself."], "deja-connu": ["Tu connais déjà son camp.", "You already know their camp."],
  "plus-de-the": ["Il ne reste plus de thé.", "There is no tea left."], "en-forme": ["Le professeur est en pleine forme.", "The teacher is in top form."], "deja-barre": ["Cette entrée a déjà sa barrière.", "This entrance already has a barrier."], "entree-vide": ["Rien n'approche de ce côté.", "Nothing is coming from that side."],
  "pas-dans-le-sac": ["Cet outil n'est pas dans le sac.", "That tool isn't in the bag."], "outil-inutile": ["Cet outil ne sert à rien ici.", "That tool is no use here."], "deja-souffle": ["Quelqu'un lui a déjà soufflé.", "Someone has already whispered to them."], "partie-finie": ["Cette partie est finie et relue.", "That part is finished and proofread."],
  "deja-juge": ["L'assemblée l'a déjà jugé.", "The assembly has already judged them."], "agent-tombe": ["Cet agent est déjà tombé.", "That agent has already fallen."], "deja-cape": ["Tu as déjà une cape.", "You already have a cape."],
  "deja-cadenas": ["Cette note a déjà un cadenas.", "That note already has a padlock."], "casier-plein": ["Ton casier est plein.", "Your locker is full."], "deja-vole": ["Tu viens de voler cette personne : change de casier.", "You have just robbed that person: pick another locker."], "plus-pauvre": ["On ne vole pas le casier le plus pauvre.", "Nobody robs the poorest locker."],
  "hors-de-portee": ["Cette personne s'est éloignée : vise quelqu'un d'autre.", "That player stepped back: aim at someone else."], "deja-sorti": ["Cette personne est déjà sortie.", "That player is already out."],
  "action-pas-prete": ["Toute ton équipe doit toucher le ballon avant de tirer.", "Your whole team must touch the ball before shooting."], "pas-un-partenaire": ["Passe à quelqu'un de ton équipe.", "Pass to someone on your team."], "pas-un-adversaire": ["Marque quelqu'un de l'autre équipe.", "Mark someone on the other team."],
  "pas-battu": ["Choisis quelqu'un que ton équipe vient de battre.", "Pick someone your team has just beaten."], "carte-usee": ["Tu as déjà trop imposé cette matière.", "You have used that subject too many times."], "plus-de-nerf": ["Il te reste trop peu de cran pour miser autant.", "You don't have enough nerve left for that stake."],
  "au-dessus": ["Cette personne est plus haut que toi, ou déjà sortie.", "That player is higher than you, or already out."], "deja-ancre": ["Tu as déjà une ancre ici.", "You already have an anchor here."], "souffle-plein": ["Tu as déjà tout ton souffle.", "You already have all your breath."], "plus-de-pause": ["Tu n'as plus de pause.", "You have no rests left."], "sans-filet": ["Sans filet : on monte, c'est tout.", "No net: you can only go up."],
  "pas-ta-technique": ["Tu n'as pas cette technique.", "You don't have that technique."], "deja-servie": ["Cette technique a déjà servi dans ce match.", "You have already used that technique this match."], "deja-allies": ["Vous étiez alliés juste avant : choisis quelqu'un d'autre.", "You were allies just before: choose someone else."],
  "trop-cher": ["Tu n'as pas assez de jetons.", "You don't have enough tokens."], "deja-aligne": ["Cette recrue a déjà joué : choisis-en une autre.", "That recruit has already played: choose another."], "plus-d-essai": ["Tu as utilisé tes essais. Il reste les faces du masque.", "You have used your attempts. The faces of the mask are left."], "face-lisse": ["Rien n'accroche sur cette face : choisis-en une autre.", "Nothing grips on that face: choose another."], "notion-fermee": ["Cette notion n'est pas à jouer maintenant.", "That topic isn't in play right now."],
  "deja-premier": ["Tu es déjà en haut : garde ta place.", "You are already at the top: hold your place."], "trop-haut": ["Il n'y a personne aussi haut.", "There is nobody that high."],
  ...REFUS_EPREUVES, ...REFUS_CARTES, ...REFUS_DOMAINE, ...REFUS_CITES, ...REFUS_ECOLE,
  // L'Âge de l'Étincelle
  "manque-materiaux": ["Il manque encore des matériaux pour bâtir.", "Some materials are still missing to build."], "geste-fait": ["Ce geste est déjà fait.", "This step is already done."], "carnet-lu": ["Tu as déjà lu tout le carnet.", "You have already read the whole notebook."],
  "trop-loin-a-pied": ["C'est trop loin pour cette manche.", "That's too far for this round."], epuise: ["Ce terrain est épuisé.", "This field has run out."], "troc-impossible": ["Ce troc n'est pas possible maintenant.", "That trade isn't possible right now."],
  "rien-a-enseigner": ["Découvre d'abord quelque chose, puis tu pourras l'enseigner.", "Discover something first, then you can teach it."], "branche-fermee": ["Cette découverte n'est pas encore à ta portée.", "This discovery isn't within your reach yet."], "deja-reglee": ["Cette machine est déjà bien réglée.", "This machine is already well tuned."], "reserve-vide": ["Ce poste n'a rien à travailler pour l'instant.", "This station has nothing to work on for now."], "reserve-pleine": ["Il n'y a plus de place derrière ce poste.", "There is no room left behind this station."],
  "manque-biens": ["Il te manque des biens pour cet étage.", "You are missing goods for this floor."], "vote-pour-soi": ["Vote pour un autre projet que le tien.", "Vote for a project other than your own."], "pilier-en-doute": ["Cette colonne est en doute : réponds d'abord.", "This column is in doubt: answer it first."], "aucun-doute": ["Personne n'a mis cette colonne en doute.", "Nobody has questioned this column."], "doute-impossible": ["On ne peut pas douter de cette colonne maintenant.", "This column can't be questioned right now."],
  "batiment-tombe": ["Ce bâtiment est déjà tombé.", "This building has already fallen."], "deja-intact": ["Ce bâtiment n'a rien à réparer.", "This building has nothing to repair."], "deja-vide": ["Les gens sont déjà à l'abri.", "People are already sheltered."], "filtre-au-mieux": ["Ton filtre est déjà au mieux.", "Your filter is already at its best."],
  "sans-plan": ["Il te faut d'abord le plan de cette invention.", "You need this invention's plan first."], "plan-deja-la": ["Tu as déjà ce plan.", "You already have this plan."], "plan-inconnu": ["Personne n'a encore dessiné ce plan.", "Nobody has drawn this plan yet."], "pas-assez-de-jetons": ["Tu n'as pas assez de jetons.", "You don't have enough tokens."],
  "moral-au-mieux": ["Le moral est déjà au mieux.", "Morale is already at its best."], "quartier-fini": ["Ce quartier est fini. Choisis-en un autre.", "This district is finished. Pick another one."],
  "sac-incomplet": ["Remplis toutes les places du sac avant de partir.", "Fill every place in the bag before leaving."], "trop-de-fumee": ["Trop de fumée : laisse la centrale se reposer.", "Too much smoke: let the coal plant rest."], "lac-vide": ["Le lac est vide : attends la pluie.", "The lake is empty: wait for rain."],
  // L'Académie des Sceaux
  "deja-eclairee": ["Cette leçon est déjà éclairée : prends-en une autre.", "That lesson is already lit: pick another one."], "pas-mur": ["Ce point doit encore mûrir.", "That spot still needs to ripen."], "deja-ferme": ["Ce point est déjà fermé.", "That spot is already closed."], "pas-montre": ["Le maître ne montre pas ce point.", "The master is not showing that spot."],
  "clairiere-loin": ["Cette clairière est trop loin pour cette manche.", "That clearing is too far for this round."], "pas-accule": ["Cette bête n'est plus acculée.", "That beast is no longer cornered."], "deja-eveille": ["Le Sonneur est déjà là : frappe.", "The Ringer is already here: strike."], "aucun-fragment": ["Trouvez d'abord un fragment.", "Find a fragment first."], "sanctuaire-complet": ["Ce sanctuaire est complet.", "That shrine is complete."], "il-dort": ["Le Sonneur dort encore.", "The Ringer is still asleep."], assourdi: ["Ce sanctuaire est assourdi pour cette manche.", "That shrine is deafened for this round."],
  "deja-lu": ["Tous ses signes sont déjà lus : trace un sceau.", "All its signs have been read: trace a seal."], "sceau-chaud": ["Ce sceau est encore chaud : prends-en un autre.", "That seal is still hot: pick another one."], "plein-souffle": ["Ton souffle est plein : choisis un lieu.", "Your breath is full: choose a place."],
  "lieu-calme": ["Ce lieu est calme pour le moment.", "That place is calm for now."], "trop-dangereux": ["Ce lieu est trop dangereux pour ton rang.", "That place is too dangerous for your rank."], "deja-a-terre": ["Cet élève est déjà à terre.", "That student is already down."],
  serment: ["Ton serment te tient : frappe simple seulement.", "Your oath holds you: simple strike only."], "sel-froid": ["Le mur de sel n'est pas prêt.", "The salt wall isn't ready."], "sans-domaine": ["Aucun domaine n'est ouvert.", "No domain is open."], "ton-domaine": ["C'est ton propre domaine.", "That is your own domain."],
  "mains-pleines": ["Tes mains sont pleines : purifie ou rends une relique.", "Your hands are full: purify or give back a relic."], "deja-pure": ["Cette relique est déjà purifiée.", "That relic is already pure."], "pas-de-charge": ["Tu n'es pas encore chargé.", "You are not charged yet."], "rien-a-couper": ["Cet élève n'est pas chargé.", "That student is not charged."],
  "une-seule-forme": ["Cette notion n'a qu'une forme : suis-la.", "This idea has only one shape: follow it."], "forme-du-moment": ["C'est déjà sa forme : parie sur une autre.", "That is its current shape: bet on another one."], "quartier-perdu": ["Ce quartier est submergé pour la nuit.", "That district is drowned for the night."], "quartier-loin": ["Ce quartier est trop loin : passe par un voisin.", "That district is too far: go through a neighbour."],
  "barriere-fermee": ["Aucune rue n'y mène pour l'instant.", "No street leads there for now."], "seuil-colonie": ["Il te faut plus de points pour entrer dans cette colonie.", "You need more points to enter that colony."], "epreuve-fermee": ["Cet affrontement est fermé : une loi peut l'ouvrir.", "That kind of clash is closed: a law can open it."], "autre-colonie": ["Cette personne n'est pas dans ta colonie.", "That person isn't in your colony."],
  treve: ["C'est la trêve ici : aucun duel.", "There is a truce here: no duels."], "allie-protege": ["C'est ton allié. Pour le défier, quitte d'abord l'alliance.", "That is your ally. Leave the alliance first to challenge them."], "sans-allie": ["Il te faut un allié pour un duel d'équipe.", "You need an ally for a team duel."], "relique-prise": ["Pas d'éclat à prendre ici pour toi.", "There is no shard for you to take here."],
  "don-ferme": ["Aucune loi ne permet de donner des points.", "No law allows giving points."], "don-trop-grand": ["Tu ne peux pas donner autant.", "You can't give that much."], "sans-alliance": ["Tu n'as pas d'alliance.", "You have no alliance."], "offre-absente": ["Cette proposition n'est plus valable.", "That offer no longer stands."], "alliance-existante": ["Vous êtes déjà alliés.", "You are already allies."], "alliance-pleine": ["Cette alliance est complète.", "That alliance is full."], "deux-alliances": ["Vous avez chacun votre alliance.", "You each have an alliance already."],
  "loi-fermee": ["Cette loi n'est pas permise ici.", "That law isn't allowed here."], "points-insuffisants": ["Tu n'as pas assez de points à dépenser.", "You don't have enough points to spend."], "loi-trop-tard": ["C'est trop tard pour écrire une loi.", "It is too late to write a law."], "loi-valeurs": ["Il manque un choix à ta loi.", "Your law is missing a choice."], "loi-deja": ["Cette loi existe déjà.", "That law already exists."], "loi-contraire": ["Une autre loi dit le contraire.", "Another law says the opposite."], "loi-impossible": ["Personne ne pourrait appliquer cette loi.", "Nobody could apply that law."],
  emprise: ["Ton emprise n'est pas encore pleine.", "Your hold isn't full yet."], "deja-tombe": ["Ce fléau est déjà tombé.", "That plague has already fallen."], "rien-a-barrer": ["Seul le bélier charge : c'est devant lui qu'on se dresse.", "Only the ram charges: stand in front of that one."],
  ...REFUS_ROYAUME,
  ...REFUS_COMPTOIR,
  ...REFUS_PLATEAU,
  ...REFUS_SIX,
  ...REFUS_ATELIER,
};

/** La copie à juger. Si cet exercice ne s'y prête pas, la question reste une question ordinaire. */
function withCopy(q: Question, fair: boolean, lang: Lang): Question {
  for (let k = 0; k < 6; k++) { const seed = k ? arenaSeed(q.seed, "autre", k) : q.seed, copy = copieDe(generate(q.generator, seed, q.difficulty), fair, new Rng(arenaSeed(seed, "copie")), localeOfGenerator(q.generator) === "en" || lang === "en"); if (copy) return { ...q, seed, copy }; }
  return q;
}
const Judged = z.object({ fair: z.boolean() });
function judge(q: Question, value: unknown, en: boolean): Verdict | { status: "unreadable"; message: string } {
  const c = q.copy!, v = Judged.safeParse(value), said = (f: boolean) => (f ? (en ? "Right copy" : "Copie juste") : en ? "Wrong copy" : "Copie fausse");
  if (!v.success) return { status: "unreadable", message: en ? "Say whether the copy is right or wrong." : "Dis si la copie est juste ou fausse." };
  const ok = v.data.fair === c.fair, at = c.faux.map((i) => (c.lignes[i]!.gauche ? `« ${c.lignes[i]!.gauche} : ${c.lignes[i]!.droite} »` : `« ${c.lignes[i]!.droite} »`)).join(en ? " and " : " et ");
  return { status: "graded", correct: ok, score: ok ? 1 : 0, errorType: null, given: said(v.data.fair), expected: said(c.fair), feedback: c.fair ? (en ? "Everything on this copy was right." : "Tout était juste sur cette copie.") : en ? `The mistake was here: ${at}.` : `L'erreur était ici : ${at}.`, method: null };
}

type Ctx = { m: MatchRow; s: Secret; e: Engine; seat: number };
async function playing(tx: Tx, userId: string, id: string, turn: number, lang: Lang): Promise<Ctx> {
  await lock(tx, id);
  const m = await tx.match.findUniqueOrThrow({ where: { id }, include: { ...FULL, secret: true } }), seat = m.seats.findIndex((x) => x.studentId === userId);
  if (seat < 0) throw missing(lang);
  if (m.status !== "PLAYING" || !m.secret || m.turn !== turn) throw new LearningError(409, T(lang)("Cette manche est terminée.", "This round is over."));
  return { m, s: m.secret.state as unknown as Secret, e: engineFor(m), seat };
}

/** Choix de la manche. Il est définitif ; la question qu'il exige arrive avec la réponse. */
export async function choose(userId: string, id: string, turn: number, raw: unknown, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const st = await studentOf(userId); await seatOf(userId, id, lang); await sync(id, now);
  await system("choix de l'élève assis, vérifié par le moteur").$transaction(async (tx) => {
    const { m, s, e, seat } = await playing(tx, userId, id, turn, lang);
    if (!e.active(s.engine, seat)) throw new LearningError(409, T(lang)("Tu passes ton tour à cette manche.", "You sit this round out."));
    if (await tx.matchTurn.count({ where: { seatId: m.seats[seat]!.id, turn } })) throw new LearningError(409, T(lang)("Tu as déjà choisi.", "You have already chosen."));
    let choice: unknown, demand; try { choice = e.check(s.engine, seat, raw); demand = e.demand(s.engine, seat, choice); } catch (x) { return refuse(x, lang); }
    let question: Question | null = null;
    if (demand?.defi) question = { ...demand.defi.ref, defi: demand.defi };
    else if (demand) {
      // `same` : le même exercice toute la partie, les mêmes nombres pour tous à cette manche.
      // `shared` : une question commune à l'équipe, même graine, et ce que toute la partie a déjà vu
      const common = demand.shared, used = (await tx.matchTurn.findMany({ where: common ? { matchId: id, turn: { lt: turn } } : { seatId: m.seats[seat]!.id }, orderBy: { turn: "asc" }, select: { question: true } })).flatMap((r) => (r.question ? [r.question as unknown as Question] : []));
      const pool = await poolFor(tx, userId, st), basket = Basket.parse(m.basket);
      question = demand.same ? { ...drawQuestion(pool, basket, demand, s.topics, arenaSeed(m.seed, "commune", demand.same), []), seed: arenaSeed(m.seed, "commune", demand.same, turn) }
        : drawQuestion(pool, basket, demand, s.topics, common ? arenaSeed(m.seed, "question", turn, common) : arenaSeed(m.seed, "question", turn, m.seats[seat]!.id), used);
      if (demand.copy !== undefined) question = withCopy(question, demand.copy, lang);
    }
    await tx.matchTurn.create({ data: { matchId: id, seatId: m.seats[seat]!.id, studentId: userId, turn, choice: choice as Json, ...(question ? { question: question as unknown as Json } : { answeredAt: now }), createdAt: now } });
    s.away[seat] = false; s.misses[seat] = 0;
    await tx.matchSeat.update({ where: { id: m.seats[seat]!.id }, data: { lastSeenAt: now, leftAt: null } });
    await save(tx, id, s, {});
  });
  await sync(id, now);
}

export type Answered = { unreadable: string } | { verdict: Verdict; solution: string[]; review: Review; rewards: RewardSummary };
/** Réponse à la question de la manche : corrigée ici, enregistrée une seule fois, puis rendue au moteur. */
export async function answer(userId: string, id: string, turn: number, value: unknown, hintsUsed: number, now = new Date(), lang: Lang = "fr"): Promise<Answered> {
  const seat = await seatOf(userId, id, lang);
  const row = await asUser(userId, (tx) => tx.matchTurn.findUnique({ where: { seatId_turn: { seatId: seat.id, turn } } }));
  if (!row?.question || row.answeredAt) throw new LearningError(409, T(lang)("Il n'y a plus de réponse à donner.", "There is no answer left to give."));
  const q = row.question as unknown as Question, inst = generate(q.generator, q.seed, q.difficulty), ql = localeOfGenerator(q.generator), carte = q.defi ? juger(q, row.createdAt, value, now, lang) : null, result = carte ?? (q.copy ? judge(q, value, ql === "en" || lang === "en") : grade(inst.spec, value, ql));
  if (result.status === "unreadable") return { unreadable: result.message };
  const hints = q.defi ? 0 : Math.max(0, Math.min(q.copy ? inst.hints.length : hintsOf({ ...inst, lang: ql }).length, Math.floor(Number(hintsUsed) || 0))), strength = result.score * (q.revu ? 0.5 : Math.max(0.25, 1 - 0.25 * hints));
  const [adaptive, rules] = await Promise.all([loadRules(), loadRewardRules()]);
  const rewards = await system("réponse de partie corrigée par le serveur").$transaction(async (tx) => {
    const { s } = await playing(tx, userId, id, turn, lang);
    await lockStudent(tx, userId);
    if (!(await tx.matchTurn.updateMany({ where: { id: row.id, answeredAt: null }, data: { answeredAt: now, score: result.score, strength, correct: result.correct, hintsUsed: hints, ...(carte && "justes" in carte ? { question: { ...q, justes: carte.justes } as unknown as Json } : {}) } })).count) throw new LearningError(409, T(lang)("Il n'y a plus de réponse à donner.", "There is no answer left to give."));
    const attempt = await tx.exerciseAttempt.create({ select: { id: true }, data: {
      studentId: userId, exerciseId: q.exerciseId, exerciseVersion: q.exerciseVersion, context: "GAME", contextId: id, params: { seed: q.seed, difficulty: q.difficulty, round: turn, generator: q.generator, match: true }, answer: value as Json,
      isCorrect: result.correct, score: result.score, errorType: result.errorType, durationMs: Math.max(0, Math.min(30 * 60_000, now.getTime() - row.createdAt.getTime())), hintsUsed: hints, clientAttemptId: stableUuid(`match:${row.id}`),
    } });
    // une carte peut venir d'une autre classe quand plusieurs niveaux jouent ensemble : elle ne compte alors dans aucune de ses leçons
    if (!q.defi || (await aLui(tx, userId, q, poolFor))) await recordMastery(tx, userId, q.skillId, result, hints, adaptive, now, ql);
    const got = await award(tx, userId, [{ kind: "answer", attemptId: attempt.id, skillId: q.skillId, difficulty: q.difficulty, score: result.score, correct: result.correct, hintsUsed: hints }], rules, now, lang);
    await save(tx, id, s, {});
    return got;
  });
  await sync(id, now);
  if (q.defi) return { verdict: result, ...revueDe(q, lang), rewards };
  return { verdict: result, solution: inst.solution, review: q.copy ? { ...reviewOf(inst.spec, inst.solution, q.generator, ql, turn + q.seed), options: null } : reviewOf(inst.spec, inst.solution, q.generator, ql, turn + q.seed), rewards };
}

/** Cent Cartes : revoir les cartes, une seule fois dans la manche. Elle comptera pour moitié. */
export async function revoir(userId: string, id: string, turn: number, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const seat = await seatOf(userId, id, lang);
  await system("second regard demandé par l'élève assis").$transaction(async (tx) => {
    const { s } = await playing(tx, userId, id, turn, lang), row = await tx.matchTurn.findUnique({ where: { seatId_turn: { seatId: seat.id, turn } } }), q = row?.question as unknown as Question | null;
    if (!row || row.answeredAt || !q?.defi?.regard || q.revu) throw new LearningError(409, T(lang)("Tu as déjà revu les cartes.", "You have already looked at the cards again."));
    await tx.matchTurn.update({ where: { id: row.id }, data: { question: { ...q, revu: now.getTime() } as unknown as Json } });
    await save(tx, id, s, {});
  });
}

/** Signaux tout prêts, à la place d'une messagerie : rien à modérer. */
export const SIGNALS = 6;
export async function signal(userId: string, id: string, turn: number, key: number, lang: Lang = "fr"): Promise<void> {
  await seatOf(userId, id, lang);
  if (!Number.isInteger(key) || key < 0 || key >= SIGNALS) throw new LearningError(422, "Signal inconnu.");
  await system("signal tout prêt de l'élève assis").$transaction(async (tx) => {
    const { s, seat } = await playing(tx, userId, id, turn, lang);
    if (s.signals.filter((x) => x.seat === seat && x.turn === turn).length >= 2) return;
    s.signals.push({ seat, key, turn }); await save(tx, id, s, {});
  });
}

// ───────── fin de partie ─────────

/** Remet l'XP, le mérite et les objets, une seule fois par siège. */
async function reward(id: string): Promise<void> {
  const db = system("remise des récompenses d'une partie finie");
  const due = await db.matchSeat.findMany({ where: { matchId: id, studentId: { not: null }, won: { not: null }, rewardedAt: null }, take: 40, include: { match: { include: { mode: { include: { universe: true } }, secret: true, _count: { select: { seats: { where: { studentId: { not: null } } } } } } } } });
  if (!due.length) return;
  const rules = await loadRewardRules();
  for (const seat of due) {
    const m = seat.match, v = await db.playModeVersion.findUnique({ where: { modeId_version: { modeId: m.modeId, version: m.modeVersion } }, select: { rewards: true } });
    const pay = z.object({ base: z.number().default(15), win: z.number().default(35), star: z.number().default(10) }).parse(v?.rewards ?? {});
    await db.$transaction(async (tx) => {
      await lockStudent(tx, seat.studentId!);
      if (!(await tx.matchSeat.updateMany({ where: { id: seat.id, rewardedAt: null }, data: { rewardedAt: new Date() } })).count) return;
      const turns = await tx.matchTurn.findMany({ where: { seatId: seat.id, answeredAt: { not: null } }, select: { correct: true, question: true } }), asked = turns.filter((t) => t.question);
      const played = { answered: asked.length, correct: asked.filter((t) => t.correct).length, turns: Math.max(1, m.turn), won: seat.won === true, stars: seat.stars ?? 0, together: m._count.seats > 1 };
      const xp = matchXp(pay, { ...played, answered: turns.length }), points = merit(played);
      await tx.matchSeat.update({ where: { id: seat.id }, data: { xp } });
      if (!turns.length) return;
      await award(tx, seat.studentId!, [{ kind: "match", seatId: seat.id, name: m.mode.name, won: played.won, xp }], rules);
      const where = { studentId_universeId: { studentId: seat.studentId!, universeId: m.mode.universeId } }, old = await tx.universeProgress.findUnique({ where });
      const best = (old?.best ?? {}) as Best, b = best[m.mode.code] ?? { played: 0, won: 0, stars: 0, score: 0 }, items = new Set(old?.items ?? []);
      if (played.won) items.add(m.mode.code);
      const kind = (m.secret?.state as unknown as Secret | undefined)?.engine as { kind?: number } | undefined;
      if (played.won && m.mode.code === "la-cible" && typeof kind?.kind === "number") items.add(`cible-${kind.kind}`);
      const trophy = played.won && kind ? engineOf(m.mode.universe.code, m.mode.code)?.trophy?.(kind) : undefined; if (trophy) items.add(trophy);
      const data = { points: (old?.points ?? 0) + points, items: [...items], best: { ...best, [m.mode.code]: { played: b.played + 1, won: b.won + Number(played.won), stars: Math.max(b.stars, played.stars), score: Math.max(b.score, seat.score ?? 0) } } as Json };
      await tx.universeProgress.upsert({ where, create: { ...where.studentId_universeId, ...data }, update: data });
      await compterPartie(tx, { studentId: seat.studentId!, universeId: m.mode.universeId, seatId: seat.id, matchId: m.id, classee: classee(Config.parse(m.config)), joue: { mode: m.mode.code, won: played.won, stars: played.stars, correct: played.correct, at: m.finishedAt ?? new Date() } }, rules);
    }, { timeout: 15_000 });
  }
}
export type Best = Record<string, { played: number; won: number; stars: number; score: number }>;

// ───────── ce que voit le joueur ─────────

export type SeatView = { i: number; name: string; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type ReviewLine = { skill: string; subject: string; right: number; asked: number; href: string | null };
export type EndView = { won: boolean; mine: boolean; reason: string; stars: number; score: number; rank: number; xp: number; results: { seat: number; score: number; rank: number; won: boolean; stars: number }[]; merit: { points: number; gained: number }; review: ReviewLine[]; /** Saison de l'univers, s'il en a une. `classee` faux : partie aux règles changées, ou parties classées du jour déjà faites. */ saison: { classee: boolean; reglee: boolean; points: number; cauris: number } | null };
export type MatchView = {
  id: string; version: number; status: "LOBBY" | "PLAYING" | "FINISHED" | "CANCELLED"; universe: string; mode: string; modeName: string; access: "SOLO" | "LEVEL" | "CODE" | "CLASS"; code: string | null; host: boolean; levelName: string | null;
  variant: string; short: boolean; difficulty: number; seconds: number; teams: 0 | 2; split: "libre" | "classes"; max: number; fill: number;
  me: number | null; seats: SeatView[]; turn: number; round: number; rounds: number; until: string | null; now: string;
  /** Ce siège joue-t-il cette manche ; a-t-il choisi ; a-t-il fini ? */
  step: "choose" | "answer" | "wait" | "out" | "watch"; choice: unknown; question: ExerciseView | null; /** Copie à juger, à la place des champs de réponse. */ copy: Ligne[] | null; picks: { seat: number; choice: unknown }[];
  /** Cent Cartes : ce qu'il faut regarder ou toucher ; a-t-il fallu prendre des cartes ailleurs ; partie posée. */ defi?: cartes.DefiView; large?: true; calme?: true;
  signals: { seat: number; key: number }[]; relayed: boolean; world: unknown; log: Log[]; subjects: Record<string, string>; end: EndView | null;
  /** Spectateurs présents ; la partie les accepte-t-elle ; suis-je l'un d'eux ? */
  watchers: number; watchable: boolean; tuned: Config["tune"]; rivals: number;
};

const PUBLIC_LOG = 3;
/** La partie, telle que cette personne a le droit de la voir. `since` : sa version connue ; null si rien n'a bougé. */
export async function matchView(userId: string, id: string, o: { since?: number; now?: Date; lang?: Lang; /** Ouverture de la page : le joueur revient, sa place aussi. */ open?: boolean } = {}): Promise<MatchView | null> {
  const now = o.now ?? new Date(), lang = o.lang ?? "fr";
  // le droit d'abord (RLS), l'arbitrage ensuite
  if (!(await asUser(userId, (tx) => tx.match.count({ where: { id } })))) throw missing(lang);
  if (o.open) await comeBack(userId, id, now);
  await sync(id, now);
  const db = system("vue d'une partie : droit vérifié par la RLS, secrets filtrés ici");
  if (o.since !== undefined) { const v = await db.match.findUniqueOrThrow({ where: { id }, select: { version: true } }); if (v.version === o.since) return null; }
  const m = await db.match.findUniqueOrThrow({ where: { id }, include: { ...FULL, secret: true, academicLevel: { select: { name: true } } } }), e = engineFor(m), c = Config.parse(m.config);
  const s = (m.secret?.state ?? null) as unknown as Secret | null, at = m.seats.findIndex((x) => x.studentId === userId), me = at < 0 ? null : at;
  const rows = m.status === "PLAYING" ? await db.matchTurn.findMany({ where: { matchId: id, turn: m.turn } }) : [], bySeat = new Map(rows.map((r) => [r.seatId, r])), mine = me === null ? undefined : bySeat.get(m.seats[me]!.id);
  const live = m.status === "PLAYING" && s !== null, clock = s ? e.clock(s.engine) : { round: 0, rounds: 0 };
  const bot = (i: number) => !m.seats[i]!.studentId || !!s?.away[i];
  // un guerrier a l'air de réfléchir comme les autres : il est prêt après quelques secondes, jamais avant tout le monde
  const readyAt = (i: number) => new Date(s!.turnAt).getTime() + (4 + (arenaSeed(m.seed, "pret", m.turn, i) % 22)) * 1000;
  const chosen = (i: number): unknown => { const r = bySeat.get(m.seats[i]!.id); return r ? r.choice : bot(i) && readyAt(i) <= now.getTime() && e.active(s!.engine, i) ? botChoice(e, s!, m.seed, m.turn, i) : undefined; };
  const seats = m.seats.map((x, i): SeatView => { const f = fighterOf(x.fighterSeed, lang), r = bySeat.get(x.id); return { i, name: f.name, short: shortName(f.name), look: f.look, me: i === me, team: x.team, ready: !live ? false : !e.active(s.engine, i) || (r ? !!r.answeredAt : bot(i) && readyAt(i) <= now.getTime()) }; });
  const q = mine?.question ? (mine.question as unknown as Question) : null;
  const mayHear = (v: Ev) => !v.to || (me !== null && v.to.includes(me));
  const codes = [...new Set(s?.topics.map((t) => t.subject) ?? [])], names = codes.length ? await db.subject.findMany({ where: { code: { in: codes } }, select: { code: true, name: true, nameEn: true } }) : [];
  return {
    id: m.id, version: m.version, status: m.status, universe: m.mode.universe.code, mode: m.mode.code, modeName: lang === "en" ? m.mode.nameEn ?? m.mode.name : m.mode.name, access: m.access, code: m.status === "LOBBY" || (c.watch && m.status === "PLAYING" && me !== null) ? m.code : null, host: m.hostUserId === userId, levelName: m.academicLevel?.name ?? null,
    variant: c.variant || e.variants[0]!, short: c.short, difficulty: Basket.parse(m.basket).difficulty, seconds: c.seconds, teams: e.teams, split: c.split, max: e.seats.max, fill: Math.max(e.seats.min, e.seats.fill),
    me, seats, turn: m.turn, round: clock.round, rounds: clock.rounds, until: (m.status === "LOBBY" ? m.startsAt : live ? m.turnEndsAt : null)?.toISOString() ?? null, now: now.toISOString(),
    step: me === null ? "watch" : !live ? "wait" : !e.active(s.engine, me) ? "out" : !mine ? "choose" : mine.answeredAt ? "wait" : "answer", choice: mine?.choice ?? null,
    question: live && q && !q.defi && !mine!.answeredAt ? askView(q) : null, ...vueDe(live && !mine?.answeredAt ? q : null, mine?.createdAt ?? now, now, s?.engine), copy: live && q?.copy && !mine!.answeredAt ? q.copy.lignes : null,
    picks: live && me !== null && e.shares ? m.seats.flatMap((_, i) => { if (i === me || !e.shares!(s.engine, me, i)) return []; const ch = chosen(i); return ch === undefined ? [] : [{ seat: i, choice: ch }]; }) : [],
    signals: s && live ? s.signals.filter((x) => x.turn === m.turn && (me === null || !e.teams || m.seats[x.seat]!.team === m.seats[me]!.team)).map(({ seat, key }) => ({ seat, key })) : [],
    relayed: me !== null && !!s?.away[me], world: s ? e.view(s.engine, me) : null, log: s ? s.log.slice(-PUBLIC_LOG).map((l) => ({ turn: l.turn, events: l.events.filter(mayHear).map(({ to: _to, ...v }) => v) })) : [],
    subjects: Object.fromEntries(names.map((n) => [n.code, subjectName(n, lang)])),
    end: m.status === "FINISHED" && s?.outcome ? await endView(m, s.outcome, me, userId, lang) : null,
    watchers: c.watch ? await db.matchWatcher.count({ where: { matchId: id } }) : 0, watchable: c.watch, tuned: c.tune, rivals: c.rivals,
  };
}
function askView(q: Question): ExerciseView {
  const inst = generate(q.generator, q.seed, q.difficulty), v = viewOf("", { ...inst, lang: localeOfGenerator(q.generator) });
  if (!q.copy) return v;
  // devant une copie, on ne montre ni les choix ni les cases : seulement l'énoncé et ce qui a été écrit
  const { choices: _c, parts: _p, layout: _l, ...rest } = v; return { ...rest, input: "copie", hints: inst.hints };
}
async function comeBack(userId: string, id: string, now: Date): Promise<void> {
  const db = system("retour de l'élève à sa place"), seat = await db.matchSeat.findUnique({ where: { matchId_studentId: { matchId: id, studentId: userId } }, select: { id: true, match: { select: { status: true } } } });
  if (!seat || seat.match.status !== "PLAYING") return;
  await db.$transaction(async (tx) => {
    await lock(tx, id);
    const m = await tx.match.findUniqueOrThrow({ where: { id }, include: { ...FULL, secret: true } }), s = m.secret?.state as unknown as Secret | undefined, i = m.seats.findIndex((x) => x.id === seat.id);
    await tx.matchSeat.update({ where: { id: seat.id }, data: { lastSeenAt: now, leftAt: null } });
    if (m.status !== "PLAYING" || !s?.away[i]) return;
    s.away[i] = false; s.misses[i] = 0;
    // il revient au milieu d'une manche : on lui laisse le temps de la jouer
    const here = m.seats.filter((x, k) => x.studentId && !s.away[k]).length;
    await save(tx, id, s, { turnEndsAt: deadline(m, here, Config.parse(m.config), now) });
  });
}

async function endView(m: MatchRow, o: Outcome, me: number | null, userId: string, lang: Lang): Promise<EndView> {
  const db = system("bilan de l'élève connecté"), mine = me === null ? null : o.results.find((r) => r.seat === me) ?? null;
  const turns = me === null ? [] : await db.matchTurn.findMany({ where: { seatId: m.seats[me]!.id, answeredAt: { not: null } }, select: { question: true, correct: true } }), asked = turns.filter((t) => t.question).map((t) => ({ q: t.question as unknown as Question, ok: t.correct === true }));
  const skills = asked.length ? await db.skill.findMany({ where: { id: { in: asked.map((a) => a.q.skillId) } }, select: { id: true, name: true, lessons: { where: { status: "PUBLISHED" }, orderBy: { order: "asc" }, take: 1, select: { slug: true, chapter: { select: { slug: true } } } } } }) : [];
  const subjects = asked.length ? await db.subject.findMany({ where: { code: { in: asked.map((a) => a.q.subject) } }, select: { code: true, name: true, nameEn: true } }) : [];
  const review = skills.map((k): ReviewLine => { const a = asked.filter((x) => x.q.skillId === k.id), l = k.lessons[0], sub = subjects.find((x) => x.code === a[0]!.q.subject); return { skill: k.name, subject: sub ? subjectName(sub, lang) : "", right: a.filter((x) => x.ok).length, asked: a.length, href: l && !isExtraChapter(l.chapter.slug) ? `/eleve/chapitre/${l.chapter.slug}/lecon/${l.slug}` : null }; });
  const p = me === null ? null : await db.universeProgress.findUnique({ where: { studentId_universeId: { studentId: userId, universeId: m.mode.universeId } }, select: { points: true } }), seat = me === null ? null : await db.matchSeat.findUniqueOrThrow({ where: { id: m.seats[me]!.id }, select: { xp: true } });
  const played = { answered: asked.length, correct: asked.filter((a) => a.ok).length, turns: Math.max(1, m.turn), won: mine?.won ?? false, stars: mine?.stars ?? 0, together: m.seats.filter((s) => s.studentId).length > 1 };
  return {
    won: o.won, mine: mine?.won ?? false, reason: o.reason, stars: mine?.stars ?? 0, score: mine?.score ?? 0, rank: mine?.rank ?? 0, xp: seat?.xp ?? 0,
    results: o.results.map((r) => ({ seat: r.seat, score: r.score, rank: r.rank, won: r.won, stars: r.stars })).sort((a, b) => a.rank - b.rank || b.score - a.score || a.seat - b.seat),
    merit: { points: p?.points ?? 0, gained: me === null ? 0 : merit(played) }, review: review.sort((a, b) => a.right / a.asked - b.right / b.asked), saison: await saisonDe(m, me, played, lang),
  };
}
/** Ce que cette partie a rapporté à la saison et à la bourse ; null si l'univers n'en a pas. */
async function saisonDe(m: MatchRow, me: number | null, played: { won: boolean; stars: number; correct: number }, _lang: Lang): Promise<EndView["saison"]> {
  if (me === null) return null;
  const db = system("saison et bourse de l'élève connecté"), c = await reglagesDe(db, m.mode.universeId); if (!c) return null;
  const line = await db.universeLedger.findFirst({ where: { studentId: m.seats[me]!.studentId!, universeId: m.mode.universeId, kind: "partie", ref: m.seats[me]!.id }, select: { amount: true } }), g = gains(c, { mode: m.mode.code, won: played.won, stars: played.stars, correct: played.correct, at: m.finishedAt ?? new Date() });
  return { classee: !!line, reglee: !classee(Config.parse(m.config)), points: line ? g.points : 0, cauris: line?.amount ?? 0 };
}
