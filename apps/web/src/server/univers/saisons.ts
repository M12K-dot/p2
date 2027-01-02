import "server-only";
import { z } from "zod";
import { TEMPERAMENTS, dayBounds, ecole, engineOf, fighterOf, shortName, type Look, type RewardRules } from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { asUser, system } from "../db";
import { loadRewardRules, lockStudent } from "../gamification/service";
import { LearningError } from "../learning/service";
import { studentOf } from "./service";

/**
 * Saisons classées, bourse de points virtuels et vitrine d'un univers.
 *
 * Un univers en a dès qu'il a une ligne dans `universe_settings` ; les autres ne changent pas. Les
 * points se gagnent en jouant, ne s'achètent pas, ne se convertissent pas, et servent à choisir des
 * insignes dont le prix est affiché. Les parties classées sont comptées jusqu'à un nombre par jour :
 * jouer plus reste possible, sans avantage à enchaîner. Une saison se ferme à la première lecture
 * après sa fin, sans tâche planifiée.
 */
type Lang = "fr" | "en";
const int = (d: number, min: number, max: number) => z.number().int().min(min).max(max).default(d);
export const Evenement = z.object({ nom: z.string().trim().min(3).max(60), nomEn: z.string().trim().max(60).default(""), modes: z.array(z.string().max(60)).max(15).default([]), debut: z.iso.datetime({ offset: true }), fin: z.iso.datetime({ offset: true }), bonus: int(50, 0, 100) });
export type Evenement = z.infer<typeof Evenement>;
const SAISONS = [{ fr: "Saison de l'Harmattan", en: "Harmattan Season" }, { fr: "Saison des Premières Pluies", en: "First Rains Season" }, { fr: "Saison des Manguiers", en: "Mango Season" }, { fr: "Saison du Cacao", en: "Cocoa Season" }];
export const Reglages = z.object({
  saison: z.object({ jours: int(28, 7, 120), parJour: int(5, 1, 30), partie: int(5, 0, 50), victoire: int(15, 0, 100), etoile: int(3, 0, 50), juste: int(1, 0, 10), conseil: int(5, 1, 20), minimum: int(3, 1, 30), noms: z.array(z.object({ fr: z.string().trim().min(3).max(60), en: z.string().trim().min(3).max(60) })).min(1).max(12).default(SAISONS) }).prefault({}),
  bourse: z.object({ partie: int(5, 0, 50), victoire: int(10, 0, 100), etoile: int(2, 0, 50), presidence: int(100, 0, 1000), conseil: int(40, 0, 1000) }).prefault({}),
  adversaires: z.array(z.enum(TEMPERAMENTS)).min(3).default([...TEMPERAMENTS]),
  vitrine: z.partialRecord(z.enum(ecole.INSIGNES), z.object({ prix: z.number().int().min(1).max(5000), ouvert: z.boolean() })).default({}),
  evenements: z.array(Evenement).max(12).default([]),
});
export type Reglages = z.infer<typeof Reglages>;
export const TITRES = ["presidence", "conseil"] as const;
export type Titre = (typeof TITRES)[number];

export async function reglagesDe(tx: Tx, universeId: string): Promise<Reglages | null> {
  const row = await tx.universeSettings.findUnique({ where: { universeId }, select: { config: true } });
  return row ? Reglages.parse(row.config) : null;
}
export const vitrineDe = (c: Reglages) => ecole.INSIGNES.map((code) => ({ code, prix: c.vitrine[code]?.prix ?? ecole.PRIX_INSIGNES[code], ouvert: c.vitrine[code]?.ouvert ?? true }));
export const evenementsDe = (c: Reglages, now: Date) => c.evenements.filter((e) => new Date(e.debut) <= now && now < new Date(e.fin));

// ───────── saison ─────────

const DAY = 86_400_000;
type Season = Prisma.UniverseSeasonGetPayload<object>;
/** La saison en cours. Ferme celles qui sont finies et ouvre la suivante ; un seul appel à la fois par univers. */
export async function saisonEnCours(tx: Tx, universeId: string, c: Reglages, now: Date): Promise<Season> {
  const last = () => tx.universeSeason.findFirst({ where: { universeId }, orderBy: { number: "desc" } });
  const seen = await last();
  if (seen && seen.endsAt > now) return seen;
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`season:${universeId}`}))::text`;
  let s = await last();
  if (s && s.endsAt > now) return s;
  if (s && !s.closedAt) await fermer(tx, s, c, now);
  // après une longue pause, la nouvelle saison part d'aujourd'hui, pas de l'ancienne date
  const number = (s?.number ?? 0) + 1, name = c.saison.noms[(number - 1) % c.saison.noms.length]!, start = s && now.getTime() - s.endsAt.getTime() < c.saison.jours * DAY ? s.endsAt : now;
  s = await tx.universeSeason.create({ data: { universeId, number, name: name.fr, nameEn: name.en, startsAt: start, endsAt: new Date(start.getTime() + c.saison.jours * DAY) } });
  return s;
}
const ORDER = [{ points: "desc" as const }, { won: "desc" as const }, { played: "asc" as const }, { createdAt: "asc" as const }, { id: "asc" as const }];
async function fermer(tx: Tx, s: Season, c: Reglages, now: Date): Promise<void> {
  if (!(await tx.universeSeason.updateMany({ where: { id: s.id, closedAt: null }, data: { closedAt: now } })).count) return;
  const levels = await tx.universeStanding.findMany({ where: { seasonId: s.id }, distinct: ["academicLevelId"], select: { academicLevelId: true } });
  for (const l of levels) {
    const rows = await tx.universeStanding.findMany({ where: { seasonId: s.id, academicLevelId: l.academicLevelId }, orderBy: ORDER, select: { id: true, studentId: true, played: true, points: true } });
    let place = 0;
    for (const [i, r] of rows.entries()) {
      const eligible = r.played >= c.saison.minimum && r.points > 0, at = eligible ? place++ : null, title: Titre | null = at === 0 ? "presidence" : at !== null && at < c.saison.conseil ? "conseil" : null;
      await tx.universeStanding.update({ where: { id: r.id }, data: { rank: i + 1, title } });
      if (title) await mouvement(tx, { studentId: r.studentId, universeId: s.universeId, kind: "titre", ref: s.id, amount: c.bourse[title] });
    }
  }
}

// ───────── bourse ─────────

/** Un mouvement de points virtuels : une seule fois par (`kind`, `ref`), jamais sous zéro. Rend le solde. */
export async function mouvement(tx: Tx, m: { studentId: string; universeId: string; kind: "partie" | "titre" | "vitrine"; ref: string; amount: number; matchId?: string }): Promise<number> {
  const where = { studentId_universeId: { studentId: m.studentId, universeId: m.universeId } };
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`wallet:${m.universeId}:${m.studentId}`}))::text`;
  const w = await tx.universeWallet.upsert({ where, create: where.studentId_universeId, update: {} });
  if (!m.amount || (await tx.universeLedger.count({ where: { studentId: m.studentId, universeId: m.universeId, kind: m.kind, ref: m.ref } }))) return w.balance;
  const balance = w.balance + m.amount;
  if (balance < 0) throw new LearningError(409, "Il te manque des cauris.");
  await tx.universeLedger.create({ data: { studentId: m.studentId, universeId: m.universeId, matchId: m.matchId ?? null, kind: m.kind, ref: m.ref, amount: m.amount, balanceAfter: balance } });
  await tx.universeWallet.update({ where, data: { balance } });
  return balance;
}

export type Joue = { mode: string; won: boolean; stars: number; correct: number; at: Date };
/** Ce que vaut une partie classée : la même règle pour la compter et pour la montrer. */
export function gains(c: Reglages, p: Joue): { points: number; cauris: number; evenement: Evenement | null } {
  const e = evenementsDe(c, p.at).filter((x) => !x.modes.length || x.modes.includes(p.mode)).sort((a, b) => b.bonus - a.bonus)[0] ?? null, k = 1 + (e?.bonus ?? 0) / 100;
  const q = c.saison, b = c.bourse;
  return { points: Math.round((q.partie + (p.won ? q.victoire : 0) + p.stars * q.etoile + Math.min(20, p.correct) * q.juste) * k), cauris: b.partie + (p.won ? b.victoire : 0) + p.stars * b.etoile, evenement: e };
}
/** Une partie aux règles changées, ou contre des guerriers dont on a choisi le niveau, reste hors classement. */
export const classee = (config: { tune?: Record<string, number>; rivals?: number }) => !Object.keys(config.tune ?? {}).length && !config.rivals;

const partiesDuJour = (tx: Tx, studentId: string, universeId: string, rules: RewardRules, now: Date) => { const d = dayBounds(rules, now); return tx.universeLedger.count({ where: { studentId, universeId, kind: "partie", createdAt: { gte: d.start, lt: d.end } } }); };
/** À la fin d'une partie : saison et bourse, une seule fois par siège. */
export async function compterPartie(tx: Tx, o: { studentId: string; universeId: string; seatId: string; matchId: string; classee: boolean; joue: Joue }, rules: RewardRules, now = new Date()): Promise<void> {
  const c = await reglagesDe(tx, o.universeId);
  if (!c || !o.classee) return;
  const done = await tx.universeLedger.count({ where: { studentId: o.studentId, universeId: o.universeId, kind: "partie", ref: o.seatId } });
  if (done || (await partiesDuJour(tx, o.studentId, o.universeId, rules, now)) >= c.saison.parJour) return;
  const level = (await tx.student.findUniqueOrThrow({ where: { userId: o.studentId }, select: { academicLevelId: true } })).academicLevelId;
  if (!level) return;
  const g = gains(c, o.joue), s = await saisonEnCours(tx, o.universeId, c, now), key = { seasonId_studentId: { seasonId: s.id, studentId: o.studentId } };
  // une classe changée en cours de saison : les points suivent l'élève dans son nouveau niveau
  await tx.universeStanding.upsert({ where: key, create: { ...key.seasonId_studentId, academicLevelId: level, points: g.points, played: 1, won: Number(o.joue.won) }, update: { academicLevelId: level, points: { increment: g.points }, played: { increment: 1 }, won: { increment: Number(o.joue.won) } } });
  await mouvement(tx, { studentId: o.studentId, universeId: o.universeId, kind: "partie", ref: o.seatId, amount: Math.max(1, g.cauris), matchId: o.matchId });
}

// ───────── ce que l'élève voit ─────────

export type Place = { rank: number; name: string; look: Look; points: number; won: number; played: number; insigne: string | null; me: boolean; title: Titre | null };
export type Palmares = {
  saison: { number: number; name: string; endsAt: string; days: number }; level: string; table: Place[]; mine: Place | null; players: number; conseil: number; minimum: number;
  jour: { done: number; max: number }; bourse: { balance: number; worn: string | null }; past: { number: number; name: string; rank: number; points: number; title: Titre | null }[];
  /** Siège-t-il au conseil de son niveau ? Alors il peut proposer ses règles à tout le niveau. */
  siege: Titre | null; evenements: { nom: string; modes: string[]; fin: string; bonus: number }[];
};
const nameOf = (s: { name: string; nameEn: string | null }, lang: Lang) => (lang === "en" ? s.nameEn ?? s.name : s.name);
async function univers(tx: Tx, code: string) { const u = await tx.universe.findFirst({ where: { code, status: "PUBLISHED" }, select: { id: true } }); if (!u) throw new LearningError(404, "Univers introuvable."); return u; }

/** Titre d'un élève pour cette saison : celui gagné à la précédente ; pour la première, sa place du moment. */
export async function titreDe(tx: Tx, universeId: string, studentId: string, levelId: string, c: Reglages, now: Date): Promise<Titre | null> {
  const s = await saisonEnCours(tx, universeId, c, now), before = await tx.universeSeason.findFirst({ where: { universeId, number: s.number - 1 }, select: { id: true } });
  if (before) { const old = await tx.universeStanding.findUnique({ where: { seasonId_studentId: { seasonId: before.id, studentId } }, select: { title: true, academicLevelId: true } }); return old?.academicLevelId === levelId ? (old.title as Titre | null) : null; }
  const top = await tx.universeStanding.findMany({ where: { seasonId: s.id, academicLevelId: levelId, played: { gte: c.saison.minimum }, points: { gt: 0 } }, orderBy: ORDER, take: c.saison.conseil, select: { studentId: true } }), at = top.findIndex((x) => x.studentId === studentId);
  return at < 0 ? null : at === 0 ? "presidence" : "conseil";
}

export async function palmares(userId: string, code: string, now = new Date(), lang: Lang = "fr", take = 20): Promise<Palmares | null> {
  const st = await studentOf(userId), rules = await loadRewardRules();
  return system("classement d'un niveau : noms d'arène seulement, élève vérifié").$transaction(async (tx) => {
    const u = await univers(tx, code), c = await reglagesDe(tx, u.id);
    if (!c) return null;
    const s = await saisonEnCours(tx, u.id, c, now), where = { seasonId: s.id, academicLevelId: st.academicLevelId };
    const [rows, players, own, wallet, today, titre] = [await tx.universeStanding.findMany({ where, orderBy: ORDER, take, include: { student: { select: { fighterSeed: true } } } }), await tx.universeStanding.count({ where }), await tx.universeStanding.findUnique({ where: { seasonId_studentId: { seasonId: s.id, studentId: userId } } }), await tx.universeWallet.findUnique({ where: { studentId_universeId: { studentId: userId, universeId: u.id } } }), await partiesDuJour(tx, userId, u.id, rules, now), await titreDe(tx, u.id, userId, st.academicLevelId, c, now)];
    const wear = new Map((await tx.universeWallet.findMany({ where: { universeId: u.id, studentId: { in: rows.map((r) => r.studentId) } }, select: { studentId: true, worn: true } })).map((w) => [w.studentId, w.worn]));
    let seat = 0;
    const line = (r: (typeof rows)[number] | (NonNullable<typeof own> & { student: { fighterSeed: number } }), rank: number): Place => { const f = fighterOf(r.student.fighterSeed, lang), ok = r.played >= c.saison.minimum && r.points > 0, at = ok ? seat++ : 99; return { rank, name: f.name, look: f.look, points: r.points, won: r.won, played: r.played, insigne: wear.get(r.studentId) ?? null, me: r.studentId === userId, title: at === 0 ? "presidence" : at < c.saison.conseil ? "conseil" : null }; };
    const table = rows.map((r, i) => line(r, i + 1)), listed = table.find((x) => x.me);
    const ahead = own && !listed ? await tx.universeStanding.count({ where: { ...where, OR: [{ points: { gt: own.points } }, { points: own.points, won: { gt: own.won } }, { points: own.points, won: own.won, played: { lt: own.played } }] } }) : 0;
    const past = await tx.universeStanding.findMany({ where: { studentId: userId, rank: { not: null }, season: { universeId: u.id } }, orderBy: { season: { number: "desc" } }, take: 6, include: { season: true } });
    return {
      saison: { number: s.number, name: nameOf(s, lang), endsAt: s.endsAt.toISOString(), days: Math.max(1, Math.ceil((s.endsAt.getTime() - now.getTime()) / DAY)) }, level: st.levelName, table, players, conseil: c.saison.conseil, minimum: c.saison.minimum,
      mine: listed ?? (own && own.academicLevelId === st.academicLevelId ? { ...line({ ...own, student: { fighterSeed: st.fighterSeed } }, ahead + 1), title: null, insigne: wallet?.worn ?? null } : null),
      jour: { done: Math.min(today, c.saison.parJour), max: c.saison.parJour }, bourse: { balance: wallet?.balance ?? 0, worn: wallet?.worn ?? null },
      past: past.map((p) => ({ number: p.season.number, name: nameOf(p.season, lang), rank: p.rank!, points: p.points, title: p.title as Titre | null })), siege: titre,
      evenements: evenementsDe(c, now).map((e) => ({ nom: lang === "en" && e.nomEn ? e.nomEn : e.nom, modes: e.modes, fin: e.fin, bonus: e.bonus })),
    };
  }, { timeout: 20_000 });
}

export type Registre = {
  parties: { id: string; mode: string; name: string; at: string; rank: number | null; players: number; score: number | null; won: boolean; stars: number; cauris: number; classee: boolean }[];
  mouvements: { id: string; kind: "partie" | "titre" | "vitrine"; label: string; amount: number; balance: number; at: string }[];
};
/** L'histoire de l'élève : ses parties, et chaque mouvement de sa bourse. Lu avec ses propres droits. */
export async function registre(userId: string, code: string, lang: Lang = "fr"): Promise<Registre> {
  return asUser(userId, async (tx) => {
    const u = await univers(tx, code);
    const seats = await tx.matchSeat.findMany({ where: { studentId: userId, match: { status: "FINISHED", mode: { universeId: u.id } } }, orderBy: { createdAt: "desc" }, take: 30, include: { match: { include: { mode: true, _count: { select: { seats: true } } } } } });
    const ledger = await tx.universeLedger.findMany({ where: { studentId: userId, universeId: u.id }, orderBy: { createdAt: "desc" }, take: 60, include: { match: { select: { mode: { select: { name: true, nameEn: true } } } } } });
    const paid = new Map(ledger.filter((l) => l.kind === "partie").map((l) => [l.ref, l.amount]));
    return {
      parties: seats.map((s) => ({ id: s.matchId, mode: s.match.mode.code, name: nameOf(s.match.mode, lang), at: (s.match.finishedAt ?? s.createdAt).toISOString(), rank: s.rank, players: s.match._count.seats, score: s.score, won: s.won === true, stars: s.stars ?? 0, cauris: paid.get(s.id) ?? 0, classee: paid.has(s.id) })),
      mouvements: ledger.map((l) => ({ id: l.id, kind: l.kind as Registre["mouvements"][number]["kind"], label: l.kind === "partie" ? (l.match ? nameOf(l.match.mode, lang) : "") : l.kind === "vitrine" ? l.ref : "", amount: l.amount, balance: l.balanceAfter, at: l.createdAt.toISOString() })),
    };
  });
}

export type Vitrine = { balance: number; worn: string | null; items: { code: ecole.Insigne; prix: number; mine: boolean }[] };
export async function vitrine(userId: string, code: string): Promise<Vitrine | null> {
  await studentOf(userId);
  const db = system("prix de la vitrine, pour l'élève connecté"), u = await univers(db, code), c = await reglagesDe(db, u.id);
  if (!c) return null;
  return asUser(userId, async (tx) => {
    const w = await tx.universeWallet.findUnique({ where: { studentId_universeId: { studentId: userId, universeId: u.id } } }), mine = new Set((await tx.universeLedger.findMany({ where: { studentId: userId, universeId: u.id, kind: "vitrine" }, select: { ref: true } })).map((l) => l.ref));
    return { balance: w?.balance ?? 0, worn: w?.worn ?? null, items: vitrineDe(c).filter((v) => v.ouvert || mine.has(v.code)).map((v) => ({ code: v.code, prix: v.prix, mine: mine.has(v.code) })) };
  });
}
/** Prend un insigne au prix affiché : si le prix a changé depuis, rien n'est retiré. */
export async function prendreInsigne(userId: string, code: string, insigne: string, prix: number, lang: Lang = "fr"): Promise<void> {
  await studentOf(userId);
  await system("choix d'un insigne par l'élève connecté").$transaction(async (tx) => {
    await lockStudent(tx, userId);
    const u = await univers(tx, code), c = await reglagesDe(tx, u.id), v = c && vitrineDe(c).find((x) => x.code === insigne && x.ouvert);
    if (!v) throw new LearningError(404, lang === "en" ? "That badge isn't on display." : "Cet insigne n'est pas en vitrine.");
    if (v.prix !== prix) throw new LearningError(409, lang === "en" ? "The price has just changed. Have another look." : "Le prix vient de changer. Regarde à nouveau.");
    const w = await tx.universeWallet.findUnique({ where: { studentId_universeId: { studentId: userId, universeId: u.id } } });
    if (await tx.universeLedger.count({ where: { studentId: userId, universeId: u.id, kind: "vitrine", ref: v.code } })) return;
    if ((w?.balance ?? 0) < v.prix) throw new LearningError(409, lang === "en" ? "You need more cowries." : "Il te manque des cauris.");
    await mouvement(tx, { studentId: userId, universeId: u.id, kind: "vitrine", ref: v.code, amount: -v.prix });
    await tx.universeWallet.update({ where: { studentId_universeId: { studentId: userId, universeId: u.id } }, data: { worn: v.code } });
  });
}
/** Porte un insigne à soi, ou aucun. */
export async function porterInsigne(userId: string, code: string, insigne: string | null): Promise<void> {
  await studentOf(userId);
  const db = system("insigne porté par l'élève connecté"), u = await univers(db, code), key = { studentId: userId, universeId: u.id };
  if (insigne && !(await db.universeLedger.count({ where: { ...key, kind: "vitrine", ref: insigne } }))) throw new LearningError(404, "Cet insigne n'est pas à toi.");
  await db.universeWallet.updateMany({ where: key, data: { worn: insigne } });
}

// ───────── administration ─────────

const journal = (tx: Tx, actorId: string, action: string, entityId: string, metadata: Record<string, unknown> = {}) => tx.auditLog.create({ data: { actorUserId: actorId, action, entityType: "universe", entityId, metadata: metadata as Prisma.InputJsonValue } });
export async function adminReglages(id: string, now = new Date()) {
  const db = system("réglages d'un univers : administrateur vérifié par la page"), u = await db.universe.findUnique({ where: { id }, include: { modes: { orderBy: { order: "asc" }, select: { code: true, name: true } }, settings: true, seasons: { orderBy: { number: "desc" }, take: 8, include: { _count: { select: { standings: true } } } } } });
  if (!u) throw new LearningError(404, "Univers introuvable.");
  const c = u.settings ? Reglages.parse(u.settings.config) : null;
  const tops = await db.universeStanding.findMany({ where: { seasonId: { in: u.seasons.map((s) => s.id) }, title: "presidence" }, include: { academicLevel: { select: { name: true } }, student: { select: { fighterSeed: true } } } });
  return { id: u.id, code: u.code, name: u.name, modes: u.modes, config: c, vitrine: c ? vitrineDe(c) : [], enCours: c ? evenementsDe(c, now).length : 0, saisons: u.seasons.map((s) => ({ id: s.id, number: s.number, name: s.name, startsAt: s.startsAt, endsAt: s.endsAt, closedAt: s.closedAt, players: s._count.standings, presidents: tops.filter((t) => t.seasonId === s.id).map((t) => ({ level: t.academicLevel.name, fighter: shortName(fighterOf(t.student.fighterSeed).name) })) })) };
}
/** Enregistre les réglages d'un univers. Une valeur hors bornes, et rien ne change. */
export async function saveReglages(actorId: string, id: string, raw: unknown): Promise<void> {
  const c = Reglages.safeParse(raw), db = system("réglages d'un univers : administrateur vérifié");
  if (!c.success) throw new LearningError(422, "Une valeur sort des limites permises. Rien n'a été enregistré.");
  const u = await db.universe.findUnique({ where: { id }, include: { modes: { select: { code: true } } } });
  if (!u) throw new LearningError(404, "Univers introuvable.");
  for (const e of c.data.evenements) {
    if (new Date(e.fin) <= new Date(e.debut)) throw new LearningError(422, `L'événement « ${e.nom} » finit avant de commencer.`);
    if (e.modes.some((m) => !engineOf(u.code, m))) throw new LearningError(422, `L'événement « ${e.nom} » cite un mode inconnu.`);
  }
  await db.$transaction(async (tx) => {
    const data = { config: c.data as unknown as Prisma.InputJsonValue, updatedByUserId: actorId };
    await tx.universeSettings.upsert({ where: { universeId: id }, create: { universeId: id, ...data }, update: data });
    await journal(tx, actorId, "universe.settings", id);
  });
}
/** Avance ou recule la fin de la saison en cours. Une date passée la ferme à la prochaine lecture. */
export async function dateSaison(actorId: string, id: string, fin: Date): Promise<void> {
  const db = system("fin de saison : administrateur vérifié"), s = await db.universeSeason.findFirst({ where: { universeId: id, closedAt: null }, orderBy: { number: "desc" } });
  if (!s) throw new LearningError(404, "Aucune saison en cours.");
  if (Number.isNaN(fin.getTime()) || fin <= s.startsAt) throw new LearningError(422, "La saison doit finir après son début.");
  await db.$transaction(async (tx) => { await tx.universeSeason.update({ where: { id: s.id }, data: { endsAt: fin } }); await journal(tx, actorId, "universe.season", id, { number: s.number, endsAt: fin.toISOString() }); });
}
