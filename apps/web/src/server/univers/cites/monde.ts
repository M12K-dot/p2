import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { RuleError, cites, fighterOf, shortName, type Look } from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { system } from "../../db";
import { LearningError } from "../../learning/service";
import { REFUS_CITES } from "../refus-cites";
import { studentOf } from "../service";

/**
 * Le monde des Cités Libres, côté serveur : qui habite où, ce que chacun a le droit d'y faire,
 * et les semaines qui passent. Les règles sont dans le moteur pur ; ici, les droits et la base.
 *
 * Deux portées : le monde du niveau de l'élève, et celui d'une classe où il est inscrit.
 * Aucune tâche planifiée : la première visite de la semaine ferme la précédente, sous verrou.
 * Un élève n'agit que dans son monde et pour sa propre cité : aucune action ne reçoit d'identifiant
 * de monde, de guilde d'un autre ou d'élève.
 */
type Lang = "fr" | "en";
type Json = Prisma.InputJsonValue;
export type Portee = "niveau" | "classe";
const T = (lang: Lang) => (fr: string, en: string) => (lang === "en" ? en : fr);
const JOUR = 86_400_000;
/** Les semaines commencent le lundi, comme celles du tournoi. */
export const semaineDe = (now: Date) => Math.floor((now.getTime() / JOUR + 3) / 7);
export const finDeSemaine = (w: number) => new Date(((w + 1) * 7 - 3) * JOUR);

// ───────── réglages ─────────

export const CLE_REGLAGES = "cites-libres.monde";
export const Reglages = z.object({ regles: cites.MondeRules.default(cites.MondeRules.parse({})), /** Vacances : les mondes dorment, aucune date n'avance. */ pause: z.boolean().default(false) });
export type Reglages = z.infer<typeof Reglages>;
export async function reglages(db: Tx | ReturnType<typeof system>): Promise<Reglages> { const r = Reglages.safeParse((await db.appSetting.findUnique({ where: { key: CLE_REGLAGES } }))?.value ?? {}); return r.success ? r.data : Reglages.parse({}); }

// ───────── trouver son monde, et l'amener à l'heure ─────────

type Ligne = { id: string; week: number; state: Prisma.JsonValue; classId: string | null; number: number };
type Monde = cites.Monde;
const CHAMPS = { id: true, week: true, state: true, classId: true, number: true } as const;
const lireMonde = (w: { state: Prisma.JsonValue }) => w.state as unknown as Monde;
const verrou = (tx: Tx, k: string) => tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${k}))::text`;
const garder = (tx: Tx, id: string, m: Monde) => tx.freeWorld.update({ where: { id }, data: { state: m as unknown as Json, week: m.semaine } });
/** Semaines rejouées d'un coup au plus. Au-delà, personne n'est venu : le monde a dormi, et rien ne s'est perdu. */
const RATTRAPAGE = 6;

/** La classe active de l'élève ; s'il en a plusieurs, la plus récente. */
const classeDe = (tx: Tx, userId: string) => tx.classMembership.findFirst({ where: { studentId: userId, status: "ACTIVE", class: { archivedAt: null } }, orderBy: [{ joinedAt: "desc" }], select: { classId: true, class: { select: { name: true } } } });

async function creer(tx: Tx, o: { academicLevelId: string } | { classId: string }, number: number, now: Date, r: cites.MondeRules): Promise<Ligne> {
  const seed = randomInt(1, 2_000_000_000), week = semaineDe(now); return tx.freeWorld.create({ data: { ...o, number, seed, week, state: cites.naitre(seed, week, r) as unknown as Json }, select: CHAMPS });
}
/** Le monde de l'élève dans cette portée : le sien, ou celui où il reste de la place. null : pas de classe. */
async function trouver(tx: Tx, userId: string, levelId: string, portee: Portee, now: Date, r: cites.MondeRules): Promise<Ligne | null> {
  if (portee === "classe") { const c = await classeDe(tx, userId); return c ? mondeDeClasse(tx, c.classId, now, r) : null; }
  const mine = await tx.freeMember.findFirst({ where: { studentId: userId, world: { academicLevelId: levelId } }, select: { world: { select: CHAMPS } } }); if (mine) return mine.world;
  await verrou(tx, `monde-niveau:${levelId}`);
  const all = await tx.freeWorld.findMany({ where: { academicLevelId: levelId }, orderBy: { number: "asc" }, select: { ...CHAMPS, _count: { select: { members: true } } } }), room = all.find((w) => w._count.members < r.members * (cites.CITES - 1));
  return room ?? creer(tx, { academicLevelId: levelId }, all.length + 1, now, r);
}
export async function mondeDeClasse(tx: Tx, classId: string, now: Date, r: cites.MondeRules): Promise<Ligne> {
  const w = await tx.freeWorld.findUnique({ where: { classId }, select: CHAMPS }); if (w) return w;
  await verrou(tx, `monde-classe:${classId}`); return (await tx.freeWorld.findUnique({ where: { classId }, select: CHAMPS })) ?? creer(tx, { classId }, 1, now, r);
}
/** Prend le verrou du monde, ferme les semaines passées, et rend l'état à jour. */
export async function ouvrir(tx: Tx, id: string, now: Date, g: Reglages): Promise<Monde> {
  await verrou(tx, `monde:${id}`); const w = await tx.freeWorld.findUniqueOrThrow({ where: { id }, select: CHAMPS }), m = lireMonde(w), today = semaineDe(now); if (m.semaine >= today) return m;
  if (g.pause) { cites.decaler(m, today - m.semaine); await garder(tx, id, m); return m; }
  for (let k = 0; k < RATTRAPAGE && m.semaine < today; k++) {
    const [votes, faits] = [await tx.freeBallot.findMany({ where: { worldId: id, week: m.semaine }, select: { studentId: true, city: true, topic: true, choice: true } }), await tx.freeDeed.findMany({ where: { worldId: id, week: m.semaine }, select: { studentId: true, city: true } })];
    const urnes = new Map<string, { g: number; sujet: cites.SujetVote; choix: number; n: number }>(); for (const v of votes) { const key = `${v.city}/${v.topic}/${v.choice}`, u = urnes.get(key); if (u) u.n++; else urnes.set(key, { g: v.city, sujet: v.topic as cites.SujetVote, choix: v.choice, n: 1 }); }
    const venus = Array.from({ length: cites.CITES }, () => new Set<string>()); for (const x of [...votes, ...faits]) venus[x.city]!.add(x.studentId);
    cites.tourner(m, [...urnes.values()], venus.map((s) => s.size), g.regles);
  }
  cites.decaler(m, today - m.semaine); await releve(tx, id, m, g.regles); await garder(tx, id, m); return m;
}
/** Une guilde dont le responsable ne vient plus passe à celui de ses membres qui est venu le plus récemment. */
async function releve(tx: Tx, id: string, m: Monde, r: cites.MondeRules): Promise<void> {
  const all = await tx.freeMember.findMany({ where: { worldId: id }, orderBy: [{ activeWeek: "desc" }, { createdAt: "asc" }], select: { id: true, city: true, founder: true, activeWeek: true } });
  for (let g = 0; g < cites.CITES; g++) { const here = all.filter((x) => x.city === g), chief = here.find((x) => x.founder), next = here[0]; if (!m.guildes[g]!.fondee) { if (chief) await tx.freeMember.update({ where: { id: chief.id }, data: { founder: false } }); continue; } if (!next || next === chief || (chief && m.semaine - chief.activeWeek <= r.season) || (chief && next.activeWeek <= chief.activeWeek)) continue; if (chief) await tx.freeMember.update({ where: { id: chief.id }, data: { founder: false } }); await tx.freeMember.update({ where: { id: next.id }, data: { founder: true } }); }
}
/** L'univers est-il ouvert ? Fermé, aucune de ses pages ne répond. */
export async function exigerOuvert(tx: Tx | ReturnType<typeof system>): Promise<void> { if (!(await tx.universe.count({ where: { code: "cites-libres", status: "PUBLISHED" } }))) throw new LearningError(404, "Univers introuvable."); }

// ───────── ce que l'élève fait dans le monde ─────────

const refus = (e: unknown, lang: Lang): never => { if (e instanceof RuleError) throw new LearningError(409, REFUS_CITES[e.code]?.[lang === "en" ? 1 : 0] ?? T(lang)("Ce n'est pas possible maintenant.", "That isn't possible right now.")); throw e; };
type Ctx = { tx: Tx; m: Monde; g: Reglages; monde: string; moi: Prisma.FreeMemberGetPayload<object> | null; lang: Lang };
/** Le cadre de chaque action : l'élève connecté, son monde à lui, à l'heure, sous verrou. */
async function agir(userId: string, portee: Portee, now: Date, lang: Lang, f: (c: Ctx) => Promise<void>): Promise<void> {
  const st = await studentOf(userId);
  await system("action d'un élève dans son propre monde, vérifiée ici").$transaction(async (tx) => {
    await exigerOuvert(tx); const g = await reglages(tx), w = await trouver(tx, userId, st.academicLevelId, portee, now, g.regles); if (!w) throw new LearningError(404, T(lang)("Tu n'as pas encore de classe.", "You aren't in a class yet."));
    const m = await ouvrir(tx, w.id, now, g), moi = await tx.freeMember.findUnique({ where: { worldId_studentId: { worldId: w.id, studentId: userId } } });
    try { await f({ tx, m, g, monde: w.id, moi, lang }); } catch (e) { refus(e, lang); } await garder(tx, w.id, m);
  }, { timeout: 20_000, maxWait: 10_000 });
}
const membre = (c: Ctx) => { if (!c.moi) throw new RuleError("sans-guilde"); return c.moi; };
const cite = z.number().int().min(0).max(cites.CITES - 1);
/** Quitte sa cité d'avant : ses bulletins de la semaine pour elle tombent, et un autre la tient s'il en était responsable. */
async function quitter(c: Ctx): Promise<void> {
  const moi = c.moi!; if (moi.movedWeek >= c.m.semaine) throw new RuleError("deja-demenage");
  await c.tx.freeBallot.deleteMany({ where: { worldId: c.monde, studentId: moi.studentId, week: c.m.semaine, topic: { in: ["loi", "figure", "traite", "defi"] } } });
  if (moi.founder) { const next = await c.tx.freeMember.findFirst({ where: { worldId: c.monde, city: moi.city, id: { not: moi.id } }, orderBy: [{ activeWeek: "desc" }, { createdAt: "asc" }], select: { id: true } }); if (next) await c.tx.freeMember.update({ where: { id: next.id }, data: { founder: true } }); }
}
async function installer(c: Ctx, userId: string, city: number, founder: boolean): Promise<void> {
  const n = await c.tx.freeMember.count({ where: { worldId: c.monde, city, studentId: { not: userId } } }); if (n >= c.g.regles.members) throw new RuleError("guilde-pleine");
  if (c.moi) { await quitter(c); await c.tx.freeMember.update({ where: { id: c.moi.id }, data: { city, founder, movedWeek: c.m.semaine, activeWeek: c.m.semaine } }); }
  else await c.tx.freeMember.create({ data: { worldId: c.monde, studentId: userId, city, founder, job: 0, movedWeek: c.m.semaine, activeWeek: c.m.semaine } });
}
export const rejoindre = (userId: string, portee: Portee, raw: unknown, now = new Date(), lang: Lang = "fr") => { const g = cite.parse(raw); return agir(userId, portee, now, lang, async (c) => { if (c.moi?.city === g) return; await installer(c, userId, g, false); }); };
/** Fonde une guilde dans une cité tenue par des guerriers. Nom, blason et devise viennent des listes du jeu. */
export const fonder = (userId: string, portee: Portee, ou: unknown, raw: unknown, now = new Date(), lang: Lang = "fr") => {
  const g = cite.parse(ou), f = cites.Fondation.parse(raw); return agir(userId, portee, now, lang, async (c) => { cites.fonder(c.m, g, f, true); if (c.moi?.city === g) await c.tx.freeMember.update({ where: { id: c.moi.id }, data: { founder: true, activeWeek: c.m.semaine } }); else await installer(c, userId, g, true); });
};
/** Seul le responsable de la guilde change son enseigne, une fois par semaine. */
export const changerEnseigne = (userId: string, portee: Portee, raw: unknown, now = new Date(), lang: Lang = "fr") => {
  const f = cites.Fondation.parse(raw); return agir(userId, portee, now, lang, async (c) => { const moi = membre(c); if (!moi.founder) throw new LearningError(403, T(lang)("Seul le responsable de la guilde change son enseigne.", "Only the guild's leader can change its banner.")); if (c.m.journal.some((x) => x.s === c.m.semaine && x.g === moi.city && (x.k === "enseigne" || x.k === "fondation"))) throw new RuleError("enseigne-fraiche"); cites.fonder(c.m, moi.city, f, false); });
};
export const choisirMetier = (userId: string, portee: Portee, raw: unknown, now = new Date(), lang: Lang = "fr") => { const job = z.number().int().min(0).max(cites.METIERS - 1).parse(raw); return agir(userId, portee, now, lang, async (c) => { await c.tx.freeMember.update({ where: { id: membre(c).id }, data: { job } }); }); };
/** Un bulletin par décision et par semaine ; on peut changer d'avis jusqu'à la clôture. */
export const voter = (userId: string, portee: Portee, sujet: unknown, raw: unknown, now = new Date(), lang: Lang = "fr") => {
  const topic = z.enum(cites.SUJETS).parse(sujet), choice = z.number().int().min(0).max(99).parse(raw);
  return agir(userId, portee, now, lang, async (c) => { const moi = membre(c); if (!cites.options(c.m, moi.city, topic, c.g.regles).includes(choice)) throw new RuleError("choix-ferme"); const where = { worldId_studentId_week_topic: { worldId: c.monde, studentId: userId, week: c.m.semaine, topic } }; await c.tx.freeBallot.upsert({ where, create: { ...where.worldId_studentId_week_topic, city: moi.city, choice }, update: { city: moi.city, choice } }); await c.tx.freeMember.update({ where: { id: moi.id }, data: { activeWeek: c.m.semaine } }); });
};
export const troquer = (userId: string, portee: Portee, donne: unknown, prend: unknown, now = new Date(), lang: Lang = "fr") => {
  const a = z.number().int().parse(donne), b = z.number().int().parse(prend); return agir(userId, portee, now, lang, async (c) => { const moi = membre(c); await c.tx.freeMember.update({ where: { id: moi.id }, data: { goods: cites.troquer(c.m, moi.goods, a, b), activeWeek: c.m.semaine } }); });
};
export const verser = (userId: string, portee: Portee, bien: unknown, n: unknown, bat: unknown, now = new Date(), lang: Lang = "fr") => {
  const [x, k, b] = z.tuple([z.number().int(), z.number().int(), z.number().int()]).parse([bien, n, bat]); return agir(userId, portee, now, lang, async (c) => { const moi = membre(c); await c.tx.freeMember.update({ where: { id: moi.id }, data: { goods: cites.verser(c.m, moi.city, moi.goods, x, k, b), activeWeek: c.m.semaine } }); });
};

// ───────── les parties et le monde ─────────

type Partie = { id: string; access: string; classId: string | null; academicLevelId: string | null; mode: { code: string; universe: { code: string } }; seats: { studentId: string | null }[] };
const chezNous = (m: Partie) => m.mode.universe.code === "cites-libres";
const scope = (m: Partie): Prisma.FreeWorldWhereInput | null => (m.access === "CLASS" && m.classId ? { classId: m.classId } : m.academicLevelId ? { academicLevelId: m.academicLevelId } : null);
/** Au départ : chaque élève joue sous l'enseigne de sa guilde, sur la vraie carte. Pour une partie de classe, ceux qui n'ont pas de guilde en reçoivent une. */
export async function regardPour(tx: Tx, m: Partie, sieges: number, now: Date): Promise<cites.Regard | undefined> {
  const where = chezNous(m) ? scope(m) : null; if (!where) return undefined; const g = await reglages(tx), ids = m.seats.flatMap((s) => (s.studentId ? [s.studentId] : []));
  let world: string | undefined; const lus = { studentId: true, worldId: true, city: true, job: true } as const;
  if (m.access === "CLASS" && m.classId) { const w = await mondeDeClasse(tx, m.classId, now, g.regles); world = w.id; }
  let all = await tx.freeMember.findMany({ where: { studentId: { in: ids }, world: where }, orderBy: { createdAt: "asc" }, select: lus });
  if (!world) { const by = new Map<string, number>(); for (const x of all) by.set(x.worldId, (by.get(x.worldId) ?? 0) + 1); world = [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (await tx.freeWorld.findFirst({ where, orderBy: { number: "asc" }, select: { id: true } }))?.id; }
  if (!world) return undefined; const monde = await ouvrir(tx, world, now, g);
  if (m.access === "CLASS" && m.classId) {
    const inscrits = new Set((await tx.classMembership.findMany({ where: { classId: m.classId, status: "ACTIVE", studentId: { in: ids } }, select: { studentId: true } })).map((x) => x.studentId)), sans = ids.filter((x) => inscrits.has(x) && !all.some((a) => a.studentId === x));
    if (sans.length) { const size = Array.from({ length: cites.CITES }, () => 0); for (const x of await tx.freeMember.groupBy({ by: ["city"], where: { worldId: world }, _count: true })) size[x.city] = x._count; for (const [i, studentId] of sans.entries()) { const city = size.indexOf(Math.min(...size)); size[city]!++; await tx.freeMember.create({ data: { worldId: world, studentId, city, job: i % cites.METIERS, movedWeek: monde.semaine - 1, activeWeek: monde.semaine } }); } all = await tx.freeMember.findMany({ where: { studentId: { in: ids }, worldId: world }, select: lus }); }
  }
  return cites.regardDe(monde, Array.from({ length: sieges }, (_, i) => { const x = all.find((a) => a.worldId === world && a.studentId === m.seats[i]?.studentId); return x ? { cite: x.city, metier: x.job } : null; }), g.regles);
}
/** À la fin : ce que chaque élève a réussi entre dans son monde, une seule fois par partie, et dans la limite du jour. */
export async function laisserAuMonde(tx: Tx, m: Partie, etat: unknown, now: Date): Promise<void> {
  const where = chezNous(m) ? scope(m) : null; if (!where) return; const g = await reglages(tx), ids = m.seats.flatMap((s) => (s.studentId ? [s.studentId] : []));
  const all = await tx.freeMember.findMany({ where: { studentId: { in: ids }, world: where } }), jour = new Date(Math.floor(now.getTime() / JOUR) * JOUR);
  for (const world of [...new Set(all.map((x) => x.worldId))].sort()) {
    const monde = await ouvrir(tx, world, now, g);
    for (const x of all.filter((a) => a.worldId === world)) {
      const apports = cites.apportsDe(m.mode.code, etat, m.seats.findIndex((s) => s.studentId === x.studentId)); if (!apports.length) continue;
      const plein = (await tx.freeDeed.count({ where: { worldId: world, studentId: x.studentId, createdAt: { gte: jour }, NOT: { gifts: { equals: [] } } } })) >= g.regles.perDay;
      const fait = await tx.freeDeed.createMany({ data: [{ worldId: world, studentId: x.studentId, matchId: m.id, city: x.city, week: monde.semaine, mode: m.mode.code, gifts: (plein ? [] : apports) as unknown as Json, createdAt: now }], skipDuplicates: true }); if (!fait.count || plein) continue;
      cites.deposerPartie(monde, x.city, apports, g.regles); const goods = [...x.goods], crafts = [...x.crafts]; for (const a of apports) { if (a.k === "biens") goods[a.i] = Math.min(99, goods[a.i]! + a.n); if (a.k === "metier") crafts[a.i]! += a.n; } if (!apports.some((a) => a.k === "metier")) crafts[x.job]!++;
      // une bonne partie rapporte aussi un peu de ce que sa cité produit
      if (!apports.some((a) => a.k === "biens")) { const b = monde.guildes[x.city]!.spec % cites.BIENS; goods[b] = Math.min(99, goods[b]! + 1); }
      await tx.freeMember.update({ where: { id: x.id }, data: { goods, crafts, activeWeek: monde.semaine } });
    }
    await garder(tx, world, monde);
  }
}

/** Ce que cette partie a vraiment laissé au monde, pour cet élève : sa trace, rien de plus que ce qu'il a fait. */
export type Trace = { k: "fait" | "plein" | "rien" | "sans"; portee: Portee; max: number };
export async function traceDe(userId: string, matchId: string): Promise<Trace | null> {
  if (!z.uuid().safeParse(matchId).success) return null; const st = await studentOf(userId);
  return system("trace laissée au monde par l'élève connecté, dans une partie où il était assis").$transaction(async (tx) => {
    const m = await tx.match.findFirst({ where: { id: matchId, status: "FINISHED", seats: { some: { studentId: userId } }, mode: { universe: { code: "cites-libres" } } }, select: { access: true, classId: true, academicLevelId: true } }); if (!m) return null;
    const portee: Portee = m.access === "CLASS" && m.classId ? "classe" : "niveau", max = (await reglages(tx)).regles.perDay, d = await tx.freeDeed.findFirst({ where: { matchId, studentId: userId }, select: { gifts: true } }); if (d) return { k: (d.gifts as unknown[]).length ? "fait" : "plein", portee, max };
    const where: Prisma.FreeWorldWhereInput = portee === "classe" ? { classId: m.classId } : { academicLevelId: m.academicLevelId }, chezLui = portee === "classe" || m.academicLevelId === st.academicLevelId;
    return { k: chezLui && !(await tx.freeMember.count({ where: { studentId: userId, world: where } })) ? "sans" : "rien", portee, max };
  });
}

// ───────── ce que l'élève voit ─────────

export type VueMonde = {
  portee: Portee; nom: string; numero: number; /** Depuis la naissance du monde : 1, 2, 3… */ semaine: number; fin: string; pause: boolean; saison: number; rang: number; duree: number;
  iles: { a: number; trace: number[]; brume: number; dort: boolean; capitale: number | null; poids: number[] }[];
  guildes: { ens: cites.Enseigne; spec: number; devise: number; appel: number | null; fondee: boolean; membres: number; jauges: number[]; pierres: number[]; figure: number | null; loi: number | null; eclat: number; prestige: number; rang: number }[];
  places: number; pactes: cites.Pacte[]; batailles: cites.Bataille[]; marche: number[]; taux: number[][]; menace: { vie: number; max: number; chemin: number[]; fin: number } | null; mission: { genre: number; fait: number; but: number }; conseil: { choix: number[]; voix: number[] }; evenement: number; gene: number | null; signatures: number; petition: number;
  calendrier: { k: string; dans: number; date: string; g?: number; o?: number; i?: number; n?: number }[]; journal: cites.Fait[];
  moi: { cite: number; chef: boolean; metier: number; savoirs: number[]; biens: number[]; demenage: boolean; faits: number; max: number; bulletins: Partial<Record<cites.SujetVote, number>>; options: Record<cites.SujetVote, number[]>; touche: number[] } | null;
};
function vueDe(m: Monde, r: cites.MondeRules, o: { portee: Portee; nom: string; numero: number; pause: boolean; tailles: number[] }): Omit<VueMonde, "moi"> {
  const dort = cites.endormies(m, r), e = m.guildes.map((_, g) => cites.eclat(m, g)), rel = (x: number) => x - m.debut + 1;
  return {
    portee: o.portee, nom: o.nom, numero: o.numero, semaine: rel(m.semaine), fin: finDeSemaine(m.semaine).toISOString(), pause: o.pause, saison: cites.saisonDe(m, r), rang: (m.semaine - m.debut) % r.season, duree: r.season,
    iles: m.iles.map((x, i) => ({ a: x.a, trace: x.trace, brume: x.brume, dort: dort.includes(i), capitale: (cites.CAPITALES as readonly number[]).includes(i) ? (cites.CAPITALES as readonly number[]).indexOf(i) : null, poids: x.poids })),
    guildes: m.guildes.map((q, g) => ({ ens: q.ens, spec: q.spec, devise: q.devise, appel: q.appel, fondee: q.fondee, membres: o.tailles[g]!, jauges: q.jauges, pierres: q.bat, figure: q.figure, loi: q.loi, eclat: e[g]!, prestige: q.prestige, rang: 1 + e.filter((x) => x > e[g]!).length })),
    places: r.members, pactes: m.pactes.map((p) => ({ ...p, fin: rel(p.fin) })), batailles: m.batailles.map((b) => ({ ...b, semaine: rel(b.semaine) })), marche: m.marche, taux: m.marche.map((_, a) => m.marche.map((_, b) => (a === b ? 0 : cites.taux(m, a, b)))), menace: m.menace && { ...m.menace, fin: rel(m.menace.fin) }, mission: m.mission, conseil: m.conseil, evenement: m.evenement, gene: m.gene, signatures: m.signatures, petition: m.petition,
    calendrier: cites.calendrier(m, r).map(({ semaine, ...x }) => ({ ...x, dans: semaine - m.semaine, date: finDeSemaine(semaine - 1).toISOString() })), journal: m.journal.map((f) => ({ ...f, s: rel(f.s), ...(f.k === "defi" && f.n !== undefined ? { n: rel(f.n) } : {}) })).reverse(),
  };
}
const tailles = async (tx: Tx, id: string) => { const n = Array.from({ length: cites.CITES }, () => 0); for (const x of await tx.freeMember.groupBy({ by: ["city"], where: { worldId: id }, _count: true })) n[x.city] = x._count; return n; };
/** Le monde tel que cet élève le voit. null : il n'a pas de classe. La graine ne part jamais. */
export async function vueMonde(userId: string, portee: Portee, now = new Date()): Promise<VueMonde | null> {
  const st = await studentOf(userId);
  return system("le monde de l'élève connecté, sans sa graine").$transaction(async (tx) => {
    await exigerOuvert(tx); const g = await reglages(tx), r = g.regles, w = await trouver(tx, userId, st.academicLevelId, portee, now, r); if (!w) return null; const m = await ouvrir(tx, w.id, now, g), moi = await tx.freeMember.findUnique({ where: { worldId_studentId: { worldId: w.id, studentId: userId } } }), jour = new Date(Math.floor(now.getTime() / JOUR) * JOUR);
    const nom = portee === "classe" ? (await classeDe(tx, userId))!.class.name : st.levelName, base = vueDe(m, r, { portee, nom, numero: w.number, pause: g.pause, tailles: await tailles(tx, w.id) }); if (!moi) return { ...base, moi: null };
    const votes = await tx.freeBallot.findMany({ where: { worldId: w.id, studentId: userId, week: m.semaine }, select: { topic: true, choice: true } }), faits = await tx.freeDeed.count({ where: { worldId: w.id, studentId: userId, createdAt: { gte: jour }, NOT: { gifts: { equals: [] } } } });
    return { ...base, moi: { cite: moi.city, chef: moi.founder, metier: moi.job, savoirs: moi.crafts, biens: moi.goods, demenage: moi.movedWeek < m.semaine, faits, max: r.perDay, bulletins: Object.fromEntries(votes.map((v) => [v.topic, v.choice])), options: Object.fromEntries(cites.SUJETS.map((s) => [s, cites.options(m, moi.city, s, r)])) as Record<cites.SujetVote, number[]>, touche: cites.touche(m, moi.city) } };
  }, { timeout: 20_000, maxWait: 10_000 });
}
export type Compagnon = { nom: string; court: string; look: Look; metier: number; savoir: number; chef: boolean; moi: boolean; recent: boolean };
/** Les membres d'une guilde du monde de l'élève, par leur nom de combattant : jamais leur vrai nom. */
export async function compagnons(userId: string, portee: Portee, guilde: number, now = new Date(), lang: Lang = "fr"): Promise<Compagnon[]> {
  const g = cite.parse(guilde), st = await studentOf(userId);
  return system("membres d'une guilde du monde de l'élève, par leur nom de combattant").$transaction(async (tx) => {
    await exigerOuvert(tx); const w = await trouver(tx, userId, st.academicLevelId, portee, now, (await reglages(tx)).regles); if (!w) return [];
    const rows = await tx.freeMember.findMany({ where: { worldId: w.id, city: g }, orderBy: [{ founder: "desc" }, { createdAt: "asc" }], select: { studentId: true, job: true, crafts: true, founder: true, activeWeek: true, student: { select: { fighterSeed: true } } } });
    return rows.map((x) => { const f = fighterOf(x.student.fighterSeed, lang); return { nom: f.name, court: shortName(f.name), look: f.look, metier: x.job, savoir: x.crafts[x.job]!, chef: x.founder, moi: x.studentId === userId, recent: x.activeWeek >= w.week - 1 }; });
  });
}
/** A-t-il une classe ? Alors il a aussi le monde de sa classe. */
export const aUneClasse = async (userId: string) => !!(await system("classe de l'élève connecté").$transaction((tx) => classeDe(tx, userId)));
/** Pour l'enseignant et l'administration : le même monde, sans personne dedans. */
export async function vueNue(tx: Tx, w: { id: string; number: number }, portee: Portee, nom: string, now: Date): Promise<Omit<VueMonde, "moi">> { const g = await reglages(tx), m = await ouvrir(tx, w.id, now, g); return vueDe(m, g.regles, { portee, nom, numero: w.number, pause: g.pause, tailles: await tailles(tx, w.id) }); }
