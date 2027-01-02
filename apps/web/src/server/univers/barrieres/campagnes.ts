import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { FIGHTER_SEED_MAX, Rng, arenaSeed, botSkill, drawFighters, fighterOf, rankOf, sceaux, shortName } from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { asUser, system } from "../../db";
import { AccountError, limitAttempts } from "../../accounts/codes";
import { LearningError } from "../../learning/service";
import { Basket, poolOf, topicsOf } from "../basket";
import { openMode, poolFor, studentOf } from "../service";
import { lockCampaign } from "./monde";

/** Ouvrir une campagne, y entrer, en sortir et y revenir. */
const L = sceaux.loi;
type Lang = "fr" | "en";
type Json = Prisma.InputJsonValue;
const T = (lang: Lang) => (fr: string, en: string) => (lang === "en" ? en : fr);
export const UNIVERS = "academie-des-sceaux", MODE = "la-loi-des-barrieres", DUREES_AMIS = [3, 7, 14] as const;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const introuvable = (lang: Lang) => new LearningError(404, T(lang)("Campagne introuvable.", "Campaign not found."));

/** Les réglages du moment : la dernière version enregistrée, sinon ceux du code. */
export async function reglagesCourants(tx: Tx): Promise<{ version: number; g: sceaux.loi.Reglages }> {
  const row = await tx.barrierSetting.findFirst({ orderBy: { version: "desc" } }); return { version: row?.version ?? 0, g: L.Reglages.parse(row?.rules ?? {}) };
}
/** Minuit à Douala : un jour de campagne commence quand la date change. */
const minuit = (t: Date) => new Date(Math.floor((t.getTime() + L.HEURE) / L.JOUR) * L.JOUR - L.HEURE);

export type Ouverture = { name: string; format: sceaux.loi.Format; hostUserId: string | null; g: sceaux.loi.Reglages; version: number; basket: Basket; jours: number; debut?: Date; code: boolean; scopes?: { classId?: string; academicLevelId?: string; schoolId?: string }[] };
/** Écrit une campagne, ses colonies et ses guerriers. Le droit a été vérifié par l'appelant. */
export async function ouvrir(tx: Tx, o: Ouverture, now: Date): Promise<string> {
  const g = L.Reglages.parse({ ...o.g, campagne: { ...o.g.campagne, jours: o.jours, entree: Math.min(o.g.campagne.entree, Math.max(1, Math.ceil(o.jours / 2))), finale: Math.min(o.g.campagne.finale, o.jours < 5 ? 0 : o.jours < 10 ? 1 : 3) } }), debut = minuit(o.debut && o.debut > now ? o.debut : now), seed = randomInt(1, FIGHTER_SEED_MAX);
  let code: string | null = null; for (let i = 0; o.code && !code && i < 20; i++) { const x = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(""); if (!(await tx.barrierCampaign.count({ where: { code: x } }))) code = x; }
  const c = await tx.barrierCampaign.create({ data: { name: o.name, format: o.format, status: debut > now ? "PREPAREE" : "OUVERTE", hostUserId: o.hostUserId, code, rules: g as unknown as Json, settingVersion: o.version, basket: o.basket as Json, seed, startsAt: debut, entryEndsAt: new Date(debut.getTime() + g.campagne.entree * L.JOUR), endsAt: new Date(debut.getTime() + o.jours * L.JOUR), createdAt: now, scopes: { create: o.scopes ?? [] }, colonies: { create: g.colonies.map((x, position) => ({ position, code: x.code, difficulty: x.difficulte, threshold: x.seuil, subjects: x.matieres })) } }, select: { id: true } });
  const r = new Rng(arenaSeed(seed, "guerriers")), faces = drawFighters(arenaSeed(seed, "visages"), g.campagne.guerriers, []), libres = g.colonies.map((x, i) => ({ x, i })).filter(({ x }) => x.seuil === 0).map(({ i }) => i), profils = r.shuffle(L.PROFILS), objectifs = r.shuffle(L.OBJECTIFS);
  if (faces.length) await tx.barrierParticipant.createMany({ data: faces.map((fighterSeed, i) => { const colony = libres[i % libres.length]!; return { campaignId: c.id, fighterSeed, skill: botSkill(r), profile: profils[i % profils.length]!, goal: objectifs[i % objectifs.length]!, colony, drive: g.elan.depart, driveAt: debut, counters: L.compteurs(colony) as Json, lastPlayedAt: debut, createdAt: new Date(now.getTime() + i) }; }) });
  return c.id;
}

/** Une campagne entre amis : l'élève choisit la durée, les matières et la difficulté. Son nom vient du sien, jamais d'un texte écrit. */
export const EntreAmis = z.object({ jours: z.union([z.literal(3), z.literal(7), z.literal(14)]).default(7), basket: Basket });
export async function creerEntreAmis(userId: string, raw: unknown, now = new Date(), lang: Lang = "fr"): Promise<string> {
  const o = EntreAmis.parse(raw), st = await studentOf(userId), t = T(lang);
  const topics = await asUser(userId, async (tx) => { await openMode(tx, UNIVERS, MODE); return topicsOf(await poolFor(tx, userId, st), o.basket, { whole: false, withShapes: false }); }); if (!topics.length) throw new LearningError(404, t("Aucune question n'est prête avec ce choix. Prends une autre matière.", "No question is ready for that choice. Pick another subject."));
  const id = await system("campagne entre amis ouverte par l'élève connecté").$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`campagne-hote:${userId}`}))::text`;
    if (await tx.barrierCampaign.count({ where: { hostUserId: userId, format: "AMIS", status: { in: ["OUVERTE", "PREPAREE"] }, endsAt: { gt: now } } })) throw new LearningError(409, t("Tu mènes déjà une campagne entre amis. Finis-la d'abord.", "You already run a campaign with friends. Finish it first."));
    const { g, version } = await reglagesCourants(tx), petit = L.Reglages.parse({ ...g, colonies: g.colonies.slice(0, Math.max(2, Math.min(4, g.colonies.length))) }), who = shortName(fighterOf(st.fighterSeed, lang).name);
    return ouvrir(tx, { name: t(`Campagne de ${who}`, `${who}'s campaign`), format: "AMIS", hostUserId: userId, g: petit, version, basket: o.basket, jours: o.jours, code: true }, now);
  }, { timeout: 20_000 });
  await entrer(userId, id, now, lang, true); return id;
}

/** Une campagne préparée s'ouvre à son heure : la première personne qui regarde la réveille. */
export const reveiller = (now: Date) => system("ouverture à l'heure des campagnes préparées").barrierCampaign.updateMany({ where: { status: "PREPAREE", startsAt: { lte: now } }, data: { status: "OUVERTE", version: { increment: 1 } } });

/** Cette campagne est-elle ouverte à cet élève ? Rend la classe et l'établissement qui l'y rattachent. */
async function droit(tx: Tx, userId: string, c: { id: string; format: string; scopes: { classId: string | null; academicLevelId: string | null; schoolId: string | null }[] }, levelId: string): Promise<{ ok: boolean; classId: string | null; schoolId: string | null }> {
  const classes = await tx.classMembership.findMany({ where: { studentId: userId, status: "ACTIVE", class: { archivedAt: null } }, select: { classId: true, class: { select: { schoolId: true } } } }), member = await tx.schoolMembership.findFirst({ where: { userId, status: "ACTIVE", role: "STUDENT" }, select: { schoolId: true } });
  const schools = [...(member ? [member.schoolId] : []), ...classes.flatMap((x) => (x.class.schoolId ? [x.class.schoolId] : []))], here = classes.find((x) => c.scopes.some((s) => s.classId === x.classId)), levels = c.scopes.flatMap((s) => (s.academicLevelId ? [s.academicLevelId] : [])), okLevel = !levels.length || levels.includes(levelId), wanted = c.scopes.flatMap((s) => (s.schoolId ? [s.schoolId] : [])), school = schools.find((x) => wanted.includes(x)) ?? null;
  const ok = c.format === "OUVERTE" ? okLevel : c.format === "ETABLISSEMENTS" ? okLevel && (wanted.length ? school !== null : schools.length > 0) : c.format === "AMIS" ? false : !!here;
  return { ok, classId: here?.classId ?? classes[0]?.classId ?? null, schoolId: here?.class.schoolId ?? school ?? schools[0] ?? null };
}

/** Entrer, ou revenir après être parti : on retrouve alors ses points et sa place. `invite` : le code a déjà été vérifié. */
export async function entrer(userId: string, id: string, now = new Date(), lang: Lang = "fr", invite = false): Promise<void> {
  const st = await studentOf(userId), t = T(lang), db = system("entrée dans une campagne, pour l'élève connecté"); await reveiller(now);
  await db.$transaction(async (tx) => {
    await lockCampaign(tx, id); const c = await tx.barrierCampaign.findUnique({ where: { id }, include: { scopes: true } }); if (!c) throw introuvable(lang);
    const d = await droit(tx, userId, c, st.academicLevelId), old = await tx.barrierParticipant.findUnique({ where: { campaignId_studentId: { campaignId: id, studentId: userId } } });
    if (!old && !invite && !d.ok) throw introuvable(lang);
    if (c.status !== "OUVERTE" || c.endsAt <= now) throw new LearningError(409, c.status === "PREPAREE" ? t("Cette campagne n'a pas encore commencé.", "This campaign hasn't started yet.") : t("Cette campagne est terminée.", "This campaign is over."));
    const g = L.Reglages.parse(c.rules), autres = await tx.barrierParticipant.count({ where: { studentId: userId, state: "ACTIF", campaignId: { not: id }, campaign: { status: "OUVERTE", endsAt: { gt: now } } } });
    if (autres >= g.campagne.parEleve) throw new LearningError(409, t(`Tu suis déjà ${autres} campagnes. Quittes-en une d'abord.`, `You already follow ${autres} campaigns. Leave one first.`));
    if (old) { if (old.state === "EXCLU") throw new LearningError(403, t("Un adulte t'a retiré de cette campagne. Parle-lui.", "An adult removed you from this campaign. Talk to them.")); if (old.state === "PARTI") { await tx.barrierParticipant.update({ where: { id: old.id }, data: { state: "ACTIF", lastPlayedAt: now } }); await tx.barrierCampaign.update({ where: { id }, data: { version: { increment: 1 } } }); } return; }
    const tard = now > c.entryEndsAt; if (tard && !g.campagne.tardive) throw new LearningError(409, t("Les entrées sont fermées.", "Entries are closed.")); if ((await tx.barrierParticipant.count({ where: { campaignId: id, studentId: { not: null } } })) >= g.campagne.joueurs) throw new LearningError(409, t("Cette campagne est complète.", "This campaign is full."));
    const pool = topicsOf(await poolOf(tx, st), Basket.parse(c.basket), { whole: false, withShapes: false }); if (!pool.length) throw new LearningError(409, t("Aucune question n'est prête pour ta classe dans cette campagne.", "No question is ready for your class in this campaign."));
    // un profil parmi les moins portés, un objectif au hasard : la même règle pour tous
    const seen = await tx.barrierParticipant.groupBy({ by: ["profile"], where: { campaignId: id }, _count: true }), times = (p: string) => seen.find((x) => x.profile === p)?._count ?? 0, least = Math.min(...L.PROFILS.map(times)), r = new Rng(arenaSeed(c.seed, "profil", userId));
    const progress = await tx.universeProgress.findFirst({ where: { studentId: userId, universe: { code: UNIVERS } }, select: { points: true } }), matieres = new Set(pool.map((x) => x.subject)).size, goal = r.pick(L.OBJECTIFS.filter((o) => o !== "polymathe" || matieres >= 5));
    // le retardataire part avec un élan plein : il rattrape en jouant, pas en recevant des points
    await tx.barrierParticipant.create({ data: { campaignId: id, studentId: userId, fighterSeed: st.fighterSeed, profile: r.pick(L.PROFILS.filter((p) => times(p) === least)), goal, drive: tard ? g.elan.max : g.elan.depart, driveAt: now, counters: { ...L.compteurs(0), colonies: [] } as Json, schoolId: d.schoolId, classId: d.classId, rank: rankOf(progress?.points ?? 0).rank, lastPlayedAt: now, createdAt: now } });
    await tx.barrierCampaign.update({ where: { id }, data: { version: { increment: 1 } } });
  }, { timeout: 20_000 });
}
/** Entrer avec un code : entre amis, ou la classe d'un collègue. */
export async function entrerParCode(userId: string, raw: string, now = new Date(), lang: Lang = "fr"): Promise<string> {
  const db = system("campagne cherchée par son code, pour l'élève connecté"), t = T(lang); try { await limitAttempts(db, `partie:${userId}`, now); } catch (e) { if (e instanceof AccountError) throw new LearningError(429, t("Trop d'essais. Réessaie dans un quart d'heure.", "Too many tries. Try again in fifteen minutes.")); throw e; }
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, ""), c = /^[A-Z2-9]{6}$/.test(code) ? await db.barrierCampaign.findUnique({ where: { code }, select: { id: true, status: true } }) : null;
  if (!c || c.status !== "OUVERTE") throw new LearningError(404, t("Aucune campagne n'attend avec ce code.", "No campaign is waiting with that code.")); await entrer(userId, c.id, now, lang, true); return c.id;
}

export type Affiche = { id: string; name: string; format: sceaux.loi.Format; status: "PREPAREE" | "OUVERTE" | "FINIE"; inscrit: boolean; jour: number; jours: number; joueurs: number; colonies: string[]; debut: string; points: number | null; attend: number };
/** Les campagnes d'un élève : les siennes d'abord, puis celles qui lui sont ouvertes. */
export async function campagnesDe(userId: string, now = new Date()): Promise<Affiche[]> {
  const st = await studentOf(userId), db = system("campagnes ouvertes à l'élève connecté"); await reveiller(now);
  const rows = await db.barrierCampaign.findMany({ where: { OR: [{ participants: { some: { studentId: userId, state: { not: "EXCLU" } } }, status: { in: ["OUVERTE", "FINIE"] }, endsAt: { gt: new Date(now.getTime() - 14 * L.JOUR) } }, { status: { in: ["OUVERTE", "PREPAREE"] }, endsAt: { gt: now }, format: { not: "AMIS" } }] }, orderBy: { startsAt: "desc" }, take: 60, include: { scopes: true, colonies: { orderBy: { position: "asc" }, select: { code: true } }, participants: { where: { studentId: userId } }, _count: { select: { participants: { where: { studentId: { not: null }, state: "ACTIF" } } } } } });
  const out: Affiche[] = [];
  for (const c of rows) { const me = c.participants[0] ?? null; if (me?.state === "EXCLU") continue; if (!me && !(await droit(db as unknown as Tx, userId, c, st.academicLevelId)).ok) continue; const jours = Math.round((c.endsAt.getTime() - c.startsAt.getTime()) / L.JOUR), attend = me ? await db.barrierClash.count({ where: { campaignId: c.id, targetId: me.id, state: "OUVERT", kind: { not: "embuscade" }, expiresAt: { gt: now } } }) + (await db.barrierProposal.count({ where: { toId: me.id, state: "ATTENTE", expiresAt: { gt: now } } })) : 0; out.push({ id: c.id, name: c.name, format: c.format, status: c.status as Affiche["status"], inscrit: !!me && me.state === "ACTIF", jour: Math.max(1, Math.min(jours, L.jourDe({ debut: c.startsAt.getTime() }, now.getTime()))), jours, joueurs: c._count.participants, colonies: c.colonies.map((x) => x.code), debut: c.startsAt.toISOString(), points: me?.points ?? null, attend }); }
  return out.sort((a, b) => Number(b.inscrit) - Number(a.inscrit)).slice(0, 12);
}
