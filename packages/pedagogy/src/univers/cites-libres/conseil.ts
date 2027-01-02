/**
 * Le Conseil des guildes (ensemble). Six délégations, quatre événements possibles pour la semaine à venir.
 * Chaque délégation a ses préférences, affichées. Chaque manche, on prend la parole devant une délégation
 * pour un événement ; un discours plus dur pèse double. Il faut que quatre délégations soutiennent le même
 * événement avant la fin de la séance. On préfère le sien, mais sans accord, rien n'a lieu.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, type Engine, type Ev, type Topic } from "../moteur";
import { CITES, camps, carnet, cent, dur, finCommune, mains, mieux, nombre, noter, regard, sujets, val, type Apport, type Carnet, type Depart, type Enseigne, type Sujet } from "./commun";

export const ConseilRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(9).default(6), agree: z.int().min(3).max(6).default(4), firm: z.int().min(3).max(6).default(5), push: z.number().min(0.2).max(4).default(1), gap: z.number().min(1).max(6).default(3),
});
type R = z.infer<typeof ConseilRules>;
/** Les événements que le conseil peut lancer, dans l'ordre des noms. */
export const EVENEMENTS = 8;
export type ConseilState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; camp: number[]; cite: number[]; ens: Enseigne[]; evs: number[]; gout: number[][]; conviction: number[][]; sujets: Topic[]; adopte: number | null };
export type ConseilChoice = { a: number; e: number; force: number };
export type ConseilView = { round: number; rounds: number; agree: number; sujets: Sujet[]; ens: Enseigne[]; camp: number[]; evs: number[]; gout: number[][]; conviction: number[][]; /** L'événement que soutient chaque délégation ; null : elle hésite. */ soutien: (number | null)[]; max: number; adopte: number | null; mine: number | null };
const seuil = (s: ConseilState) => (s.variant === "entente" ? s.r.firm : s.r.agree);
const soutien = (s: ConseilState) => s.conviction.map((w) => { const top = Math.max(...w), b = w.flatMap((x, e) => (x >= top - 1e-9 ? [e] : [])); return b.length === 1 ? b[0]! : null; });
const sujet = (s: ConseilState, e: number) => s.sujets[(e + s.round * 4) % s.sujets.length]!;
export const conseil: Engine<ConseilState, ConseilChoice, ConseilView, R> = {
  rules: ConseilRules, variants: ["majorite", "entente"], seats: { min: 1, max: 36, fill: CITES }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o as Depart<unknown>), { cite, camp } = camps(o, CITES, r), evs = r.shuffle(Array.from({ length: EVENEMENTS }, (_, i) => i)).slice(0, 4);
    // au plus deux délégations partent d'accord : l'accord se construit
    const first = r.shuffle([0, 1, 2, 3, r.int(0, 1), r.int(2, 3)]), gout = first.map((f) => { const w = [0, 1, 2, 3].map(() => r.int(0, 1)); w[f] = 3; const second = r.pick([0, 1, 2, 3].filter((x) => x !== f)); w[second] = 2; return w; });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, mains: mains(o), c: carnet(o.seats.length), camp, cite, ens: cite.map((c) => g.cites[c]!.ens), evs, gout, conviction: gout.map((w) => w.map((x) => (x * o.rules.gap) / 3)), sujets: drawTopics(o.topics, 13, r), adopte: null };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, _i, raw) { const a = nombre(raw, "a", CITES), e = nombre(raw, "e", 4), force = nombre(raw, "force", 3); if (!force) throw new RuleError("invalide"); return { a, e, force }; },
  demand: (s, _i, c) => ({ topic: sujet(s, c.e).id, difficulty: dur(s.base, c.force - 1) }),
  bot(s, i, r) {
    // un guerrier défend d'abord l'événement le plus proche de l'accord, un peu le sien
    const so = soutien(s), e = mieux([0, 1, 2, 3], (x) => so.filter((y) => y === x).length * 1.2 + s.gout[s.camp[i]!]![x]! * 0.35 + r.next() * 0.3, r), a = mieux([0, 1, 2, 3, 4, 5].filter((c) => so[c] !== e).concat(so.every((x) => x === e) ? [0] : []), (c) => s.conviction[c]![e]! - Math.max(...s.conviction[c]!) + r.next() * 0.3, r); return { a, e, force: r.int(1, 2) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], was = soutien(s); noter(s.c, moves, () => true, ev);
    for (const m of moves) if (m.choice && hit(m)) { const { a, e, force } = m.choice; s.conviction[a]![e] = cent(s.conviction[a]![e]! + (val(m) * force * s.r.push * (s.variant === "entente" ? 1.35 : 1)) / s.mains); ev.push({ k: "discours", s: m.seat, t: a, n: s.evs[e]!, o: e }); }
    const now = soutien(s); now.forEach((e, c) => { if (e !== null && e !== was[c]) ev.push({ k: "rallie", t: c, n: s.evs[e]!, o: e }); });
    const e = [0, 1, 2, 3].find((x) => now.filter((y) => y === x).length >= seuil(s));
    if (e !== undefined && moves.some((m) => m.choice && hit(m))) { s.adopte = e; ev.push({ k: "adopte", n: s.evs[e]!, o: e }); return { state: s, events: ev, outcome: finCommune(s.c, true, "accord-trouve", (i) => s.gout[s.camp[i]!]![e]! >= 2) }; }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "sans-accord", () => false) };
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, agree: seuil(s), sujets: sujets([0, 1, 2, 3].map((e) => sujet(s, e))), ens: s.ens, camp: [...s.camp], evs: [...s.evs], gout: s.gout.map((w) => [...w]), conviction: s.conviction.map((w) => [...w]), soutien: soutien(s), max: s.r.gap * 1.6, adopte: s.adopte, mine: seat === null ? null : s.camp[seat]! }),
};
export const apportConseil = (s: ConseilState, i: number): Apport[] => (s.adopte === null ? [] : [{ k: "argument", i: s.evs[s.adopte]!, n: s.c.justes[i]! }]);
