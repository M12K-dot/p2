/**
 * Le Blocage. Au filet, un contre un. Il faut frapper, et deviner sur quelle matière l'autre va frapper.
 *
 * Chacun a trois cartes de matière, visibles des deux côtés : une forte à trois points, deux à deux points. Une
 * carte réussie se repose un échange : on sait donc ce que l'autre ne peut pas jouer. On choisit sa carte et la
 * matière qu'on attend en face, puis on répond. Réussi et pas deviné : l'attaque marque sa valeur. Réussi mais
 * deviné par un bloc réussi, lui aussi : le contre marque deux points, l'attaque rien.
 */
import { RuleError, type Topic } from "../moteur";
import { bilanMatch, cran, entier, face, jeu, part, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(5).max(18).default(11), shortRounds: z.int().min(4).max(10).default(7), forte: z.int().min(2).max(6).default(3), simple: z.int().min(1).max(4).default(2), contre: z.int().min(1).max(6).default(2) });
type R = z.infer<typeof Rules>;
type Carte = { topic: Topic; repos: number };
type S = Socle & { r: R; mains: Carte[][]; score: Score; contres: number[]; derniers: (number | null)[] };
export type BlocageChoice = { carte: number; bloc: number };
type CarteVue = Sujet & { repos: boolean; vaut: number; derniere: boolean };
export type BlocageView = { round: number; rounds: number; score: Score; face: number | null; main: CarteVue[]; sienne: CarteVue[]; contre: number; contres: number[] };
const vaut = (s: S, k: number) => (k === 0 ? s.r.forte : s.r.simple);

export const blocage = jeu<S, BlocageChoice, BlocageView, R>({
  rules: Rules, variants: ["classique", "quatre-cartes"], seats: { min: 2, max: 24, fill: 6 }, teams: 2,
  setup(o, r, b) { const n = o.variant === "quatre-cartes" ? 4 : 3; return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, mains: o.seats.map(() => tire(o.topics, n, r).map((topic) => ({ topic, repos: 0 }))), score: [0, 0], contres: o.seats.map(() => 0), derniers: o.seats.map(() => null) }; },
  check(s, i, raw) {
    const k = entier(raw, "carte", 0, s.mains[i]!.length - 1), f = face(s, i), l = f === null ? s.mains[i]! : s.mains[f]!, bloc = entier(raw, "bloc", 0, l.length - 1);
    if (s.mains[i]![k]!.repos > 0) throw new RuleError("carte-au-repos");
    if (f !== null && l[bloc]!.repos > 0) throw new RuleError("il-se-repose");
    return { carte: k, bloc };
  },
  demand: (s, i, c) => ({ topic: s.mains[i]![c.carte]!.topic.id, difficulty: cran(s.base, c.carte === 0 ? 1 : 0) }),
  bot(s, i, r) { const f = face(s, i), libre = (l: Carte[]) => suite(l.length).filter((k) => !l[k]!.repos), pioche = (l: number[]) => (l.includes(0) && r.next() < 0.4 ? 0 : r.pick(l)); return { carte: pioche(libre(s.mains[i]!)), bloc: pioche(libre(f === null ? s.mains[i]! : s.mains[f]!)) }; },
  joue(s, coups, _r, ev) {
    const par = new Map(coups.map((c) => [c.s, c])), avant = s.mains.map((l) => l.map((x) => x.repos));
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s });
    for (const c of coups) {
      if (!c.ok) continue;
      const f = face(s, c.s), d = f === null ? undefined : par.get(f), t = s.equipe[c.s]! as 0 | 1, x = s.mains[c.s]![c.c.carte]!.topic.subject;
      // le bloc ne vise que son vis-à-vis : à nombre impair, celui qui n'est gardé par personne frappe libre
      if (d?.ok && face(s, f!) === c.s && d.c.bloc === c.c.carte) { s.score[1 - t]! += s.r.contre; s.contres[f!]!++; s.apport[f!]! += 10 * s.r.contre; s.apport[c.s]! += part(1, c); ev.push({ k: "contre", s: f!, o: c.s, x, n: s.r.contre }); }
      else { const n = vaut(s, c.c.carte); s.score[t] += n; s.apport[c.s]! += part(n, c); ev.push({ k: c.c.carte === 0 ? "frappe-forte" : "frappe", s: c.s, x, n, ...(f === null ? {} : { o: f }) }); }
    }
    s.mains.forEach((l, i) => { const c = par.get(i), k = c?.ok ? c.c.carte : null; s.derniers[i] = k; l.forEach((x, q) => { x.repos = q === k ? 1 : Math.max(0, avant[i]![q]! - 1); }); });
  },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.contres[i]! >= 2 }),
  view(s, i) {
    const f = i === null ? null : face(s, i), vue = (l: Carte[], q: number): CarteVue[] => l.map((x, k) => ({ ...sujet(x.topic), repos: x.repos > 0, vaut: vaut(s, k), derniere: s.derniers[q] === k }));
    return { round: s.round, rounds: s.rounds, score: [...s.score], face: f, main: i === null ? [] : vue(s.mains[i]!, i), sienne: f === null ? (i === null ? [] : vue(s.mains[i]!, i)) : vue(s.mains[f]!, f), contre: s.r.contre, contres: [...s.contres] };
  },
});
