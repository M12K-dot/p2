import "server-only";
import { randomUUID } from "node:crypto";
import { sceaux } from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { Basket, type Question } from "../basket";

/**
 * La campagne en base et la campagne en mémoire. On charge tout ce qui vit encore, les règles
 * pures travaillent dessus, puis on n'enregistre que ce qui a bougé, avec le journal et le fil.
 * Un verrou par campagne : deux actions au même instant passent l'une après l'autre.
 */
const L = sceaux.loi;
type M = sceaux.loi.Monde;
type Json = Prisma.InputJsonValue;
export type CampaignRow = Prisma.BarrierCampaignGetPayload<object>;
export type TrialRow = Prisma.BarrierTrialGetPayload<object>;
export type Charge = { c: CampaignRow; m: M; basket: Basket; h: sceaux.loi.Horloge; /** Enregistre les changements. */ flush(now: Date): Promise<void> };

const ms = (d: Date | null) => (d ? d.getTime() : null), date = (n: number | null) => (n === null ? null : new Date(n)), json = (x: unknown) => x as Json;
export const lockCampaign = (tx: Tx, id: string) => tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`campagne:${id}`}))::text`;

const joueur = (p: Prisma.BarrierParticipantGetPayload<object>): sceaux.loi.Joueur => ({
  id: p.id, guerrier: p.studentId === null, niveau: Number(p.skill), graine: p.fighterSeed, profil: p.profile as sceaux.loi.Profil, objectif: p.goal as sceaux.loi.Objectif, c: { ...L.compteurs(0), colonies: [], ...(p.counters as object) }, zone: p.colony, points: p.points, depense: p.spent, elan: p.drive, elanLe: p.driveAt.getTime(),
  captif: ms(p.capturedUntil), abri: ms(p.shieldUntil), relique: p.hasShard, vuLe: p.lastPlayedAt.getTime(), statut: p.state as sceaux.loi.Statut, stats: { ...L.STATS, ...(p.stats as object) }, titres: p.titles as sceaux.loi.Titre[], bloques: p.blocked, ecole: p.schoolId, classe: p.classId, rang: p.rank, objectifFait: p.goalDone, gagnant: p.won, place: p.place,
});
const versJoueur = (j: sceaux.loi.Joueur) => ({ profile: j.profil, goal: j.objectif, goalDone: j.objectifFait, counters: json(j.c), colony: j.zone, points: j.points, spent: j.depense, drive: j.elan, driveAt: new Date(j.elanLe), capturedUntil: date(j.captif), shieldUntil: date(j.abri), hasShard: j.relique, state: j.statut, stats: json(j.stats), titles: j.titres, blocked: j.bloques, rank: j.rang, lastPlayedAt: new Date(j.vuLe), place: j.place, won: j.gagnant });
export const essai = (t: TrialRow): sceaux.loi.Essai => { const p = t.plan as unknown as { difficultes: (1 | 2 | 3)[]; matieres: (string | null)[] }; return { id: t.id, par: t.participantId, sorte: t.kind as sceaux.loi.Epreuve, zone: t.colony, defi: t.clashId, cote: t.side as 0 | 1, cfg: t.config as sceaux.loi.Essai["cfg"], difficultes: p.difficultes, matieres: p.matieres, rep: t.answers as unknown as sceaux.loi.Reponses[], statut: t.state as sceaux.loi.Essai["statut"], le: t.createdAt.getTime() }; };
export const versEssai = (campaignId: string, e: sceaux.loi.Essai, now: Date) => ({ id: e.id, campaignId, participantId: e.par, clashId: e.defi, side: e.cote, kind: e.sorte, colony: e.zone, config: json(e.cfg), plan: json({ difficultes: e.difficultes, matieres: e.matieres }), answers: json(e.rep), state: e.statut, askedAt: now, endedAt: e.statut === "ENCOURS" ? null : now, createdAt: new Date(e.le) });
export const questionsOf = (t: TrialRow) => t.questions as unknown as Question[];

/** À appeler sous le verrou. */
export async function charger(tx: Tx, id: string, now: Date): Promise<Charge> {
  const c = await tx.barrierCampaign.findUniqueOrThrow({ where: { id } }), where = { campaignId: id }, hier = new Date(now.getTime() - 26 * L.HEURE);
  const colonies = await tx.barrierColony.findMany({ where, orderBy: { position: "asc" } }), people = await tx.barrierParticipant.findMany({ where, orderBy: { createdAt: "asc" } });
  const alliances = await tx.barrierAlliance.findMany({ where: { ...where, dissolved: false }, orderBy: { createdAt: "asc" } }), pacts = await tx.barrierPact.findMany({ where: { ...where, broken: false, endsAt: { gt: new Date(now.getTime() - 14 * L.JOUR) } } }), proposals = await tx.barrierProposal.findMany({ where: { ...where, OR: [{ state: "ATTENTE" }, { createdAt: { gt: hier } }] }, orderBy: { createdAt: "asc" } });
  const laws = await tx.barrierLaw.findMany({ where: { ...where, state: { in: ["ACTIVE", "RELECTURE"] } }, orderBy: { createdAt: "asc" } }), clashes = await tx.barrierClash.findMany({ where: { ...where, OR: [{ state: "OUVERT" }, { createdAt: { gt: hier } }] }, orderBy: { createdAt: "asc" } });
  const missions = await tx.barrierMission.findMany({ where: { ...where, state: "OUVERTE" }, orderBy: { createdAt: "asc" } }), events = (await tx.barrierEvent.findMany({ where, orderBy: { day: "desc" }, take: 4 })).reverse();
  const open = clashes.filter((x) => x.state === "OUVERT" && x.kind !== "embuscade").map((x) => x.id), trials = open.length ? await tx.barrierTrial.findMany({ where: { clashId: { in: open }, state: "FINI" }, orderBy: { createdAt: "asc" } }) : [];
  const m: M = {
    g: L.Reglages.parse(c.rules), debut: c.startsAt.getTime(), jour: c.day, jours: Math.round((c.endsAt.getTime() - c.startsAt.getTime()) / L.JOUR), fini: c.status === "FINIE", roi: c.bossMax === null ? null : { vie: c.bossLife!, max: c.bossMax },
    zones: colonies.map((z) => ({ id: z.id, code: z.code as sceaux.loi.Colonie, difficulte: z.difficulty as 1 | 2 | 3, seuil: z.threshold, matieres: z.subjects, fermeeJusqua: ms(z.closedUntil), relique: z.hasShard, marques: z.marks as Record<string, number>, tenue: z.heldBy })), gens: new Map(people.map((p) => [p.id, joueur(p)])),
    alliances: alliances.map((a) => ({ id: a.id, graine: a.seed, membres: a.members, depuis: a.sinceDay, finJour: a.endDay, dissoute: a.dissolved })), accords: pacts.map((a) => ({ id: a.id, sorte: a.kind as "treve" | "partage", a: a.firstId, b: a.secondId, fin: a.endsAt.getTime(), rompu: a.broken })),
    propositions: proposals.map((p) => ({ id: p.id, sorte: p.kind as sceaux.loi.Accord, de: p.fromId, a: p.toId, jusqua: p.expiresAt.getTime(), le: p.createdAt.getTime(), statut: p.state as "ATTENTE" })), lois: laws.map((l) => ({ id: l.id, code: l.code as sceaux.loi.Loi, v: l.params as sceaux.loi.Valeurs, par: l.authorId, cout: l.cost, statut: l.state as "ACTIVE", fin: l.endDay, le: l.createdAt.getTime() })),
    defis: clashes.map((d) => ({ id: d.id, sorte: d.kind as "duel", zone: d.colony, par: d.authorId, contre: d.targetId, fin: d.expiresAt.getTime(), statut: d.state as "OUVERT", attaque: d.attackers, defense: d.defenders, issue: d.outcome as sceaux.loi.Defi["issue"], le: d.createdAt.getTime() })), missions: missions.map((x) => ({ id: x.id, sorte: x.kind as sceaux.loi.Mission, zone: x.colony, finJour: x.endDay, besoin: x.need, faits: x.doneBy, statut: x.state as "OUVERTE" })),
    evenements: events.map((e) => ({ id: e.id, sorte: e.kind as sceaux.loi.Evenement, zone: e.colony, jour: e.day, statut: e.state as "ANNONCE", pris: e.taken })), journal: [], fil: [], uid: () => randomUUID(),
  };
  const h: sceaux.loi.Horloge = { essais: trials.map(essai), graine: c.seed, base: Basket.parse(c.basket).difficulty }, before = new Map<object, string>(), known = new Set(h.essais.map((e) => e.id)), all = () => [...m.zones, ...m.gens.values(), ...m.alliances, ...m.accords, ...m.propositions, ...m.lois, ...m.defis, ...m.missions, ...m.evenements];
  for (const o of all()) before.set(o, JSON.stringify(o)); const jour0 = m.jour;

  const flush = async (at: Date) => {
    const touched = (o: object) => before.get(o) !== JSON.stringify(o), fresh = (o: object) => !before.has(o);
    for (const z of m.zones) if (touched(z)) await tx.barrierColony.update({ where: { id: z.id }, data: { closedUntil: date(z.fermeeJusqua), hasShard: z.relique, marks: json(z.marques), heldBy: z.tenue } });
    for (const j of m.gens.values()) if (touched(j)) await tx.barrierParticipant.update({ where: { id: j.id }, data: versJoueur(j) });
    for (const a of m.alliances) if (touched(a)) { const data = { members: a.membres, endDay: a.finJour, dissolved: a.dissoute }; if (fresh(a)) await tx.barrierAlliance.create({ data: { id: a.id, campaignId: id, seed: a.graine, sinceDay: a.depuis, createdAt: at, ...data } }); else await tx.barrierAlliance.update({ where: { id: a.id }, data }); }
    for (const a of m.accords) if (touched(a)) { if (fresh(a)) await tx.barrierPact.create({ data: { id: a.id, campaignId: id, kind: a.sorte, firstId: a.a, secondId: a.b, broken: a.rompu, endsAt: new Date(a.fin), createdAt: at } }); else await tx.barrierPact.update({ where: { id: a.id }, data: { broken: a.rompu } }); }
    for (const p of m.propositions) if (touched(p)) { if (fresh(p)) await tx.barrierProposal.create({ data: { id: p.id, campaignId: id, kind: p.sorte, fromId: p.de, toId: p.a, state: p.statut, expiresAt: new Date(p.jusqua), createdAt: new Date(p.le) } }); else await tx.barrierProposal.update({ where: { id: p.id }, data: { state: p.statut } }); }
    for (const l of m.lois) if (touched(l)) { if (fresh(l)) await tx.barrierLaw.create({ data: { id: l.id, campaignId: id, authorId: l.par, code: l.code, params: json(l.v), cost: l.cout, state: l.statut, endDay: l.fin, createdAt: new Date(l.le) } }); else await tx.barrierLaw.update({ where: { id: l.id }, data: { state: l.statut, endDay: l.fin } }); }
    for (const d of m.defis) if (touched(d)) { const data = { targetId: d.contre, state: d.statut, attackers: d.attaque, defenders: d.defense, outcome: d.issue === null ? Prisma.DbNull : json(d.issue) }; if (fresh(d)) await tx.barrierClash.create({ data: { id: d.id, campaignId: id, kind: d.sorte, colony: d.zone, authorId: d.par, expiresAt: new Date(d.fin), createdAt: new Date(d.le), ...data } }); else await tx.barrierClash.update({ where: { id: d.id }, data }); }
    for (const x of m.missions) if (touched(x)) { if (fresh(x)) await tx.barrierMission.create({ data: { id: x.id, campaignId: id, kind: x.sorte, colony: x.zone, endDay: x.finJour, need: x.besoin, doneBy: x.faits, state: x.statut, createdAt: at } }); else await tx.barrierMission.update({ where: { id: x.id }, data: { doneBy: x.faits, state: x.statut } }); }
    for (const e of m.evenements) if (touched(e)) { if (fresh(e)) await tx.barrierEvent.create({ data: { id: e.id, campaignId: id, kind: e.sorte, colony: e.zone, day: e.jour, state: e.statut, taken: e.pris, createdAt: at } }); else await tx.barrierEvent.update({ where: { id: e.id }, data: { day: e.jour, state: e.statut, taken: e.pris } }); }
    // les essais des guerriers n'ont pas de question : on garde leur résultat, il départage les duels
    const extra = h.essais.filter((e) => !known.has(e.id) && m.gens.get(e.par)!.guerrier); if (extra.length) await tx.barrierTrial.createMany({ data: extra.map((e) => versEssai(id, e, at)) });
    if (m.journal.length) await tx.barrierPoint.createMany({ data: m.journal.map((e) => ({ campaignId: id, participantId: e.joueur, day: Math.max(1, m.jour), delta: e.delta, kind: e.genre, reason: e.motif, otherId: e.avec, balance: e.apres, createdAt: at })) });
    if (m.fil.length) await tx.barrierFeed.createMany({ data: m.fil.map((f) => ({ campaignId: id, day: Math.max(1, m.jour), kind: f.k, actorId: f.s ?? null, targetId: f.o ?? null, colony: f.z ?? null, amount: f.n ?? null, detail: f.x ?? null, audience: f.to ?? [], createdAt: at })) });
    const moved = m.journal.length || m.fil.length || m.jour !== jour0 || all().some(touched);
    if (moved) await tx.barrierCampaign.update({ where: { id }, data: { day: m.jour, bossLife: m.roi?.vie ?? null, bossMax: m.roi?.max ?? null, version: { increment: 1 }, ...(m.fini && c.status !== "FINIE" ? { status: "FINIE", finishedAt: at, code: null } : {}) } });
    m.journal = []; m.fil = []; for (const o of all()) before.set(o, JSON.stringify(o)); for (const e of h.essais) known.add(e.id);
  };
  return { c, m, basket: Basket.parse(c.basket), h, flush };
}
