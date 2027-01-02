/**
 * Le Remplacement. Chacun tient un banc de trois joueurs, un sujet chacun, et un seul est sur le terrain.
 *
 * Une balle jouée fatigue : elle vaut trois points par un joueur frais, puis deux, puis un ; à bout de souffle,
 * sa question devient plus dure. Ceux qui restent assis récupèrent. Les changements sont comptés. Les temps
 * forts, annoncés d'avance, doublent la balle : c'est là qu'il faut faire entrer quelqu'un de frais. Le sujet
 * change avec le joueur : on peut aussi changer pour ce qu'on sait.
 */
import { RuleError, clamp, type Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, part, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";
import { SOUFFLE, vautSouffle } from "./listes";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), changements: z.int().min(1).max(12).default(4), shortChangements: z.int().min(1).max(8).default(3), forts: z.int().min(1).max(6).default(3), fois: z.int().min(2).max(4).default(2) });
type R = z.infer<typeof Rules>;
type Joueur = { topic: Topic; souffle: number };
type S = Socle & { r: R; banc: Joueur[][]; court: number[]; reste: number[]; forts: number[]; score: Score; frais: number[] };
export type RemplacementChoice = { joue: number };
export type RemplacementView = { round: number; rounds: number; score: Score; banc: (Sujet & { souffle: number; vaut: number; dur: boolean })[]; court: number; reste: number; max: number; forts: number[]; fort: boolean; fois: number; autres: { souffle: number; reste: number }[] };
const fort = (s: S) => s.forts.includes(s.round);

export const remplacement = jeu<S, RemplacementChoice, RemplacementView, R>({
  rules: Rules, variants: ["classique", "banc-court"], seats: { min: 2, max: 24, fill: 6 }, teams: 2,
  setup(o, r, b) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds, n = clamp(o.short ? o.rules.forts - 1 : o.rules.forts, 1, rounds - 2), forts: number[] = [];
    // des temps forts écartés : jamais deux de suite, jamais au premier échange
    for (const k of r.shuffle(suite(rounds - 1).map((x) => x + 2))) if (forts.length < n && !forts.some((x) => Math.abs(x - k) < 2)) forts.push(k);
    return { ...b, r: o.rules, rounds, banc: o.seats.map(() => tire(o.topics, 3, r).map((topic) => ({ topic, souffle: SOUFFLE }))), court: o.seats.map(() => 0), reste: o.seats.map(() => Math.max(1, (o.short ? o.rules.shortChangements : o.rules.changements) - Number(o.variant === "banc-court"))), forts: forts.sort((x, y) => x - y), score: [0, 0], frais: o.seats.map(() => 0) };
  },
  check(s, i, raw) { const k = entier(raw, "joue", 0, 2); if (k !== s.court[i] && s.reste[i]! <= 0) throw new RuleError("plus-de-changement"); return { joue: k }; },
  demand: (s, i, c) => { const j = s.banc[i]![c.joue]!; return { topic: j.topic.id, difficulty: cran(s.base, j.souffle <= 0 ? 1 : 0) }; },
  bot(s, i, r) {
    const ici = s.court[i]!, l = s.banc[i]!, mieux = suite(3).sort((a, b) => l[b]!.souffle - l[a]!.souffle || a - b)[0]!, bientot = s.forts.some((x) => x - s.round === 1);
    if (!s.reste[i] || mieux === ici || l[mieux]!.souffle <= l[ici]!.souffle) return { joue: ici };
    return { joue: fort(s) ? mieux : bientot ? ici : l[ici]!.souffle <= 1 && r.next() < 0.75 ? mieux : ici };
  },
  joue(s, coups, _r, ev) {
    const par = new Map(coups.map((c) => [c.s, c])), x2 = fort(s) ? s.r.fois : 1;
    s.banc.forEach((l, i) => {
      const c = par.get(i), k = c ? c.c.joue : s.court[i]!, t = s.equipe[i]! as 0 | 1, j = l[k]!, entre = k !== s.court[i];
      if (entre) { s.reste[i]!--; s.court[i] = k; ev.push({ k: "entre", s: i, t: k, n: j.souffle }); }
      if (c?.ok) { const n = vautSouffle(j.souffle) * x2; s.score[t] += n; s.apport[i]! += part(n, c); if (x2 > 1 && j.souffle >= SOUFFLE) s.frais[i]!++; ev.push({ k: x2 > 1 ? "temps-fort" : "balle", s: i, t, n }); } else if (c) ev.push({ k: "rate", s: i });
      l.forEach((y, q) => { y.souffle = clamp(y.souffle + (q === k ? -1 : 1), 0, SOUFFLE); });
    });
  },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.frais[i]! >= Math.min(2, s.forts.length) }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, score: [...s.score], banc: i === null ? [] : s.banc[i]!.map((j) => ({ ...sujet(j.topic), souffle: j.souffle, vaut: vautSouffle(j.souffle) * (fort(s) ? s.r.fois : 1), dur: j.souffle <= 0 })), court: i === null ? 0 : s.court[i]!, reste: i === null ? 0 : s.reste[i]!, max: SOUFFLE, forts: [...s.forts], fort: fort(s), fois: s.r.fois, autres: s.banc.map((l, k) => ({ souffle: l[s.court[k]!]!.souffle, reste: s.reste[k]! })) }),
});
