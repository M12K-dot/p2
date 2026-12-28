import "server-only";
import { z } from "zod";
import { fighterOf, sceaux, shortName } from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { system } from "../../db";
import { assertRole, assertTeachesClass, type Actor } from "../../authz";
import { LearningError } from "../../learning/service";
import { Basket, poolOf, topicsOf } from "../basket";
import { openMode } from "../service";
import { MODE, UNIVERS, introuvable, ouvrir, reglagesCourants, reveiller } from "./campagnes";
import { charger, lockCampaign } from "./monde";
import { sync } from "./jeu";
import { refuser } from "./textes";

/** Mener une campagne : l'enseignant pour ses classes, l'administrateur pour toutes. */
const L = sceaux.loi;
const admin = (a: Actor) => a.roles.includes("ADMIN");
const audit = (tx: Tx, actor: Actor, action: string, entityId: string, metadata: Record<string, unknown> = {}) => tx.auditLog.create({ data: { actorUserId: actor.id, action, entityType: "barrier_campaign", entityId, metadata: metadata as Prisma.InputJsonValue } });
const Nom = z.string().trim().min(2).max(60).regex(/^[\p{L}\p{N} '’.,:!?()-]+$/u, "Le nom contient un signe interdit.");
const Commun = z.object({ name: Nom, jours: z.number().int().min(3).max(120), basket: Basket, colonies: z.number().int().min(2).max(10), debut: z.coerce.date().nullable().default(null) });

/** Une classe, ou plusieurs l'une contre l'autre. Avec un code, un collègue peut faire entrer la sienne. */
export const DeClasse = Commun.extend({ classIds: z.array(z.uuid()).min(1).max(12), code: z.boolean().default(false) });
export async function creerPourClasses(actor: Actor, raw: unknown, now = new Date()): Promise<string> {
  const o = DeClasse.parse(raw), db = system("campagne de classe : enseignant de chaque classe vérifié"), ids = [...new Set(o.classIds)]; for (const id of ids) await assertTeachesClass(db, actor, id);
  const classes = await db.class.findMany({ where: { id: { in: ids }, archivedAt: null } }); if (classes.length !== ids.length) throw new LearningError(404, "Classe introuvable.");
  return db.$transaction(async (tx) => {
    await openMode(tx, UNIVERS, MODE); for (const c of classes) if (!topicsOf(await poolOf(tx, c), o.basket, { whole: false, withShapes: false }).length) throw new LearningError(404, `Aucune question n'est prête avec ce choix pour ${c.name}.`);
    const { g, version } = await reglagesCourants(tx), id = await ouvrir(tx, { name: o.name, format: ids.length > 1 || o.code ? "INTERCLASSES" : "CLASSE", hostUserId: actor.id, g: avec(g, o.colonies), version, basket: o.basket, jours: o.jours, debut: o.debut ?? undefined, code: o.code, scopes: ids.map((classId) => ({ classId })) }, now); await audit(tx, actor, "barrieres.open", id, { classes: ids.length }); return id;
  }, { timeout: 20_000 });
}
/** Le nombre de colonies voulu : celles des réglages d'abord, puis d'autres du catalogue. */
const avec = (g: sceaux.loi.Reglages, n: number) => { const have = g.colonies.slice(0, n), more = L.COLONIES.filter((c) => !have.some((x) => x.code === c)).slice(0, n - have.length).map((code, i) => L.ColonieReglage.parse({ code, difficulte: (1 + (i % 3)) as 1 })); return L.Reglages.parse({ ...g, colonies: [...have, ...more] }); };

/** Grande campagne : ouverte à tous, à des niveaux, ou à des établissements. */
export const Grande = Commun.extend({ format: z.enum(["OUVERTE", "ETABLISSEMENTS"]), levelIds: z.array(z.uuid()).max(60).default([]), schoolIds: z.array(z.uuid()).max(200).default([]) });
export async function creerGrande(actor: Actor, raw: unknown, now = new Date()): Promise<string> {
  assertRole(actor, "ADMIN"); const o = Grande.parse(raw), db = system("grande campagne : administrateur vérifié");
  if ((await db.academicLevel.count({ where: { id: { in: o.levelIds } } })) !== new Set(o.levelIds).size || (await db.school.count({ where: { id: { in: o.schoolIds } } })) !== new Set(o.schoolIds).size) throw new LearningError(404, "Un niveau ou un établissement est introuvable.");
  return db.$transaction(async (tx) => { await openMode(tx, UNIVERS, MODE); const { g, version } = await reglagesCourants(tx), id = await ouvrir(tx, { name: o.name, format: o.format, hostUserId: actor.id, g: avec(g, o.colonies), version, basket: o.basket, jours: o.jours, debut: o.debut ?? undefined, code: false, scopes: [...new Set(o.levelIds)].map((academicLevelId): { academicLevelId?: string; schoolId?: string } => ({ academicLevelId })).concat(o.format === "ETABLISSEMENTS" ? [...new Set(o.schoolIds)].map((schoolId) => ({ schoolId })) : []) }, now); await audit(tx, actor, "barrieres.open", id, { format: o.format }); return id; }, { timeout: 20_000 });
}

/** L'enseignant de la campagne ou de l'une de ses classes ; l'administrateur partout. */
async function mener(actor: Actor, id: string) {
  const db = system("campagne menée par cet adulte, vérifié ici"), c = z.uuid().safeParse(id).success ? await db.barrierCampaign.findFirst({ where: { id, ...(admin(actor) ? {} : { format: { in: ["CLASSE", "INTERCLASSES"] }, OR: [{ hostUserId: actor.id }, { scopes: { some: { class: { teacherId: actor.id } } } }] }) } }) : null; if (!c) throw introuvable("fr"); return { db, c };
}
async function moderer(actor: Actor, id: string, action: string, meta: Record<string, unknown>, f: (m: sceaux.loi.Monde, tx: Tx) => Promise<void> | void, now = new Date()): Promise<void> {
  const { db, c } = await mener(actor, id); if (c.status !== "OUVERTE" && c.status !== "PREPAREE") throw new LearningError(409, "Cette campagne est terminée.");
  await db.$transaction(async (tx) => { await lockCampaign(tx, id); const x = await charger(tx, id, now); L.avancer(x.m, x.h, now.getTime()); try { await f(x.m, tx); } catch (e) { refuser(e, "fr"); } await x.flush(now); await audit(tx, actor, action, id, meta); }, { timeout: 30_000 });
}
/** Accepter ou refuser une loi en attente. Refusée, elle est remboursée. */
export const relireLoi = (actor: Actor, id: string, law: string, oui: boolean, now = new Date()) => moderer(actor, id, "barrieres.law", { law, oui }, async (m, tx) => { L.relire(m, law, oui, now.getTime()); await tx.barrierLaw.update({ where: { id: law }, data: { reviewedBy: actor.id, reviewedAt: now } }); }, now);
export const dissoudreAlliance = (actor: Actor, id: string, alliance: string, now = new Date()) => moderer(actor, id, "barrieres.dissolve", { alliance }, (m) => { const a = L.enJeu(m).find((x) => x.id === alliance); L.dissoudre(m, alliance); L.dire(m, { k: "alliance-dissoute", to: a?.membres ?? [] }); }, now);
/** Retirer un élève, ou le laisser revenir. L'enseignant n'agit que sur les siens. */
export const exclure = (actor: Actor, id: string, participant: string, dehors: boolean, now = new Date()) => moderer(actor, id, "barrieres.exclude", { participant, dehors }, async (m, tx) => {
  const p = await tx.barrierParticipant.findFirst({ where: { id: participant, campaignId: id, studentId: { not: null }, ...(admin(actor) ? {} : { student: { classes: { some: { status: "ACTIVE", class: { teacherId: actor.id } } } } }) } }); if (!p) throw new LearningError(404, "Élève introuvable dans cette campagne."); const j = m.gens.get(p.id)!;
  if (dehors && L.allianceDe(L.enJeu(m), j.id)) L.quitter(m, j.id, now.getTime(), { libre: true }); j.statut = dehors ? "EXCLU" : "ACTIF"; if (dehors) await tx.barrierTrial.updateMany({ where: { participantId: p.id, state: "ENCOURS" }, data: { state: "ABANDON", endedAt: now } });
}, now);
/** Arrêter avant la fin. Rien n'est effacé : les points et l'histoire restent lisibles. */
export async function arreterCampagne(actor: Actor, id: string, now = new Date()): Promise<void> { const { db } = await mener(actor, id); await db.$transaction(async (tx) => { await lockCampaign(tx, id); const n = await tx.barrierCampaign.updateMany({ where: { id, status: { in: ["OUVERTE", "PREPAREE"] } }, data: { status: "ANNULEE", finishedAt: now, code: null, version: { increment: 1 } } }); if (n.count) await audit(tx, actor, "barrieres.stop", id); }); }

/** Les campagnes que cet adulte peut mener. */
export async function campagnesMenees(actor: Actor, now = new Date()) {
  await reveiller(now); const rows = await system("campagnes de l'adulte connecté").barrierCampaign.findMany({ where: admin(actor) ? {} : { OR: [{ hostUserId: actor.id }, { scopes: { some: { class: { teacherId: actor.id } } } }], format: { in: ["CLASSE", "INTERCLASSES"] } }, orderBy: { createdAt: "desc" }, take: 60, include: { _count: { select: { participants: { where: { studentId: { not: null } } }, laws: { where: { state: "RELECTURE" } } } } } });
  return rows.map((c) => ({ id: c.id, name: c.name, format: c.format, status: c.status, jour: Math.max(1, L.jourDe({ debut: c.startsAt.getTime() }, Math.min(now.getTime(), c.endsAt.getTime() - 1))), jours: Math.round((c.endsAt.getTime() - c.startsAt.getTime()) / L.JOUR), debut: c.startsAt, fin: c.endsAt, joueurs: c._count.participants, aRelire: c._count.laws }));
}
/** Le bilan : qui joue, où, avec quelles réussites ; les lois à relire, les alliances, et les notions qui coincent. Le vrai nom n'est donné que pour ses propres élèves. */
export async function bilan(actor: Actor, id: string, now = new Date()) {
  const { db } = await mener(actor, id); await sync(id, now); const c = await db.barrierCampaign.findUniqueOrThrow({ where: { id }, include: { colonies: { orderBy: { position: "asc" } }, scopes: { include: { class: { select: { name: true } }, academicLevel: { select: { name: true } }, school: { select: { name: true } } } } } });
  const people = await db.barrierParticipant.findMany({ where: { campaignId: id }, orderBy: [{ points: "desc" }, { createdAt: "asc" }], include: { student: { select: { user: { select: { profile: { select: { displayName: true } } } }, classes: { where: { status: "ACTIVE", ...(admin(actor) ? {} : { class: { teacherId: actor.id } }) }, select: { classId: true } } } }, class: { select: { name: true } }, school: { select: { name: true } } } });
  const nom = new Map(people.map((p) => [p.id, shortName(fighterOf(p.fighterSeed).name)])), mine = new Set(people.filter((p) => p.studentId && (admin(actor) || p.student!.classes.length)).map((p) => p.studentId!)), laws = await db.barrierLaw.findMany({ where: { campaignId: id }, orderBy: { createdAt: "desc" }, take: 60 }), alliances = await db.barrierAlliance.findMany({ where: { campaignId: id, dissolved: false }, orderBy: { createdAt: "asc" } });
  const attempts = mine.size ? await db.exerciseAttempt.findMany({ where: { context: "GAME", contextId: id, studentId: { in: [...mine] } }, select: { isCorrect: true, exercise: { select: { skill: { select: { id: true, name: true } }, chapter: { select: { subject: { select: { name: true } } } } } } } }) : [], skills = new Map<string, { name: string; subject: string; asked: number; right: number }>();
  for (const a of attempts) { const k = a.exercise.skill, x = skills.get(k.id) ?? { name: k.name, subject: a.exercise.chapter.subject.name, asked: 0, right: 0 }; x.asked++; if (a.isCorrect) x.right++; skills.set(k.id, x); }
  return {
    id, name: c.name, format: c.format, status: c.status, code: c.status === "OUVERTE" ? c.code : null, jour: Math.max(1, Math.min(c.day, 999)), jours: Math.round((c.endsAt.getTime() - c.startsAt.getTime()) / L.JOUR), debut: c.startsAt, fin: c.endsAt, colonies: c.colonies.map((z) => ({ code: z.code as sceaux.loi.Colonie, tenue: z.heldBy })), pour: c.scopes.map((s) => s.class?.name ?? s.academicLevel?.name ?? s.school?.name ?? ""), guerriers: people.filter((p) => !p.studentId).length,
    eleves: people.filter((p) => p.studentId).map((p) => { const s = { ...L.STATS, ...(p.stats as object) }, own = mine.has(p.studentId!); return { id: p.id, nom: own ? p.student!.user.profile?.displayName ?? "Élève" : null, combattant: nom.get(p.id)!, classe: p.class?.name ?? null, ecole: p.school?.name ?? null, colonie: p.colony, points: p.points, etat: p.state as sceaux.loi.Statut, jours: s.jours, reponses: s.reponses, justes: s.justes, vu: p.lastPlayedAt, gagnant: p.won }; }),
    lois: laws.map((l) => ({ id: l.id, code: l.code as sceaux.loi.Loi, v: l.params as sceaux.loi.Valeurs, par: nom.get(l.authorId) ?? "", etat: l.state as sceaux.loi.LoiC["statut"], cout: l.cost, le: l.createdAt })), alliances: alliances.map((a) => ({ id: a.id, graine: a.seed, membres: a.members.map((k) => nom.get(k) ?? "") })), notions: [...skills.values()].filter((x) => x.right < x.asked).sort((a, b) => a.right / a.asked - b.right / b.asked).slice(0, 12),
  };
}

// ───────── réglages ─────────

type Noeud = { minimum?: number; maximum?: number; properties?: Record<string, Noeud>; items?: Noeud };
/** Le plus petit et le plus grand de chaque nombre, par chemin : lus dans le schéma, jamais recopiés. */
const bornes = (x: Noeud, at = ""): Record<string, [number, number]> => (x.properties ? Object.assign({}, ...Object.entries(x.properties).map(([k, y]) => bornes(y, at ? `${at}.${k}` : k))) : x.minimum !== undefined && x.maximum !== undefined ? { [at]: [x.minimum, x.maximum] } : {}) as Record<string, [number, number]>;
const BORNES = bornes(z.toJSONSchema(L.Reglages, { io: "input" }) as Noeud);
export async function reglages(actor: Actor) {
  assertRole(actor, "ADMIN"); const db = system("réglages des campagnes : administrateur vérifié"), rows = await db.barrierSetting.findMany({ orderBy: { version: "desc" }, take: 20, include: { author: { select: { profile: { select: { displayName: true } } } } } }), last = rows[0] ?? null;
  return { bornes: BORNES, version: last?.version ?? 0, g: L.Reglages.parse(last?.rules ?? {}), versions: rows.map((r) => ({ version: r.version, note: r.note, par: r.author?.profile?.displayName ?? "P2", le: r.createdAt })), matieres: (await db.subject.findMany({ orderBy: { name: "asc" }, select: { code: true, name: true } })) };
}
/** Enregistre une nouvelle version. Les campagnes commencées gardent la leur. */
export async function enregistrer(actor: Actor, raw: unknown, note: string): Promise<number> {
  assertRole(actor, "ADMIN"); const r = L.Reglages.safeParse(raw); if (!r.success) throw new LearningError(422, `Rien n'a été enregistré : ${r.error.issues.slice(0, 3).map((i) => `${i.path.join(" › ")} (${i.message})`).join(", ")}.`);
  return system("réglages des campagnes : administrateur vérifié").$transaction(async (tx) => { await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('barrieres-reglages'))::text`; const version = ((await tx.barrierSetting.aggregate({ _max: { version: true } }))._max.version ?? 0) + 1; await tx.barrierSetting.create({ data: { version, rules: r.data as unknown as Prisma.InputJsonValue, note: note.trim().slice(0, 200) || null, createdBy: actor.id } }); await tx.auditLog.create({ data: { actorUserId: actor.id, action: "barrieres.settings", entityType: "barrier_setting", entityId: null, metadata: { version } } }); return version; });
}
export async function reprendreVersion(actor: Actor, version: number): Promise<number> { assertRole(actor, "ADMIN"); const row = await system("version des réglages : administrateur vérifié").barrierSetting.findUnique({ where: { version } }); if (!row) throw new LearningError(404, "Version introuvable."); return enregistrer(actor, row.rules, `Retour à la version ${version}`); }

/** Ce que l'administrateur peut choisir pour une grande campagne. */
export async function choixGrande(actor: Actor) {
  assertRole(actor, "ADMIN"); const db = system("choix d'une grande campagne : administrateur vérifié");
  const [levels, schools, subjects] = await Promise.all([db.academicLevel.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }), db.school.findMany({ orderBy: { name: "asc" }, take: 200, select: { id: true, name: true } }), db.subject.findMany({ where: { chapters: { some: {} } }, orderBy: { name: "asc" }, select: { code: true, name: true } })]); return { levels, schools, subjects };
}
