import "server-only";
import { ENGINES, engineOf, fighterOf, rankOf, type Engine, type Look } from "@p2/pedagogy";
import { z } from "zod";
import type { Prisma } from "@p2/db";
import { asUser, system } from "../db";
import { LearningError } from "../learning/service";
import { topicsOf } from "./basket";
import { poolFor, studentOf, subjectName, sync, type Best } from "./service";

/** Ce qu'un élève voit d'un univers avant de jouer, et ce que l'administration règle. */
type Lang = "fr" | "en";
const label = (x: { name: string; nameEn: string | null }, lang: Lang) => (lang === "en" ? x.nameEn ?? x.name : x.name);

let doors = { at: 0, open: false };
/** Y a-t-il un univers ouvert ? Regardé au plus une fois par minute : c'est dans le menu de chaque page. */
export async function worldsOpen(now = Date.now()): Promise<boolean> {
  if (now - doors.at > 60_000) doors = { at: now, open: (await system("menu de l'élève : un univers est-il ouvert").universe.count({ where: { status: "PUBLISHED", modes: { some: { status: "PUBLISHED" } } } })) > 0 };
  return doors.open;
}

export type Portal = { code: string; name: string; order: number; modes: number; points: number; rank: number };
/** Les mondes ouverts. */
export async function portals(userId: string, lang: Lang = "fr"): Promise<Portal[]> {
  await studentOf(userId);
  return asUser(userId, async (tx) => (await tx.universe.findMany({ where: { status: "PUBLISHED", modes: { some: { status: "PUBLISHED" } } }, orderBy: { order: "asc" }, include: { _count: { select: { modes: { where: { status: "PUBLISHED" } } } }, progress: { where: { studentId: userId }, select: { points: true } } } }))
    .map((u) => { const points = u.progress[0]?.points ?? 0; return { code: u.code, name: label(u, lang), order: u.order, modes: u._count.modes, points, rank: rankOf(points).rank }; }));
}

export type ModeTile = { code: string; name: string; stars: number; played: number; won: number; best: number };
export type UniverseHub = {
  code: string; name: string; levelName: string; me: { name: string; look: Look }; points: number; rank: number; from: number; to: number | null; items: string[]; modes: ModeTile[];
  /** Parties en cours de l'élève, à reprendre. */
  live: { id: string; mode: string; name: string; status: "LOBBY" | "PLAYING"; solo: boolean }[];
  /** Parties qui attendent : celles de l'enseignant, puis celles du même niveau. */
  waiting: { id: string; mode: string; name: string; kind: "CLASS" | "LEVEL"; className: string | null; players: number; startsAt: string | null }[];
};
export async function universeHub(userId: string, code: string, now = new Date(), lang: Lang = "fr"): Promise<UniverseHub> {
  const st = await studentOf(userId);
  // les parties de l'élève dont l'heure est passée se mettent à jour avant d'être montrées
  const stale = await asUser(userId, (tx) => tx.match.findMany({ where: { status: "LOBBY", access: { in: ["LEVEL", "SOLO"] }, startsAt: { lte: now }, academicLevelId: st.academicLevelId, seats: { some: { studentId: userId } } }, take: 5, select: { id: true } }));
  for (const s of stale) await sync(s.id, now);
  return asUser(userId, async (tx) => {
    const u = await tx.universe.findFirst({ where: { code, status: "PUBLISHED" }, include: { modes: { where: { status: "PUBLISHED" }, orderBy: { order: "asc" } }, progress: { where: { studentId: userId } } } });
    if (!u) throw new LearningError(404, "Univers introuvable.");
    const p = u.progress[0], best = (p?.best ?? {}) as Best, points = p?.points ?? 0, r = rankOf(points), f = fighterOf(st.fighterSeed, lang);
    const live = await tx.match.findMany({ where: { mode: { universeId: u.id }, status: { in: ["LOBBY", "PLAYING"] }, seats: { some: { studentId: userId, leftAt: null } } }, orderBy: { createdAt: "desc" }, take: 4, include: { mode: true, _count: { select: { seats: { where: { studentId: { not: null } } } } } } });
    const open = await tx.match.findMany({
      where: { mode: { universeId: u.id, status: "PUBLISHED" }, status: "LOBBY", seats: { none: { studentId: userId } }, OR: [{ access: "CLASS", createdAt: { gt: new Date(now.getTime() - 86_400_000) } }, { access: "LEVEL", academicLevelId: st.academicLevelId, startsAt: { gt: new Date(now.getTime() + 3_000) } }] },
      orderBy: [{ access: "desc" }, { createdAt: "desc" }], take: 6, include: { mode: true, class: { select: { name: true } }, _count: { select: { seats: true } },
    } });
    return {
      code: u.code, name: label(u, lang), levelName: st.levelName, me: f, points, ...r, items: p?.items ?? [],
      modes: u.modes.filter((m) => engineOf(code, m.code)).map((m) => { const b = best[m.code]; return { code: m.code, name: label(m, lang), stars: b?.stars ?? 0, played: b?.played ?? 0, won: b?.won ?? 0, best: b?.score ?? 0 }; }),
      live: live.map((m) => ({ id: m.id, mode: m.mode.code, name: label(m.mode, lang), status: m.status as "LOBBY" | "PLAYING", solo: m.access === "SOLO" })),
      waiting: open.map((m) => ({ id: m.id, mode: m.mode.code, name: label(m.mode, lang), kind: m.access as "CLASS" | "LEVEL", className: m.class?.name ?? null, players: m._count.seats, startsAt: m.startsAt?.toISOString() ?? null })),
    };
  });
}

export type SubjectChoice = { code: string; name: string; chapters: { id: string; title: string }[] };
/** De quoi composer son panier : les matières et chapitres qui ont vraiment des questions pour cet élève. */
export async function choicesFor(userId: string, lang: Lang = "fr"): Promise<SubjectChoice[]> {
  const st = await studentOf(userId);
  return asUser(userId, async (tx) => subjectsOf(tx, topicsOf(await poolFor(tx, userId, st), { subjects: [], chapters: [], difficulty: 1 }, { whole: false, withShapes: false }), lang));
}
export async function subjectsOf(tx: Prisma.TransactionClient, topics: { id: string; subject: string; label: string }[], lang: Lang): Promise<SubjectChoice[]> {
  const codes = [...new Set(topics.map((t) => t.subject))], names = new Map((await tx.subject.findMany({ where: { code: { in: codes } }, select: { code: true, name: true, nameEn: true } })).map((s) => [s.code, subjectName(s, lang)]));
  return codes.map((code) => ({ code, name: names.get(code) ?? code, chapters: topics.filter((t) => t.subject === code).map((t) => ({ id: t.id.slice(2), title: t.label })) }));
}
/** Un mode publié et ses variantes, pour l'écran de préparation. */
export async function modeSheet(userId: string, universe: string, code: string, lang: Lang = "fr") {
  const m = await asUser(userId, (tx) => tx.playMode.findFirst({ where: { code, status: "PUBLISHED", universe: { code: universe, status: "PUBLISHED" } }, include: { universe: true } })), e = engineOf(universe, code);
  if (!m || !e) throw new LearningError(404, "Mode introuvable.");
  return { code, name: label(m, lang), universe: label(m.universe, lang), variants: [...e.variants], seats: { ...e.seats }, teams: e.teams, tunable: tunables(e, (await system("règles en cours d'un mode publié").playModeVersion.findUnique({ where: { modeId_version: { modeId: m.id, version: m.version } }, select: { rules: true } }))?.rules) };
}
export type Watchable = { id: string; mode: string; name: string; players: number; watchers: number };
/** Les parties du niveau de l'élève ouvertes aux spectateurs, en cours en ce moment. */
export async function watchables(userId: string, code: string, now = new Date(), lang: Lang = "fr"): Promise<Watchable[]> {
  const st = await studentOf(userId);
  const rows = await system("parties publiques à regarder : niveau de l'élève vérifié ici").match.findMany({ where: { mode: { universe: { code, status: "PUBLISHED" } }, access: "LEVEL", academicLevelId: st.academicLevelId, status: "PLAYING", config: { path: ["watch"], equals: true }, startedAt: { gt: new Date(now.getTime() - 90 * 60_000) }, seats: { none: { studentId: userId } } }, orderBy: { startedAt: "desc" }, take: 6, include: { mode: true, _count: { select: { seats: true, watchers: true } } } });
  return rows.map((m) => ({ id: m.id, mode: m.mode.code, name: label(m.mode, lang), players: m._count.seats, watchers: m._count.watchers }));
}

// ───────── administration ─────────

export async function adminUniverses() {
  const rows = await system("fiches des univers : administrateur vérifié par la page").universe.findMany({ orderBy: { order: "asc" }, include: { modes: { orderBy: { order: "asc" }, include: { _count: { select: { matches: true } } } } } });
  return rows.map((u) => ({ id: u.id, code: u.code, name: u.name, status: u.status, built: u.modes.filter((m) => engineOf(u.code, m.code)).length, modes: u.modes.map((m) => ({ id: m.id, code: m.code, name: m.name, families: m.families, rule: m.rule, status: m.status, version: m.version, matches: m._count.matches, built: !!engineOf(u.code, m.code) })) }));
}
const bounds = (e: Engine) => (z.toJSONSchema(e.rules as z.ZodType, { io: "input" }).properties ?? {}) as Record<string, { type?: string; minimum?: number; maximum?: number }>;
/** Les règles qu'un hôte peut changer pour sa partie : valeur du moment et bornes. */
export function tunables(e: Engine, current: unknown): RuleField[] {
  const schema = bounds(e), values = e.rules.parse(current ?? {}) as Record<string, number>;
  return (e.tunable ?? []).map((key) => ({ key, value: values[key]!, min: schema[key]?.minimum ?? null, max: schema[key]?.maximum ?? null, whole: schema[key]?.type === "integer" }));
}
export type RuleField = { key: string; value: number; min: number | null; max: number | null; whole: boolean };
export async function adminMode(id: string) {
  const db = system("fiche d'un mode : administrateur vérifié par la page"), m = await db.playMode.findUnique({ where: { id }, include: { universe: true, versions: { orderBy: { version: "desc" }, include: { createdBy: { select: { profile: { select: { displayName: true } } } }, }, take: 20 } } });
  if (!m) throw new LearningError(404, "Mode introuvable.");
  const e = engineOf(m.universe.code, m.code), current = m.versions.find((v) => v.version === m.version) ?? null;
  const schema = e ? (z.toJSONSchema(e.rules as z.ZodType, { io: "input" }).properties ?? {}) as Record<string, { type?: string; minimum?: number; maximum?: number }> : {};
  const safe = (n: number | undefined) => (n === undefined || Math.abs(n) > 1e9 ? null : n), values = (e && current ? e.rules.parse(current.rules) : {}) as Record<string, number>;
  const fields: RuleField[] = Object.entries(schema).map(([key, s]) => ({ key, value: values[key] ?? 0, min: safe(s.minimum), max: safe(s.maximum), whole: s.type === "integer" }));
  const month = await db.match.groupBy({ by: ["status"], where: { modeId: id, createdAt: { gt: new Date(Date.now() - 30 * 86_400_000) } }, _count: true });
  return { id: m.id, code: m.code, name: m.name, nameEn: m.nameEn, rule: m.rule, status: m.status, version: m.version, built: !!e, universe: { code: m.universe.code, name: m.universe.name, status: m.universe.status }, fields, rewards: Rewards.parse(current?.rewards ?? {}), versions: m.versions.map((v) => ({ version: v.version, note: v.note, at: v.createdAt, by: v.createdBy?.profile?.displayName ?? null })), month: Object.fromEntries(month.map((x) => [x.status, x._count])) as Record<string, number> };
}
const audit = (tx: Prisma.TransactionClient, e: { actorId: string; action: string; entityType: string; entityId: string; metadata?: Record<string, unknown> }) => tx.auditLog.create({ data: { actorUserId: e.actorId, action: e.action, entityType: e.entityType, entityId: e.entityId, metadata: (e.metadata ?? {}) as Prisma.InputJsonValue } });
const Rewards = z.object({ base: z.number().int().min(0).max(200).default(15), win: z.number().int().min(0).max(300).default(35), star: z.number().int().min(0).max(100).default(10) });

/** Ouvre ou coupe un mode. Une partie déjà commencée va au bout. */
export async function setModeStatus(actorId: string, id: string, open: boolean): Promise<void> {
  const db = system("ouverture ou coupure d'un mode : administrateur vérifié"), m = await db.playMode.findUnique({ where: { id }, include: { universe: true } });
  if (!m) throw new LearningError(404, "Mode introuvable.");
  if (open && !ENGINES[`${m.universe.code}/${m.code}`]) throw new LearningError(409, "Ce mode est encore en construction : il ne peut pas s'ouvrir.");
  await db.$transaction(async (tx) => {
    await tx.playMode.update({ where: { id }, data: { status: open ? "PUBLISHED" : "DRAFT" } });
    await audit(tx, { actorId, action: open ? "mode.publish" : "mode.close", entityType: "play_mode", entityId: id });
  });
}
export async function setUniverseStatus(actorId: string, id: string, open: boolean): Promise<void> {
  const db = system("ouverture ou coupure d'un univers : administrateur vérifié"), u = await db.universe.findUnique({ where: { id }, include: { modes: { where: { status: "PUBLISHED" }, select: { id: true } } } });
  if (!u) throw new LearningError(404, "Univers introuvable.");
  if (open && !u.modes.length) throw new LearningError(409, "Ouvre d'abord au moins un de ses modes.");
  await db.$transaction(async (tx) => {
    await tx.universe.update({ where: { id }, data: { status: open ? "PUBLISHED" : "DRAFT" } });
    await audit(tx, { actorId, action: open ? "universe.publish" : "universe.close", entityType: "universe", entityId: id });
  });
}
/** Nouvelle version des règles. Les parties en cours gardent la leur ; on peut toujours revenir à une ancienne. */
export async function saveRules(actorId: string, id: string, raw: Record<string, unknown>, rewards: unknown, note: string): Promise<number> {
  const db = system("réglage d'un mode : administrateur vérifié"), m = await db.playMode.findUnique({ where: { id }, include: { universe: true } }), e = m && engineOf(m.universe.code, m.code);
  if (!m || !e) throw new LearningError(404, "Mode introuvable.");
  const rules = e.rules.safeParse(raw), pay = Rewards.safeParse(rewards);
  if (!rules.success || !pay.success) throw new LearningError(422, "Une valeur sort des limites permises. Rien n'a été enregistré.");
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM play_modes WHERE id = ${id}::uuid FOR UPDATE`;
    const version = ((await tx.playModeVersion.aggregate({ where: { modeId: id }, _max: { version: true } }))._max.version ?? 0) + 1;
    await tx.playModeVersion.create({ data: { modeId: id, version, rules: rules.data as Prisma.InputJsonValue, rewards: pay.data, note: note.trim().slice(0, 200) || null, createdByUserId: actorId } });
    await tx.playMode.update({ where: { id }, data: { version } });
    await audit(tx, { actorId, action: "mode.rules", entityType: "play_mode", entityId: id, metadata: { version } });
    return version;
  });
}
export async function useVersion(actorId: string, id: string, version: number): Promise<void> {
  const db = system("retour à une version de règles : administrateur vérifié");
  if (!(await db.playModeVersion.count({ where: { modeId: id, version } }))) throw new LearningError(404, "Version introuvable.");
  await db.$transaction(async (tx) => { await tx.playMode.update({ where: { id }, data: { version } }); await audit(tx, { actorId, action: "mode.version", entityType: "play_mode", entityId: id, metadata: { version } }); });
}
