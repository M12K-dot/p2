import "server-only";
import { z } from "zod";
import { Rng, RuleError, arenaSeed, generate, grade, localeOfGenerator, sceaux, type Difficulty, type Verdict } from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { system } from "../../db";
import { award, loadRewardRules, lockStudent, type RewardSummary } from "../../gamification/service";
import { hintsOf, reviewOf, type Review } from "../../learning/review";
import { LearningError, loadRules, recordMastery } from "../../learning/service";
import { stableUuid } from "../../learning/token";
import { drawQuestion, topicsOf, type Question } from "../basket";
import { pay, poolFor, studentOf, type Best } from "../service";
import { UNIVERS, introuvable } from "./campagnes";
import { charger, essai, lockCampaign, questionsOf, versEssai, type Charge, type TrialRow } from "./monde";
import { refuser } from "./textes";

/**
 * Jouer une campagne. Le serveur arbitre tout : il choisit les questions, corrige, compte les
 * points et fait passer les jours. Le navigateur n'envoie que des choix et des réponses.
 */
const L = sceaux.loi;
type Lang = "fr" | "en";
type Json = Prisma.InputJsonValue;
const T = (lang: Lang) => (fr: string, en: string) => (lang === "en" ? en : fr);
const LONG = { timeout: 30_000, maxWait: 15_000 }, OUBLI = 24 * L.HEURE;

/** Amène une campagne à l'heure qu'il est. Rejouable sans effet. */
export async function sync(id: string, now = new Date()): Promise<void> {
  const db = system("arbitrage d'une campagne (jours, échéances, fin)"), c = await db.barrierCampaign.findUnique({ where: { id }, select: { status: true, startsAt: true, day: true } }); if (!c) return;
  if ((c.status === "OUVERTE" || c.status === "PREPAREE") && c.startsAt <= now) await db.$transaction(async (tx) => { await lockCampaign(tx, id); const x = await charger(tx, id, now); if (x.c.status === "PREPAREE") await tx.barrierCampaign.update({ where: { id }, data: { status: "OUVERTE" } }); L.avancer(x.m, x.h, now.getTime()); await x.flush(now); }, LONG);
  if (c.status !== "ANNULEE") await recompenser(id, now);
}

/** Une action d'un inscrit : sous le verrou, à l'heure, puis enregistrée d'un bloc. */
async function agir<R>(userId: string, id: string, now: Date, lang: Lang, f: (x: Charge, moi: sceaux.loi.Joueur, tx: Tx) => Promise<R> | R): Promise<R> {
  if (!z.uuid().safeParse(id).success) throw introuvable(lang);
  const r = await system("action d'un inscrit de la campagne, vérifiée par les règles").$transaction(async (tx) => {
    await lockCampaign(tx, id); const p = await tx.barrierParticipant.findUnique({ where: { campaignId_studentId: { campaignId: id, studentId: userId } }, select: { id: true, campaign: { select: { status: true } } } }); if (!p) throw introuvable(lang); if (p.campaign.status === "ANNULEE") throw new LearningError(409, T(lang)("Cette campagne a été arrêtée.", "This campaign was stopped."));
    const x = await charger(tx, id, now); L.avancer(x.m, x.h, now.getTime()); const moi = x.m.gens.get(p.id)!;
    try { const out = await f(x, moi, tx); await x.flush(now); return out; } catch (e) { return refuser(e, lang); }
  }, LONG);
  return r;
}

// ───────── épreuves ─────────

const besoin = (e: sceaux.loi.Essai, k: number) => ({ topic: e.matieres[k] ? `s:${e.matieres[k]}` : null, difficulty: e.difficultes[k]! as Difficulty });
/** Une question de plus, sans jamais redonner un exercice déjà vu dans cette campagne tant qu'il en reste. */
async function tirer(tx: Tx, userId: string, x: Charge, e: sceaux.loi.Essai, k: number, vus: Question[], lang: Lang): Promise<Question> {
  const st = await studentOf(userId); void lang; return drawQuestion(await poolFor(tx, userId, st), x.basket, besoin(e, k), [], arenaSeed(x.c.seed, "question", e.id, k), vus);
}
async function dejaVus(tx: Tx, moi: string): Promise<Question[]> { return (await tx.barrierTrial.findMany({ where: { participantId: moi }, orderBy: { createdAt: "desc" }, take: 40, select: { questions: true } })).flatMap((t) => t.questions as unknown as Question[]); }

/** Commence une épreuve. L'élan ne part que si tout est permis. */
export async function commencer(userId: string, id: string, raw: unknown, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const st = await studentOf(userId);
  await agir(userId, id, now, lang, async (x, moi, tx) => {
    const old = await tx.barrierTrial.findFirst({ where: { participantId: moi.id, state: "ENCOURS" } });
    if (old) { if (now.getTime() - old.askedAt.getTime() < OUBLI) throw new RuleError("epreuve-en-cours"); await clore(tx, x, old, now); }
    const pool = await poolFor(tx, userId, st), matieres = [...new Set(topicsOf(pool, x.basket, { whole: false, withShapes: false }).map((t) => t.subject))], avant = moi.vuLe, premiere = moi.stats.actions === 0;
    const p = L.commencer(x.m, moi.id, raw, { matieres, base: x.basket.difficulty }, now.getTime(), new Rng(arenaSeed(x.c.seed, "epreuve", moi.id, moi.stats.actions)));
    // une soirée de campagne compte pour une activité, quel que soit le nombre d'épreuves
    if (premiere || L.jourDe(x.m, avant) !== L.jourDe(x.m, now.getTime())) { moi.stats.jours++; await pay(tx, userId, now, lang); }
    const e: sceaux.loi.Essai = { id: x.m.uid(), par: moi.id, sorte: p.sorte, zone: p.zone, defi: p.defi, cote: p.cote, cfg: p.cfg, difficultes: p.difficultes, matieres: p.matieres, rep: [], statut: "ENCOURS", le: now.getTime() }, q = await tirer(tx, userId, x, e, 0, await dejaVus(tx, moi.id), lang);
    await tx.barrierTrial.create({ data: { ...versEssai(id, e, now), questions: [q] as unknown as Json } });
  });
}


/** Les effets d'une épreuve terminée, et sa ligne en base. */
async function regler(tx: Tx, x: Charge, e: sceaux.loi.Essai, now: Date): Promise<void> {
  L.finir(x.m, e, now.getTime(), new Rng(arenaSeed(x.c.seed, "effet", e.id))); if (e.defi) x.h.essais.push(e); L.echeances(x.m, x.h, now.getTime()); await x.flush(now);
  await tx.barrierTrial.update({ where: { id: e.id }, data: { state: e.statut, clashId: e.defi, config: e.cfg as Json, answers: e.rep as unknown as Json, endedAt: now } });
}
/** Une épreuve laissée en plan : ce qui n'a pas été répondu compte pour faux, rien de plus. */
async function clore(tx: Tx, x: Charge, t: TrialRow, now: Date): Promise<void> {
  const e = essai(t); if (e.sorte === "survie" ? !e.rep.length : true) while (e.rep.length < (e.sorte === "survie" ? 1 : e.difficultes.length)) e.rep.push({ score: 0, force: 0, ms: 0 }); await regler(tx, x, e, now);
}
async function mienne(tx: Tx, id: string, moi: string, trial: string, lang: Lang): Promise<TrialRow> {
  const t = await tx.barrierTrial.findFirst({ where: { id: trial, campaignId: id, participantId: moi, state: "ENCOURS" } }); if (!t) throw new LearningError(409, T(lang)("Cette épreuve est terminée.", "This trial is over.")); return t;
}

export type Reponse = { unreadable: string } | { verdict: Verdict; solution: string[]; review: Review; rewards: RewardSummary; suite: boolean };
/** Répond à la question en cours. `rang` : son numéro, pour qu'un double envoi ne réponde pas à la suivante. */
export async function repondre(userId: string, id: string, trial: string, rang: number, value: unknown, hintsUsed: number, now = new Date(), lang: Lang = "fr"): Promise<Reponse> {
  const db = system("épreuve de l'élève connecté : propriétaire vérifié"), row = z.uuid().safeParse(trial).success && z.uuid().safeParse(id).success ? await db.barrierTrial.findFirst({ where: { id: trial, campaignId: id, state: "ENCOURS", participant: { studentId: userId } } }) : null, t = T(lang), passe = () => new LearningError(409, t("Il n'y a plus de réponse à donner.", "There is no answer left to give."));
  if (!row) throw passe(); const k = (row.answers as unknown[]).length, q = questionsOf(row)[k]; if (k !== rang || !q) throw passe();
  const inst = generate(q.generator, q.seed, q.difficulty), ql = localeOfGenerator(q.generator), result = grade(inst.spec, value, ql); if (result.status === "unreadable") return { unreadable: result.message };
  const hints = Math.max(0, Math.min(hintsOf({ ...inst, lang: ql }).length, Math.floor(Number(hintsUsed) || 0))), force = result.score * Math.max(0.25, 1 - 0.25 * hints), ms = Math.max(0, Math.min(30 * 60_000, now.getTime() - row.askedAt.getTime())), [adaptive, rules] = await Promise.all([loadRules(), loadRewardRules()]);
  const out = await agir(userId, id, now, lang, async (x, moi, tx) => {
    await lockStudent(tx, userId); const live = await mienne(tx, id, moi.id, trial, lang); if ((live.answers as unknown[]).length !== rang) throw passe();
    const attempt = await tx.exerciseAttempt.create({ select: { id: true }, data: { studentId: userId, exerciseId: q.exerciseId, exerciseVersion: q.exerciseVersion, context: "GAME", contextId: id, params: { seed: q.seed, difficulty: q.difficulty, round: rang + 1, generator: q.generator, campaign: true }, answer: value as Json, isCorrect: result.correct, score: result.score, errorType: result.errorType, durationMs: ms, hintsUsed: hints, clientAttemptId: stableUuid(`campagne:${trial}:${rang}`) } });
    await recordMastery(tx, userId, q.skillId, result, hints, adaptive, now, ql); const rewards = await award(tx, userId, [{ kind: "answer", attemptId: attempt.id, skillId: q.skillId, difficulty: q.difficulty, score: result.score, correct: result.correct, hintsUsed: hints }], rules, now, lang);
    const e = essai(live); /* lire la correction d'avant ne coûte rien : une minute n'est pas comptée */ e.rep.push({ score: result.score, force, ms: Math.max(0, ms - (rang ? 60_000 : 0)) }); const suite = L.encore(e) && !x.m.fini;
    if (suite) { const n = await tirer(tx, userId, x, e, e.rep.length, [...(await dejaVus(tx, moi.id))], lang); await tx.barrierTrial.update({ where: { id: trial }, data: { answers: e.rep as unknown as Json, questions: [...questionsOf(live), n] as unknown as Json, askedAt: now } }); } else await regler(tx, x, e, now);
    return { rewards, suite };
  });
  if (!out.suite) await recompenser(id, now); return { verdict: result, solution: inst.solution, review: reviewOf(inst.spec, inst.solution, q.generator, ql, rang + q.seed), ...out };
}
/** S'arrêter : en survie, on garde sa cagnotte ; ailleurs, ce qui reste compte pour faux. */
export async function arreter(userId: string, id: string, trial: string, now = new Date(), lang: Lang = "fr"): Promise<void> { await agir(userId, id, now, lang, async (x, moi, tx) => clore(tx, x, await mienne(tx, id, moi.id, trial, lang), now)); }

// ───────── accords, lois, dons ─────────

const Geste = z.discriminatedUnion("k", [
  z.object({ k: z.literal("proposer"), a: z.uuid(), sorte: z.enum(L.ACCORDS) }), z.object({ k: z.literal("repondre"), id: z.uuid(), oui: z.boolean() }), z.object({ k: z.literal("quitter-alliance") }), z.object({ k: z.literal("rompre"), id: z.uuid() }),
  z.object({ k: z.literal("donner"), a: z.uuid(), n: z.number().int().min(1).max(1000) }), z.object({ k: z.literal("bloquer"), a: z.uuid(), oui: z.boolean() }), z.object({ k: z.literal("loi"), code: z.enum(L.LOIS), v: z.record(z.string(), z.union([z.string().max(20), z.number()])).default({}) }), z.object({ k: z.literal("partir") }),
]);
export type Geste = z.input<typeof Geste>;
/** Tout ce qui se fait sans question. */
export async function geste(userId: string, id: string, raw: unknown, now = new Date(), lang: Lang = "fr"): Promise<void> {
  const g = Geste.parse(raw), t = now.getTime();
  await agir(userId, id, now, lang, async (x, moi, tx) => {
    switch (g.k) {
      case "proposer": L.proposerAccord(x.m, moi.id, g.a, g.sorte, t); break; case "repondre": L.repondreAccord(x.m, moi.id, g.id, g.oui, t); break; case "quitter-alliance": L.quitter(x.m, moi.id, t); break; case "rompre": L.rompreAccord(x.m, moi.id, g.id, t); break; case "bloquer": L.bloquer(x.m, moi.id, g.a, g.oui); break; case "loi": L.ecrire(x.m, moi.id, g.code, g.v, t); break;
      case "donner": { const deja = await tx.barrierPoint.aggregate({ where: { participantId: moi.id, reason: "don", delta: { lt: 0 }, day: Math.max(1, x.m.jour) }, _sum: { delta: true } }); L.donner(x.m, moi.id, g.a, g.n, t, -(deja._sum.delta ?? 0)); break; }
      // partir ne coûte rien : on garde ses points, on quitte son alliance, et on peut revenir
      case "partir": { if (L.enJeu(x.m).some((a) => a.membres.includes(moi.id))) L.quitter(x.m, moi.id, t, { libre: true }); moi.statut = "PARTI"; if (moi.relique) { moi.relique = false; if (moi.zone !== null) x.m.zones[moi.zone]!.relique = true; } const old = await tx.barrierTrial.findFirst({ where: { participantId: moi.id, state: "ENCOURS" } }); if (old) await tx.barrierTrial.update({ where: { id: old.id }, data: { state: "ABANDON", endedAt: now } }); break; }
    }
  });
}

// ───────── fin ─────────

/** XP, mérite et relique de l'Académie, une seule fois par inscrit. */
async function recompenser(id: string, now: Date): Promise<void> {
  const db = system("récompenses d'une campagne finie"), c = await db.barrierCampaign.findUnique({ where: { id } }); if (c?.status !== "FINIE") return;
  const due = await db.barrierParticipant.findMany({ where: { campaignId: id, studentId: { not: null }, rewardedAt: null, state: { not: "EXCLU" } }, take: 60 }); if (!due.length) return; const g = L.Reglages.parse(c.rules), rules = await loadRewardRules(), uni = await db.universe.findUniqueOrThrow({ where: { code: UNIVERS } });
  for (const p of due) await db.$transaction(async (tx) => {
    await lockStudent(tx, p.studentId!); if (!(await tx.barrierParticipant.updateMany({ where: { id: p.id, rewardedAt: null }, data: { rewardedAt: now } })).count) return; const s = { ...L.STATS, ...(p.stats as object) }; if (!s.actions) return;
    const xp = g.recompenses.base + g.recompenses.jour * Math.min(60, s.jours) + (p.won ? g.recompenses.victoire : 0) + (c.bossLife === 0 && s.roi > 0 ? g.recompenses.roi : 0); await tx.barrierParticipant.update({ where: { id: p.id }, data: { xp } }); await award(tx, p.studentId!, [{ kind: "match", seatId: p.id, name: c.name, won: p.won, xp }], rules, now);
    const key = { studentId_universeId: { studentId: p.studentId!, universeId: uni.id } }, old = await tx.universeProgress.findUnique({ where: key }), best = (old?.best ?? {}) as Best, b = best["la-loi-des-barrieres"] ?? { played: 0, won: 0, stars: 0, score: 0 }, items = new Set(old?.items ?? []); if (p.won) items.add("la-loi-des-barrieres"); for (const x of p.titles) items.add(`barrieres-${x}`);
    const data = { points: (old?.points ?? 0) + Math.min(400, 40 + s.justes * 2) + (p.won ? 100 : 0), items: [...items], best: { ...best, "la-loi-des-barrieres": { played: b.played + 1, won: b.won + Number(p.won), stars: Math.max(b.stars, p.won ? 3 : (p.place ?? 99) <= 3 ? 2 : 1), score: Math.max(b.score, p.points) } } as Json };
    await tx.universeProgress.upsert({ where: key, create: { ...key.studentId_universeId, ...data }, update: data });
  }, LONG);
}
