/**
 * La Révolution (ensemble). Une loi du jeu gêne tout le monde, et elle s'applique pour de vrai pendant la
 * partie. On fait campagne dans cinq quartiers : chacun préfère une sorte d'argument, et cette préférence
 * change à une date affichée. Assez de quartiers convaincus, et la loi tombe ; on vote alors celle qui la remplace.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { carnet, cent, charge, dur, finCommune, mains, mieux, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const RevolutionRules = z.object({
  rounds: z.int().min(6).max(16).default(11), shortRounds: z.int().min(4).max(10).default(6), laws: z.int().min(1).max(4).default(2), shortLaws: z.int().min(1).max(3).default(1), need: z.number().min(0.1).max(3).default(1.35), fit: z.number().min(1).max(4).default(2), quarters: z.int().min(2).max(5).default(3), shift: z.int().min(2).max(6).default(3),
});
type R = z.infer<typeof RevolutionRules>;
export const QUARTIERS = 5, ARGUMENTS = 3;
/** Les lois qui gênent : voix basses, une seule tribune, jamais deux fois, grande place fermée. */
export const GENES = 4;
/** Les lois qui les remplacent : tribune ouverte, oreille attentive, portes ouvertes. */
export const REMPLACANTES = 3;
export type Quartier = { taille: number; but: number; voix: number; gout: number; sujet: number };
export type RevolutionState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; gene: number; aVenir: number[]; tombees: number; but: number; vote: number[] | null; acquis: number[]; quartiers: Quartier[]; dernier: (number | null)[]; sujets: Topic[]; tour: number };
export type RevolutionChoice = { nouvelle: number } | { q: number; arg: number; force: number };
export type RevolutionView = { round: number; rounds: number; gene: number; tombees: number; but: number; vote: number[] | null; acquis: number[]; quartiers: Quartier[]; quota: number; convaincus: number; fit: number; /** Manches avant que les préférences tournent. */ tourne: number; sujets: Sujet[]; dernier: number | null; open: number[]; mine: number | null };
const plein = (q: Quartier) => q.voix >= q.but, libres = (s: RevolutionState) => s.quartiers.flatMap((q, k) => (plein(q) || (s.gene === 3 && q.taille === 3) ? [] : [k]));
function campagne(s: RevolutionState, r: Rng) { const t = r.shuffle([1, 1, 2, 2, 3]); s.quartiers = t.map((taille, k) => ({ taille, but: charge(s.mains, s.r.need * (0.7 + taille * 0.15) * (s.acquis.includes(2) ? 0.75 : 1), 0.5), voix: 0, gout: r.int(0, ARGUMENTS - 1), sujet: (k + s.tombees * 5) % s.sujets.length })); s.tour = s.round; }
/** Le poids d'un argument réussi, avec les lois du moment. */
export function poidsArgument(s: { gene: number; acquis: number[]; fit: number }, q: Quartier, arg: number, force: number): number { return (q.gout === arg ? s.fit : s.acquis.includes(1) ? 1.5 : 1) * (force === 2 ? 1.5 : s.gene === 0 ? 0.5 : 1) * (s.acquis.includes(0) ? 1.35 : 1); }
export const revolution: Engine<RevolutionState, RevolutionChoice, RevolutionView, R> = {
  rules: RevolutionRules, variants: ["campagne", "girouette"], seats: { min: 1, max: 40, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = r.shuffle([0, 1, 2, 3]), s: RevolutionState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, mains: mains(o), c: carnet(o.seats.length), gene: g[0]!, aVenir: g.slice(1), tombees: 0, but: o.short ? o.rules.shortLaws : o.rules.laws, vote: null, acquis: [], quartiers: [], dernier: o.seats.map(() => null), sujets: drawTopics(o.topics, 15, r), tour: 1 };
    campagne(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, i, raw) {
    if (s.vote) { const nouvelle = nombre(raw, "nouvelle", REMPLACANTES); if (!s.vote.includes(nouvelle)) throw new RuleError("invalide"); return { nouvelle }; }
    const q = nombre(raw, "q", QUARTIERS), arg = nombre(raw, "arg", ARGUMENTS), force = nombre(raw, "force", 3); if (!force) throw new RuleError("invalide"); if (plein(s.quartiers[q]!)) throw new RuleError("quartier-convaincu"); if (!libres(s).includes(q)) throw new RuleError("grande-place-fermee"); if (s.gene === 2 && s.dernier[i] === arg) throw new RuleError("jamais-deux-fois"); return { q, arg, force };
  },
  demand: (s, _i, c) => ("q" in c ? { topic: s.sujets[(s.quartiers[c.q]!.sujet + s.round) % s.sujets.length]!.id, difficulty: dur(s.base, c.force - 1) } : null),
  bot(s, i, r) {
    if (s.vote) return { nouvelle: r.pick(s.vote) }; const force = s.gene === 0 || r.next() < 0.3 ? 2 : 1, args = [0, 1, 2].filter((a) => !(s.gene === 2 && s.dernier[i] === a)), opts = libres(s).flatMap((q) => args.map((arg) => ({ q, arg, v: poidsArgument({ gene: s.gene, acquis: s.acquis, fit: s.r.fit }, s.quartiers[q]!, arg, force) + (s.quartiers[q]!.voix / s.quartiers[q]!.but) * 2 - s.quartiers[q]!.taille * 0.2 + r.next() * (s.gene === 1 ? 3 : 0.8) })));
    const b = mieux(opts, (x) => x.v, r); return { q: b.q, arg: b.arg, force };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.vote) { const n = mieux(s.vote, (v) => moves.filter((m) => m.choice && "nouvelle" in m.choice && m.choice.nouvelle === v).length, r); s.acquis.push(n); s.vote = null; s.gene = s.aVenir.shift() ?? 0; ev.push({ k: "nouvelle-loi", n }, { k: "gene", n: s.gene }); s.round++; campagne(s, r); return { state: s, events: ev, outcome: null }; }
    noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m)) as { seat: number; choice: { q: number; arg: number; force: number }; score: number; strength: number }[];
    for (const m of moves) if (m.choice && "arg" in m.choice && hit(m)) s.dernier[m.seat] = m.choice.arg;
    s.quartiers.forEach((q, k) => {
      if (plein(q)) return; const all = ok.filter((m) => m.choice.q === k).map((m) => ({ m, v: val(m) * poidsArgument({ gene: s.gene, acquis: s.acquis, fit: s.r.fit }, q, m.choice.arg, m.choice.force) })).sort((a, b) => b.v - a.v);
      // « une seule tribune » : dans un même quartier, seule la voix la plus forte compte entière
      const kept = s.gene === 1 ? sum(all.map((x, i) => (i ? x.v * 0.4 : x.v))) : sum(all.map((x) => x.v)); if (!all.length) return; for (const { m } of all) ev.push({ k: q.gout === m.choice.arg ? "touche-juste" : "parle", s: m.seat, t: k, n: m.choice.arg }); q.voix = cent(q.voix + kept); if (plein(q)) ev.push({ k: "convaincu", t: k });
    });
    if (s.quartiers.filter(plein).length >= s.r.quarters) { s.tombees++; ev.push({ k: "loi-tombe", n: s.gene }); if (s.tombees >= s.but) return { state: s, events: ev, outcome: finCommune(s.c, true, "lois-tombees", () => s.round < s.rounds) }; if (s.round < s.rounds) { s.vote = r.shuffle([0, 1, 2].filter((x) => !s.acquis.includes(x))).slice(0, 2).sort(); s.round++; return { state: s, events: ev, outcome: null }; } }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "loi-debout", () => false) };
    if ((s.round - s.tour + 1) % (s.variant === "girouette" ? 2 : s.r.shift) === 0) { s.quartiers.forEach((q) => { q.gout = (q.gout + 1) % ARGUMENTS; }); ev.push({ k: "girouette" }); }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view(s, seat) { const every = s.variant === "girouette" ? 2 : s.r.shift; return { round: s.round, rounds: s.rounds, gene: s.gene, tombees: s.tombees, but: s.but, vote: s.vote ? [...s.vote] : null, acquis: [...s.acquis], quartiers: s.quartiers.map((q) => ({ ...q })), quota: s.r.quarters, convaincus: s.quartiers.filter(plein).length, fit: s.r.fit, tourne: every - ((s.round - s.tour) % every), sujets: sujets(s.quartiers.map((q) => s.sujets[(q.sujet + s.round) % s.sujets.length]!)), dernier: seat === null ? null : s.dernier[seat]!, open: seat === null || s.vote ? [] : libres(s), mine: seat }; },
};
export const apportRevolution = (s: RevolutionState, i: number): Apport[] => [{ k: "signature", i: 0, n: s.c.justes[i]! }];
