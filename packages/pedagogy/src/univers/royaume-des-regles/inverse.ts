/**
 * Le Jeu inversé. La réponse est donnée ; il faut retrouver la question. Et tout le reste est à l'envers :
 * on part du plafond, on descend, et le premier au sol gagne.
 *
 * À chaque manche, la même réponse pour tous et plusieurs questions possibles. Répondre juste à la question
 * de cours donne le droit de descendre ; avoir désigné la bonne question fait descendre bien plus vite.
 */
import { RuleError, clamp, type Fact, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, facile, mode, nombre, range, sujetDe, z, type Base } from "./commun";

const Rules = z.object({ rounds: z.int().min(3).max(16).default(10), shortRounds: z.int().min(2).max(10).default(7), haut: z.int().min(5).max(80).default(26), shortHaut: z.int().min(3).max(60).default(17), juste: z.int().min(1).max(20).default(5), pas: z.int().min(0).max(10).default(1), avance: z.int().min(0).max(10).default(2) });
type R = z.infer<typeof Rules>;
type Enigme = { subject: string; topic: string; ask: string; reponse: string; questions: string[]; bonne: number; id: string | null };
export type InverseState = Base & { r: R; haut: number; cartes: Enigme[]; h: number[]; fini: (number | null)[]; suite: number[] };
export type InverseChoice = { q: number };
export type InverseView = { haut: number; carte: Omit<Enigme, "bonne" | "id">; passee: { reponse: string; question: string } | null; h: number[]; fini: (number | null)[]; suite: number };

/** Une réponse et des questions, dont une seule va avec elle. Les autres viennent du même exercice, qui les corrige comme fausses. */
export function enigmes(facts: readonly Fact[], n: number, choix: number, topics: readonly Topic[], r: Rng): Enigme[] {
  const plein = (f: Fact) => [f.ask, f.left].filter(Boolean).join(" ");
  return [...facts].map((f) => {
    const meme = r.shuffle(f.others ?? []).slice(0, choix - 1), ailleurs = r.shuffle(facts.filter((g) => g !== f && g.right !== f.right && g.subject === f.subject)).concat(r.shuffle(facts.filter((g) => g.subject !== f.subject && g.right !== f.right)));
    // pas assez de questions sœurs : on prend celles d'autres exercices, écrites en entier
    const mixte = meme.length < choix - 1, dit = (x: Fact) => (mixte ? plein(x) : x.left), autres = mixte ? [...new Set(ailleurs.map(plein))].filter((x) => x !== plein(f)).slice(0, choix - 1) : meme, questions = r.shuffle([dit(f), ...autres]);
    return { subject: f.subject, topic: f.topic, ask: mixte ? "" : f.ask, reponse: f.right, questions, bonne: questions.indexOf(dit(f)), id: sujetDe(f, topics), sœurs: meme.length };
  }).sort((a, b) => b.sœurs - a.sœurs).slice(0, n).map(({ sœurs: _s, ...x }) => x);
}
export const inverse = mode<InverseState, InverseChoice, InverseView, R>({
  rules: Rules, variants: ["classique", "quatre"], seats: { min: 1, max: 30, fill: 3 },
  facts: (o) => Math.max(6, o.short ? o.rules.shortRounds : o.rules.rounds),
  setup(o, r, b) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds, haut = o.short ? o.rules.shortHaut : o.rules.haut; if (!o.facts || o.facts.length < Math.max(4, rounds)) throw new RuleError("sans-affirmation");
    return { ...b, r: o.rules, rounds, haut, cartes: r.shuffle(enigmes(o.facts, rounds, o.variant === "quatre" ? 4 : 3, o.topics, r)), h: o.seats.map(() => haut), fini: o.seats.map(() => null), suite: o.seats.map(() => 0) };
  },
  active: (s, i) => s.fini[i] === null,
  check: (s, _i, raw) => ({ q: nombre(raw, "q", 0, s.cartes[s.round - 1]!.questions.length - 1) }),
  demand: (s) => ({ topic: s.cartes[s.round - 1]!.id, difficulty: s.base }),
  bot(s, i, r) { const c = s.cartes[s.round - 1]!; return { q: facile(s.ia[i]!, r) ? c.bonne : r.pick(range(c.questions.length)) }; },
  play(s, coups, _r, ev, last) {
    const carte = s.cartes[s.round - 1]!, bons = new Set<number>(); ev.push({ k: "question", t: carte.bonne });
    for (const { seat, c } of coups) {
      const ok = c.q === carte.bonne, n = Math.min(s.h[seat]!, ok ? s.r.juste + Math.min(3, s.suite[seat]!) : s.r.pas); if (ok) bons.add(seat); s.h[seat]! -= n; ev.push({ k: ok ? "descend" : "glisse", s: seat, n });
      if (s.h[seat] === 0) { s.fini[seat] = s.round; ev.push({ k: "au-sol", s: seat }); }
    }
    s.suite = s.suite.map((x, i) => (bons.has(i) ? x + 1 : 0));
    if (!last && s.fini.some((x) => x === null)) return null;
    return bilan(s, { reason: s.fini.some((x) => x !== null) ? "au-sol" : "en-l-air", won: (i) => s.fini[i] !== null, scores: s.h.map((h, i) => s.haut - h + (s.fini[i] === null ? 0 : 10 + (s.rounds - s.fini[i]!) * s.r.avance)) });
  },
  view(s, i) {
    const k = clamp(s.round - 1, 0, s.cartes.length - 1), { bonne: _b, id: _i, ...carte } = s.cartes[k]!, old = s.cartes[s.over ? k : k - 1];
    return { haut: s.haut, carte: { ...carte, questions: [...carte.questions] }, passee: old ? { reponse: old.reponse, question: old.questions[old.bonne]! } : null, h: [...s.h], fini: [...s.fini], suite: i === null ? 0 : s.suite[i]! };
  },
});
