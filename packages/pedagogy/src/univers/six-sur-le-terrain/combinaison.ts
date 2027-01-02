/**
 * La Combinaison. Trois gestes à enchaîner, dans l'ordre qu'on veut, et l'ordre fait la valeur (voir `etapes`).
 *
 * À chaque échange, on prend un geste de sa main et on répond à sa question. Réussi, il s'ajoute à la suite ;
 * raté, la suite attend, intacte. Au troisième geste, la combinaison part et l'équipe marque sa valeur. En face,
 * on apprend vite : la même suite jouée une deuxième fois par l'équipe ne vaut plus que la moitié. Deux
 * équipiers qui réussissent le même geste au même échange font écho : un point de plus.
 */
import { RuleError, type Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, part, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";
import { GESTES, valeur } from "./listes";

const Rules = z.object({ rounds: z.int().min(5).max(18).default(12), shortRounds: z.int().min(4).max(12).default(8), echo: z.int().min(0).max(5).default(1), connue: z.number().min(0).max(1).default(0.5) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; sujets: Topic[]; pool: Topic[]; chaine: number[][]; jouees: [string[], string[]]; score: Score; faites: number[] };
export type CombinaisonChoice = { geste: number };
export type CombinaisonView = { round: number; rounds: number; score: Score; gestes: Sujet[]; chaine: number[]; chaines: number[][]; /** Suites déjà jouées par chaque équipe, geste par geste. */ jouees: [number[][], number[][]]; part: number; echo: number; difficile: number };
/** Ce que garde une suite déjà vue. */
const connue = (s: S) => (s.variant === "sans-repeter" ? 0 : s.r.connue);
const nu = (c: string) => [...c].map(Number);

export const combinaison = jeu<S, CombinaisonChoice, CombinaisonView, R>({
  rules: Rules, variants: ["classique", "sans-repeter"], seats: { min: 2, max: 24, fill: 6 }, teams: 2,
  setup(o, r, b) { const pool = tire(o.topics, Math.max(5, o.topics.length), r); return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pool, sujets: pool.slice(0, 5), chaine: o.seats.map(() => []), jouees: [[], []], score: [0, 0], faites: o.seats.map(() => 0) }; },
  check(s, i, raw) { const g = entier(raw, "geste", 0, GESTES.length - 1); if (s.chaine[i]!.includes(g)) throw new RuleError("geste-deja-fait"); return { geste: g }; },
  demand: (s, _i, c) => ({ topic: s.sujets[c.geste]!.id, difficulty: cran(s.base, c.geste === 4 ? 1 : 0) }),
  bot(s, i, r) {
    const l = s.chaine[i]!, t = s.equipe[i]!, reste = suite(5).filter((g) => !l.includes(g)), notes = reste.map((g) => { let m = 0; const a = [...l, g]; if (a.length === 3) m = note(a); else for (const h of suite(5)) { if (a.includes(h)) continue; if (a.length === 2) m = Math.max(m, note([...a, h])); else for (const k of suite(5)) if (!a.includes(k) && k !== h) m = Math.max(m, note([...a, h, k])); } return m + r.next() * 5; });
    function note(x: number[]) { return valeur(x) * (s.jouees[t as 0 | 1].includes(x.join("")) ? connue(s) : 1); }
    return { geste: reste[notes.indexOf(Math.max(...notes))]! };
  },
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  joue(s, coups, _r, ev) {
    for (const c of coups) { if (!c.ok) ev.push({ k: "rate", s: c.s, t: c.c.geste }); }
    const bons = coups.filter((c) => c.ok);
    for (const c of bons) { s.chaine[c.s]!.push(c.c.geste); s.apport[c.s]! += part(1, c); ev.push({ k: "geste", s: c.s, t: c.c.geste, n: s.chaine[c.s]!.length }); }
    for (const t of [0, 1] as const) for (const g of suite(5)) { const l = bons.filter((c) => c.c.geste === g && s.equipe[c.s] === t); if (l.length >= 2 && s.r.echo) { s.score[t] += s.r.echo; for (const c of l) s.apport[c.s]! += 5; ev.push({ k: "echo", s: l[0]!.s, o: l[1]!.s, t, n: s.r.echo }); } }
    // toutes les suites de l'échange partent ensemble : deux équipiers peuvent finir la même à la fois
    const avant = s.jouees.map((l) => [...l]);
    for (const c of bons) { const l = s.chaine[c.s]!, t = s.equipe[c.s]! as 0 | 1, x = l.join(""); if (l.length < 3) continue; const vue = avant[t]!.includes(x), n = Math.ceil(valeur(l) * (vue ? connue(s) : 1)); s.score[t] += n; s.apport[c.s]! += part(n, c); s.faites[c.s]!++; if (!s.jouees[t].includes(x)) s.jouees[t].push(x); s.chaine[c.s] = []; ev.push({ k: vue ? "combi-lue" : "combi", s: c.s, t, n, x }); }
    if (s.round >= s.rounds) s.chaine.forEach((l, i) => { if (l.length) { const t = s.equipe[i]! as 0 | 1; s.score[t] += l.length; ev.push({ k: "reste", s: i, t, n: l.length }); } });
  },
  suite(s, r) { if (s.round % 4 === 1) s.sujets = tire(s.pool, 5, r); },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.faites[i]! >= (s.rounds >= 10 ? 3 : 2) }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, score: [...s.score], gestes: s.sujets.map(sujet), chaine: i === null ? [] : [...s.chaine[i]!], chaines: s.chaine.map((l) => [...l]), jouees: [s.jouees[0].map(nu), s.jouees[1].map(nu)], part: connue(s), echo: s.r.echo, difficile: 4 }),
});
