/**
 * La Double ou rien. La pile double à chaque bonne réponse, et chaque sujet ne sert qu'une fois par pile.
 *
 * On a cinq sujets en main. Pour poser ou doubler la pile, on en dépense un : le garder pour plus tard, quand
 * la pile sera haute et la question plus dure, ou s'en servir maintenant ? À tout moment on peut mettre la pile
 * au coffre et en commencer une autre avec la main entière. Une erreur renverse la pile en cours, jamais le
 * coffre. Une pile de cinq étages rentre toute seule. À la cloche, ce qui est debout rentre aussi.
 */
import { RuleError, clamp, drawTopics, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, oui, rang, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), pose: z.int().min(2).max(50).default(10), poseTriple: z.int().min(1).max(30).default(6) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; main: Topic[]; coffre: number[]; pile: number[]; pris: number[][]; hautes: number[] };
export type DoubleChoice = { sujet: number; garde: boolean };
export type DoubleView = { round: number; rounds: number; fois: number; pose: number; coffre: number; pile: number; etage: number; etages: number; main: (Sujet & { pris: boolean })[]; /** Difficulté si l'on continue, puis si l'on repart. */ dur: [number, number]; joueurs: { coffre: number; pile: number; etage: number }[] };
const fois = (s: Pick<S, "variant">) => (s.variant === "triple" ? 3 : 2), pose = (s: S) => (s.variant === "triple" ? s.r.poseTriple : s.r.pose);
const dur = (s: S, etage: number) => cran(s.base, Math.floor(etage / 2));

export const double = jeu<S, DoubleChoice, DoubleView, R>({
  rules: Rules, variants: ["classique", "triple"], seats: { min: 1, max: 40, fill: 5 },
  setup: (o, r, b) => ({ ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, main: drawTopics(o.topics, o.variant === "triple" ? 4 : 5, r), coffre: o.seats.map(() => 0), pile: o.seats.map(() => 0), pris: o.seats.map(() => []), hautes: o.seats.map(() => 0) }),
  check(s, i, raw) { const garde = oui(raw, "garde"), t = entier(raw, "sujet", 0, s.main.length - 1); if (garde && !s.pile[i]) throw new RuleError("rien-au-coffre"); if (!garde && s.pris[i]!.includes(t)) throw new RuleError("sujet-depense"); return { sujet: t, garde }; },
  demand: (s, i, c) => ({ topic: s.main[c.sujet]!.id, difficulty: dur(s, c.garde ? 0 : s.pris[i]!.length) }),
  bot(s, i, r) { const k = s.pris[i]!.length, garde = s.pile[i]! > 0 && r.next() < [0, 0.05, 0.25, 0.55, 0.7][clamp(k, 0, 4)]!, free = rang(s.main.length).filter((t) => garde || !s.pris[i]!.includes(t)); return { sujet: r.pick(free), garde }; },
  joue(s, coups, _r, ev) {
    const rentre = (i: number) => { ev.push({ k: "coffre", s: i, n: s.pile[i]! }); s.coffre[i]! += s.pile[i]!; s.pile[i] = 0; s.pris[i] = []; };
    for (const c of coups) {
      const i = c.s; if (c.c.garde) rentre(i);
      if (!c.ok) { ev.push({ k: s.pile[i] ? "pile-tombe" : "pose-ratee", s: i, n: s.pile[i]! }); s.pile[i] = 0; s.pris[i] = []; continue; }
      s.pile[i] = s.pile[i] ? s.pile[i]! * fois(s) : pose(s); s.pris[i]!.push(c.c.sujet); ev.push({ k: "double", s: i, n: s.pile[i]!, t: s.pris[i]!.length });
      if (s.pris[i]!.length === s.main.length) { s.hautes[i]!++; ev.push({ k: "pile-pleine", s: i, n: s.pile[i]! }); rentre(i); }
    }
  },
  bilan: (s) => bilan(s, { reason: "plateau", scores: s.coffre.map((c, i) => c + s.pile[i]!), exploit: (i) => s.hautes[i]! > 0 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, fois: fois(s), pose: pose(s), coffre: i === null ? 0 : s.coffre[i]!, pile: i === null ? 0 : s.pile[i]!, etage: i === null ? 0 : s.pris[i]!.length, etages: s.main.length, main: s.main.map((t, k) => ({ ...sujet(t), pris: i !== null && s.pris[i]!.includes(k) })), dur: [dur(s, i === null ? 0 : s.pris[i]!.length), s.base], joueurs: s.coffre.map((coffre, k) => ({ coffre, pile: s.pile[k]!, etage: s.pris[k]!.length })) }),
});
