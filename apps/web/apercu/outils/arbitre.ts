/**
 * L'arbitre de la copie : les mêmes règles que `server/univers/service.ts`, pour un élève seul, dans la mémoire de la page.
 * Il fait tourner le vrai moteur du mode. Rien n'est envoyé nulle part.
 */
import { Rng } from "../../../../packages/pedagogy/src/rng";
import { arenaSeed } from "../../../../packages/pedagogy/src/tournament";
import { drawFighters, fighterOf, shortName } from "../../../../packages/pedagogy/src/fighters";
import { merit } from "../../../../packages/pedagogy/src/univers/avancee";
import { botScore, botSkill, holdBack, type Demand, type Engine, type Ev, type Fact, type Move, type Outcome, type Topic } from "../../../../packages/pedagogy/src/univers/moteur";
import { grade, type Verdict } from "../../../../packages/pedagogy/src/validate";
import type { MatchView } from "../../src/server/univers/service";
import type { questions } from "./questions.mts";

type Jeu = ReturnType<typeof questions>; type Tirage = Jeu["chapitres"][number]["tirages"][number][number];
type Partie = { id: string; mode: string; nom: string; seed: number; m: Engine; e: unknown; topics: Topic[]; skill: number[]; visages: number[]; equipes: number[]; variante: string; turn: number; version: number; choix: unknown; q: Tirage | null; rendu: { score: number; strength: number } | null; log: { turn: number; events: Ev[] }[]; fin: Outcome | null; reponses: { lecon: string; sujet: string; ok: boolean }[]; vus: Set<Tirage>; /** Copie à juger, à la place d'une réponse : juste ou fausse. */ copie: boolean | null };
export type Univers = { /** Code de l'univers. */ code: string; /** Ses moteurs, par mode. */ moteurs: Record<string, Engine>; /** Affirmations scolaires, pour les modes qui en demandent. */ faits?: Fact[] };
let jeu: Jeu, u: Univers, p: Partie, merites = 0; const SEUL = 0, url = () => new URLSearchParams(location.search);
export const charge = (j: Jeu, x: Univers) => { jeu = j; u = x; };
const botChoix = (i: number) => p.m.check(p.e, i, p.m.bot(p.e, i, new Rng(arenaSeed(p.seed, "choix", p.turn, i))));
/** Ouvre une partie. `essai` : force l'état de départ, pour regarder une fin sans tout jouer. */
export function ouvre(mode: string, nom: string, o: { graine: number; semaine?: number; variante?: string; essai?: (etat: unknown) => void }): MatchView {
  const m = u.moteurs[mode]!, seed = o.graine, n = m.room?.(1) ?? Math.max(m.seats.min, m.seats.fill), r = new Rng(arenaSeed(seed, "sieges")), moi = drawFighters(arenaSeed(seed, "moi"), 1, [])[0]!, visages = [moi, ...drawFighters(arenaSeed(seed, "visages"), n - 1, [moi])], skill = visages.map(() => botSkill(r)), equipes = visages.map((_, i) => (m.by ? Math.floor(i / m.by) : m.teams ? i % 2 : 0));
  const topics: Topic[] = jeu.chapitres.map((c) => ({ id: c.id, subject: c.subject, label: c.label, shapes: m.shapes ? [...new Set(c.tirages.flat().map((q) => q.forme))] : ["calculer"] })), variante = o.variante && m.variants.includes(o.variante) ? o.variante : m.variants[0]!;
  p = { id: `copie-${mode}-${seed}`, mode, nom, seed, m, e: m.setup({ seed: arenaSeed(seed, "moteur"), seats: visages.map((_, i) => ({ bot: i > 0, skill: skill[i]!, team: equipes[i]! })), topics, rules: m.rules.parse({}), difficulty: 1, variant: variante, short: true, week: o.semaine ?? 0, facts: u.faits } as never), topics, skill, visages, equipes, variante, turn: 1, version: 1, choix: undefined, q: null, rendu: null, log: [], fin: null, reponses: [], vus: new Set(), copie: null }; o.essai?.(p.e);
  if (!m.active(p.e, SEUL)) attendSonTour(); return vue();
}
export function vue(): MatchView {
  const { m, e } = p, seats = p.visages.map((x, i) => { const f = fighterOf(x, "fr"); return { i, name: f.name, short: shortName(f.name), look: f.look, me: i === SEUL, team: p.equipes[i]!, ready: p.fin ? false : i !== SEUL || !!p.rendu || !m.active(e, i) }; }), c = m.clock(e), actif = m.active(e, SEUL);
  return {
    id: p.id, version: p.version, status: p.fin ? "FINISHED" : "PLAYING", universe: u.code, mode: p.mode, modeName: p.nom, access: "SOLO", code: null, host: true, levelName: "CM2", variant: p.variante, short: true, difficulty: 1, seconds: 0, teams: m.teams, split: "libre", max: m.seats.max, fill: m.seats.fill,
    me: SEUL, seats, turn: p.turn, round: c.round, rounds: c.rounds, until: null, now: new Date().toISOString(), step: p.fin ? "wait" : !actif ? "out" : p.choix === undefined ? "choose" : p.rendu ? "wait" : "answer", choice: p.choix ?? null, question: !p.fin && p.q && !p.rendu ? vueQ(p.q) : null, copy: !p.fin && p.q?.copies && !p.rendu && p.copie !== null ? p.q.copies[p.copie ? "juste" : "fausse"] : null,
    picks: p.fin || !m.shares ? [] : seats.flatMap((_, i) => (i !== SEUL && m.active(e, i) && m.shares!(e, SEUL, i) ? [{ seat: i, choice: botChoix(i) }] : [])), signals: [], relayed: false, world: m.view(e, SEUL), log: p.log.slice(-3), subjects: jeu.matieres, end: p.fin ? bilan(p.fin) : null, watchers: 0, watchable: false, tuned: null as never, rivals: 0,
  };
}
function bilan(o: Outcome): NonNullable<MatchView["end"]> {
  const moi = o.results.find((r) => r.seat === SEUL)!, bons = p.reponses.filter((r) => r.ok).length, gain = merit({ answered: p.reponses.length, correct: bons, turns: p.turn, won: moi.won, stars: moi.stars, together: false }), lecons = [...new Set(p.reponses.map((r) => r.lecon))];
  return { won: o.won, mine: moi.won, reason: o.reason, stars: moi.stars, score: moi.score, rank: moi.rank, xp: bons * 10 + (moi.won ? 30 : 0), results: [...o.results].sort((a, b) => a.rank - b.rank || b.score - a.score || a.seat - b.seat), merit: { points: merites + gain, gained: gain }, review: lecons.map((l) => { const a = p.reponses.filter((r) => r.lecon === l); return { skill: l, subject: a[0]!.sujet, right: a.filter((x) => x.ok).length, asked: a.length, href: null }; }), saison: null };
}
function manche() {
  const { m } = p, moves: Move<unknown>[] = p.visages.flatMap((_, i) => { if (!m.active(p.e, i)) return []; if (i === SEUL) return [{ seat: i, choice: p.choix, score: p.rendu!.score, strength: p.rendu!.strength }]; const choice = botChoix(i), d = m.demand(p.e, i, choice), score = d ? botScore(p.skill[i]!, d.difficulty, new Rng(arenaSeed(p.seed, "reussite", p.turn, i))) : 1; return [{ seat: i, choice, score, strength: score }]; });
  const k = holdBack(m, p.e, moves, p.visages.map((_, i) => ({ student: i === SEUL, real: i === SEUL, team: p.equipes[i]! }))), out = m.resolve(p.e, k.moves, new Rng(arenaSeed(p.seed, "manche", p.turn)));
  p.e = out.state; p.fin = out.outcome; p.log.push({ turn: p.turn, events: [...k.events, ...out.events].filter((v) => !v.to || v.to.includes(SEUL)).map(({ to: _to, ...v }) => v) }); if (!p.fin) p.turn++; p.choix = undefined; p.q = null; p.copie = null; p.rendu = null; if (p.fin) merites += bilan(p.fin).merit.gained; else if (!m.active(p.e, SEUL)) attendSonTour();
}
/** Hors jeu pour cette manche : elle se joue sans l'élève, comme sur le site. */
function attendSonTour() { const ici = p; setTimeout(() => { if (p === ici && !p.fin && !p.m.active(p.e, SEUL)) { manche(); p.version++; } }, 2600); }
/** Devant une copie, ni les choix ni les cases : l'énoncé et ce qui a été écrit. Même règle que `askView` du site. */
function vueQ(q: Tirage): MatchView["question"] { if (p.copie === null) return q.vue; const { choices: _c, parts: _p, layout: _l, ...rest } = q.vue; return { ...rest, input: "copie", hints: q.copies!.indices }; }
/** Le jugement d'une copie, avec les mots du site (`judge` de `server/univers/service.ts`). */
function juge(q: Tirage, juste: boolean, answer: unknown): Verdict | { status: "unreadable"; message: string } {
  const f = (answer as { fair?: unknown } | null)?.fair, dit = (x: boolean) => (x ? "Copie juste" : "Copie fausse"); if (typeof f !== "boolean") return { status: "unreadable", message: "Dis si la copie est juste ou fausse." };
  const c = q.copies!, ou = c.faux.map((i) => (c.fausse[i]!.gauche ? `« ${c.fausse[i]!.gauche} : ${c.fausse[i]!.droite} »` : `« ${c.fausse[i]!.droite} »`)).join(" et ");
  return { status: "graded", correct: f === juste, score: f === juste ? 1 : 0, errorType: null, given: dit(f), expected: dit(juste), feedback: juste ? "Tout était juste sur cette copie." : `L'erreur était ici : ${ou}.`, method: null };
}
/**
 * Tout ce qu'un moteur peut demander, et ce que la copie en fait. Une sorte nouvelle dans `Demand` casse la vérification des types ici,
 * au lieu d'être remplacée sans bruit par une question ordinaire.
 */
const SORTES: Record<keyof Demand, string> = { topic: "chapitre demandé, sinon la matière la moins vue", difficulty: "tirages de cette difficulté", shape: "tirages de cette forme, sinon tous", shared: "l'élève est seul : sa question est celle de l'équipe", copy: "copie juste ou fausse, à juger", same: "même exercice, autres nombres", defi: "défi d'un jeu de cartes : pas de copie privée pour cet univers" };
/** L'exercice d'une manche, dans le même ordre que `drawQuestion` du site. */
function tire(d: Demand): Tirage {
  for (const k of Object.keys(d)) if (!(k in SORTES)) throw new Error(`la copie privée ne connaît pas encore la demande « ${k} »`);
  const r = new Rng(arenaSeed(p.seed, "question", p.turn, 0)), tous = jeu.chapitres, vu = (s: string) => p.reponses.filter((x) => x.sujet === jeu.matieres[s]).length, moins = Math.min(...tous.map((c) => vu(c.subject))), sien = tous.find((c) => c.id === d.topic), ch = sien ?? r.pick(tous.filter((c) => vu(c.subject) === moins));
  if (d.same) { const suite = ch.suite.length ? ch.suite : tous.find((c) => c.suite.length)!.suite; return suite[(arenaSeed(p.seed, "commune", d.same) + p.turn) % suite.length]!; }
  const de = (c: Jeu["chapitres"][number]) => c.tirages[d.difficulty - 1]!, copiable = (l: Tirage[]) => l.filter((x) => x.copies);
  const l0 = d.copy === undefined ? de(ch) : [de(ch), tous.filter((c) => c.subject === ch.subject).flatMap(de), tous.flatMap(de)].map(copiable).find((x) => x.length) ?? de(ch), lf = d.shape ? l0.filter((x) => x.forme === d.shape) : l0, l = lf.length ? lf : l0;
  const neufs = l.filter((x) => !p.vus.has(x) && (!url().has("qcm") || x.spec.type === "MULTIPLE_CHOICE")); return r.pick(neufs.length ? neufs : l);
}
const attend = () => new Promise((r) => setTimeout(r, 160 + Math.random() * 160));
export async function chooseAction(_id: string, _turn: number, c: unknown) {
  await attend(); if (p.choix !== undefined) return { ok: false as const, error: "Tu as déjà choisi.", reload: true };
  let choix, d; try { choix = p.m.check(p.e, SEUL, c); d = p.m.demand(p.e, SEUL, choix); } catch { return { ok: false as const, error: "Ce choix n'est pas possible maintenant." }; }
  // pour les essais : ?direct=1 réussit sans poser la question, ?direct=0 rate
  const direct = url().get("direct"); p.choix = choix; p.version++; if (!d || direct !== null) { const n = d ? Number(direct) : 1; p.rendu = { score: n, strength: n }; manche(); return { ok: true as const, view: vue() }; }
  const q = tire(d); p.copie = d.copy !== undefined && q.copies ? d.copy : null; p.vus.add(q); p.q = q;
  return { ok: true as const, view: vue() };
}
export async function answerAction(i: { answer: unknown; hintsUsed: number }) {
  await attend(); const q = p.q!, copie = p.copie, v = copie === null ? grade(q.spec, i.answer, "fr") : juge(q, copie, i.answer); if (v.status === "unreadable") return { ok: true as const, unreadable: v.message, view: null };
  p.rendu = { score: v.score, strength: v.score * Math.max(0.25, 1 - 0.25 * i.hintsUsed) }; const ch = jeu.chapitres.find((c) => c.suite.includes(q) || c.tirages.some((t) => t.includes(q)))!; p.reponses.push({ lecon: q.lecon, sujet: jeu.matieres[ch.subject]!, ok: v.correct }); manche(); p.version++;
  return { ok: true as const, verdict: v, solution: q.solution, review: copie === null ? q.review : { ...q.review, options: null }, rewards: {} as never, view: vue() };
}
const rien = async () => ({ ok: true as const, view: vue() });
export const signalAction = rien, startMatchAction = rien, switchTeamAction = rien;
export const leaveMatchAction = async () => ({ ok: true as const });
