/** L'arbitre de la copie : les mêmes règles que `server/univers/service.ts`, pour un élève seul, dans la mémoire de la page. */
import { Rng } from "../../../../packages/pedagogy/src/rng";
import { arenaSeed } from "../../../../packages/pedagogy/src/tournament";
import { drawFighters, fighterOf, shortName } from "../../../../packages/pedagogy/src/fighters";
import { merit } from "../../../../packages/pedagogy/src/univers/avancee";
import { cible, type CibleState } from "../../../../packages/pedagogy/src/univers/cible";
import { botScore, botSkill, holdBack, type Ev, type Move, type Outcome, type Topic } from "../../../../packages/pedagogy/src/univers/moteur";
import { grade } from "../../../../packages/pedagogy/src/validate";
import type { MatchView } from "../../src/server/univers/service";
import type { questions } from "./questions.mts";

type Jeu = ReturnType<typeof questions>; type Tirage = Jeu["chapitres"][number]["tirages"][number][number];
type Partie = { id: string; seed: number; e: CibleState; topics: Topic[]; skill: number[]; visages: number[]; turn: number; version: number; choix: unknown; q: Tirage | null; rendu: { score: number; strength: number } | null; log: { turn: number; events: Ev[] }[]; fin: Outcome | null; reponses: { lecon: string; sujet: string; ok: boolean }[]; vus: Set<Tirage> };
let jeu: Jeu, p: Partie, merites = 0, seulChoix = false;
const MODE = "la-cible", SEUL = 0;
export const charge = (j: Jeu) => { jeu = j; };
const botChoix = (i: number) => cible.check(p.e, i, cible.bot(p.e, i, new Rng(arenaSeed(p.seed, "choix", p.turn, i))));
export function ouvre(kind: number, seed: number, variant = "classique"): MatchView {
  const n = cible.seats.fill, r = new Rng(arenaSeed(seed, "sieges")), moi = drawFighters(arenaSeed(seed, "moi"), 1, [])[0]!, visages = [moi, ...drawFighters(arenaSeed(seed, "visages"), n - 1, [moi])], skill = visages.map(() => botSkill(r)), topics: Topic[] = jeu.chapitres.map((c) => ({ id: c.id, subject: c.subject, label: c.label, shapes: ["calculer"] }));
  p = { id: `copie-${seed}`, seed, e: cible.setup({ seed: arenaSeed(seed, "moteur"), seats: visages.map((_, i) => ({ bot: i > 0, skill: skill[i]!, team: 0 })), topics, rules: cible.rules.parse({}), difficulty: 1, variant, short: true, week: kind }), topics, skill, visages, turn: 1, version: 1, choix: undefined, q: null, rendu: null, log: [], fin: null, reponses: [], vus: new Set() };
  // pour regarder une fin sans jouer toute la partie : ?vie=5 ou ?manche=5
  const q = new URLSearchParams(location.search); if (q.has("vie")) p.e.hp = Number(q.get("vie")); if (q.has("manche")) p.e.round = Number(q.get("manche")); seulChoix = q.has("qcm");
  return vue();
}
export function vue(): MatchView {
  const seats = p.visages.map((x, i) => { const f = fighterOf(x, "fr"); return { i, name: f.name, short: shortName(f.name), look: f.look, me: i === SEUL, team: 0, ready: p.fin ? false : i !== SEUL || !!p.rendu }; }), c = cible.clock(p.e), actif = cible.active(p.e, SEUL);
  return {
    id: p.id, version: p.version, status: p.fin ? "FINISHED" : "PLAYING", universe: "classe-furtive", mode: MODE, modeName: "La Cible", access: "SOLO", code: null, host: true, levelName: "CM2", variant: p.e.variant, short: true, difficulty: 1, seconds: 0, teams: 0, split: "libre", max: 40, fill: 4,
    me: SEUL, seats, turn: p.turn, round: c.round, rounds: c.rounds, until: null, now: new Date().toISOString(), step: p.fin ? "wait" : !actif ? "out" : p.choix === undefined ? "choose" : p.rendu ? "wait" : "answer", choice: p.choix ?? null, question: !p.fin && p.q && !p.rendu ? p.q.vue : null, copy: null,
    picks: p.fin ? [] : seats.flatMap((_, i) => (i !== SEUL && cible.active(p.e, i) ? [{ seat: i, choice: botChoix(i) }] : [])), signals: [], relayed: false, world: cible.view(p.e, SEUL), log: p.log.slice(-3), subjects: jeu.matieres,
    end: p.fin ? bilan(p.fin) : null,
  };
}
function bilan(o: Outcome): NonNullable<MatchView["end"]> {
  const moi = o.results.find((r) => r.seat === SEUL)!, bons = p.reponses.filter((r) => r.ok).length, gain = merit({ answered: p.reponses.length, correct: bons, turns: p.turn, won: moi.won, stars: moi.stars, together: false }), lecons = [...new Set(p.reponses.map((r) => r.lecon))];
  return { won: o.won, mine: moi.won, reason: o.reason, stars: moi.stars, score: moi.score, rank: moi.rank, xp: bons * 10 + (moi.won ? 30 : 0), results: [...o.results].sort((a, b) => a.rank - b.rank || b.score - a.score || a.seat - b.seat), merit: { points: merites + gain, gained: gain }, review: lecons.map((l) => { const a = p.reponses.filter((r) => r.lecon === l); return { skill: l, subject: a[0]!.sujet, right: a.filter((x) => x.ok).length, asked: a.length, href: null }; }) };
}
function manche() {
  const moves: Move<unknown>[] = [];
  p.visages.forEach((_, i) => { if (!cible.active(p.e, i)) return; if (i === SEUL) { moves.push({ seat: i, choice: p.choix, score: p.rendu!.score, strength: p.rendu!.strength }); return; } const choice = botChoix(i), d = cible.demand(p.e, i, choice), score = d ? botScore(p.skill[i]!, d.difficulty, new Rng(arenaSeed(p.seed, "reussite", p.turn, i))) : 1; moves.push({ seat: i, choice, score, strength: score }); });
  const k = holdBack(cible as never, p.e, moves, p.visages.map((_, i) => ({ student: i === SEUL, real: i === SEUL, team: 0 }))), out = cible.resolve(p.e, k.moves as never, new Rng(arenaSeed(p.seed, "manche", p.turn)));
  p.e = out.state; p.fin = out.outcome; p.log.push({ turn: p.turn, events: [...k.events, ...out.events].map(({ to: _to, ...v }) => v) }); if (!p.fin) p.turn++; p.choix = undefined; p.q = null; p.rendu = null; if (p.fin) merites += bilan(p.fin).merit.gained;
  // à terre : la manche suivante se joue sans l'élève, comme sur le site
  if (!p.fin && !cible.active(p.e, SEUL)) setTimeout(() => { if (!p.fin && !cible.active(p.e, SEUL)) { p.rendu = { score: 0, strength: 0 }; manche(); p.version++; } }, 2600);
}
const attend = () => new Promise((r) => setTimeout(r, 160 + Math.random() * 160));
export async function chooseAction(_id: string, _turn: number, c: unknown) {
  await attend(); if (p.choix !== undefined) return { ok: false as const, error: "Tu as déjà choisi.", reload: true };
  let choix, d; try { choix = cible.check(p.e, SEUL, c); d = cible.demand(p.e, SEUL, choix)!; } catch { return { ok: false as const, error: "Ce choix n'est pas possible maintenant." }; }
  const r = new Rng(arenaSeed(p.seed, "question", p.turn, 0)), ch = jeu.chapitres.find((x) => x.id === d.topic) ?? r.pick(jeu.chapitres), l = ch.tirages[d.difficulty - 1]!, neufs = l.filter((x) => !p.vus.has(x) && (!seulChoix || x.spec.type === "MULTIPLE_CHOICE")), q = r.pick(neufs.length ? neufs : l); p.vus.add(q); p.choix = choix; p.q = q; p.version++;
  // pour les essais : ?direct=1 réussit sans poser la question, ?direct=0 rate
  const direct = new URLSearchParams(location.search).get("direct"); if (direct !== null) { const n = Number(direct); p.rendu = { score: n, strength: n }; manche(); }
  return { ok: true as const, view: vue() };
}
export async function answerAction(i: { answer: unknown; hintsUsed: number }) {
  await attend(); const q = p.q!, v = grade(q.spec, i.answer, "fr"); if (v.status === "unreadable") return { ok: true as const, unreadable: v.message, view: null };
  p.rendu = { score: v.score, strength: v.score * Math.max(0.25, 1 - 0.25 * i.hintsUsed) }; const ch = jeu.chapitres.find((c) => c.tirages.some((t) => t.includes(q)))!; p.reponses.push({ lecon: q.lecon, sujet: jeu.matieres[ch.subject]!, ok: v.correct }); manche(); p.version++;
  return { ok: true as const, verdict: v, solution: q.solution, review: q.review, rewards: {} as never, view: vue() };
}
const rien = async () => ({ ok: true as const, view: vue() });
export const signalAction = rien, startMatchAction = rien, switchTeamAction = rien;
export const leaveMatchAction = async () => ({ ok: true as const });
