/**
 * La Passe décisive. On joue par deux, et personne ne choisit sa propre question : c'est l'autre qui l'envoie.
 *
 * D'abord, chacun dit à son partenaire son sujet de frappe. Ensuite, à chaque échange, on répond à la passe
 * qu'on a reçue, et on prépare celle de l'autre : un sujet et une hauteur. Ma réponse est juste : la paire
 * marque ce que valait la passe reçue, et la mienne part. Ratée : rien ne part, et l'autre joue un ballon de
 * secours, normal, qui vaut un point. Une passe sur son sujet de frappe vaut un de plus. L'éclair ne se donne
 * qu'à un partenaire en rythme, qui vient de réussir.
 */
import { RuleError, type Topic } from "../moteur";
import { bilanCamps, cran, entier, jeu, part, suite, sujet, tire, z, type Socle, type Sujet } from "./commun";
import { VAUT_PASSE } from "./listes";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), secours: z.int().min(0).max(4).default(1), coeur: z.int().min(0).max(4).default(1) });
type R = z.infer<typeof Rules>;
type Balle = { topic: Topic; hauteur: 0 | 1 | 2; coeur: boolean; de: number };
type S = Socle & { r: R; offre: Topic[][]; coeur: number[]; menu: Topic[][]; recu: (Balle | null)[]; secours: Topic[]; rythme: boolean[]; points: number[]; pool: Topic[] };
export type PasseChoice = { coeur: number } | { sujet: number; hauteur: number };
type Paire = { points: number; sieges: number[] };
export type PasseView = { round: number; rounds: number; phase: "coeur" | "jeu"; autre: number | null; offre: Sujet[]; /** Le sujet de frappe de mon partenaire. */ sonCoeur: Sujet | null; monCoeur: Sujet | null; /** Les trois sujets que je peux lui envoyer. */ menu: (Sujet & { coeur: boolean })[]; recu: (Sujet & { hauteur: number | null; vaut: number; coeur: boolean }) | null; rythme: boolean; vaut: readonly number[]; /** La plus basse hauteur permise : filet haut, plus de passe facile. */ mini: 0 | 1; plus: number; paires: Paire[]; mienne: number | null };
const paire = (i: number) => Math.floor(i / 2), autre = (i: number) => i ^ 1;
const vaut = (s: S, i: number) => { const b = s.recu[i]; return b ? VAUT_PASSE[b.hauteur] + (b.coeur ? s.r.coeur : 0) : s.r.secours; };

export const passe = jeu<S, PasseChoice, PasseView, R>({
  rules: Rules, variants: ["classique", "filet-haut"], seats: { min: 2, max: 24, fill: 6 }, by: 2, room: (n) => Math.max(6, n + (n % 2)),
  camp: (_s, i) => paire(i), shares: (_s, a, b) => paire(a) === paire(b),
  setup(o, r, b) {
    const n = o.seats.length, pool = tire(o.topics, Math.max(6, o.topics.length), r);
    return { ...b, r: o.rules, rounds: 1 + (o.short ? o.rules.shortRounds : o.rules.rounds), pool, offre: suite(n).map(() => r.shuffle(pool).slice(0, 4)), coeur: suite(n).map(() => 0), menu: suite(n).map(() => r.shuffle(pool).slice(0, 3)), recu: suite(n).map(() => null), secours: suite(n).map(() => r.pick(pool)), rythme: suite(n).map(() => false), points: suite(Math.ceil(n / 2)).map(() => 0) };
  },
  check(s, i, raw) {
    if (s.round === 1) return { coeur: entier(raw, "coeur", 0, s.offre[i]!.length - 1) };
    const c = { sujet: entier(raw, "sujet", 0, s.menu[i]!.length - 1), hauteur: entier(raw, "hauteur", 0, 2) };
    if (c.hauteur === 2 && !s.rythme[autre(i)]) throw new RuleError("pas-en-rythme");
    if (s.variant === "filet-haut" && c.hauteur === 0) throw new RuleError("filet-haut");
    return c;
  },
  demand(s, i, c) { if ("coeur" in c) return null; const b = s.recu[i]; return b ? { topic: b.topic.id, difficulty: cran(Math.max(b.hauteur + 1, s.base - 1)) } : { topic: s.secours[i]!.id, difficulty: s.base }; },
  bot(s, i, r) {
    if (s.round === 1) return { coeur: r.int(0, s.offre[i]!.length - 1) };
    const a = autre(i), c = s.offre[a]?.[s.coeur[a]!], k = s.menu[i]!.findIndex((t) => t.id === c?.id), x = r.next(), h = s.rythme[a] && x < 0.4 ? 2 : x < 0.8 || s.variant === "filet-haut" ? 1 : 0;
    return { sujet: k >= 0 && r.next() < 0.85 ? k : r.int(0, s.menu[i]!.length - 1), hauteur: h };
  },
  joue(s, coups, _r, ev) {
    if (s.round === 1) { for (const c of coups) if ("coeur" in c.c) { s.coeur[c.s] = c.c.coeur; ev.push({ k: "coeur", s: c.s, x: s.offre[c.s]![c.c.coeur]!.subject, to: [c.s, autre(c.s)] }); } return; }
    const n = s.equipe.length, recu = suite(n).map((): Balle | null => null), rythme = suite(n).map(() => false);
    for (const c of coups) {
      if (!("sujet" in c.c)) continue;
      if (!c.ok) { ev.push({ k: "rate", s: c.s }); continue; }
      const v = vaut(s, c.s), a = autre(c.s); s.points[paire(c.s)]! += v; s.apport[c.s]! += part(v, c); rythme[c.s] = true; ev.push({ k: s.recu[c.s] ? "frappe" : "secours", s: c.s, n: v, t: paire(c.s) });
      if (a < n) { const t = s.menu[c.s]![c.c.sujet]!; recu[a] = { topic: t, hauteur: c.c.hauteur as 0 | 1 | 2, coeur: t.id === s.offre[a]![s.coeur[a]!]!.id, de: c.s }; ev.push({ k: "passe", s: c.s, o: a, n: c.c.hauteur, t: paire(c.s) }); }
    }
    s.recu = recu; s.rythme = rythme;
  },
  suite(s, r) {
    s.secours = s.secours.map(() => r.pick(s.pool));
    // le sujet de frappe du partenaire revient deux fois sur trois dans les sujets qu'on peut lui envoyer
    s.menu = s.menu.map((_, i) => { const c = s.offre[autre(i)]?.[s.coeur[autre(i)]!], l = r.shuffle(s.pool.filter((t) => t.id !== c?.id)).slice(0, 3); return c && r.next() < 0.67 ? r.shuffle([c, ...l.slice(0, 2)]) : l.length ? l : [r.pick(s.pool)]; });
  },
  bilan(s) { const camps = s.points.map((_, k) => [2 * k, 2 * k + 1].filter((i) => i < s.equipe.length)), haut = Math.max(1, Math.ceil(camps.length / 2)); return bilanCamps(s, { reason: "derniere-passe", camps, scores: s.points.map((p) => [p]), won: (rang, k) => rang <= haut && s.points[k]! > 0, exploit: (i) => s.points[paire(i)] === Math.max(...s.points) }); },
  view(s, i) {
    const a = i === null || autre(i) >= s.equipe.length ? null : autre(i), b = i === null ? null : s.recu[i]!, joue = s.round > 1;
    return { round: s.round, rounds: s.rounds, phase: joue ? "jeu" : "coeur", autre: a, offre: i === null || joue ? [] : s.offre[i]!.map(sujet), sonCoeur: joue && a !== null ? sujet(s.offre[a]![s.coeur[a]!]!) : null, monCoeur: joue && i !== null ? sujet(s.offre[i]![s.coeur[i]!]!) : null, menu: i === null || !joue ? [] : s.menu[i]!.map((t) => ({ ...sujet(t), coeur: a !== null && t.id === s.offre[a]![s.coeur[a]!]!.id })),
      recu: i === null || !joue ? null : b ? { ...sujet(b.topic), hauteur: b.hauteur, vaut: vaut(s, i), coeur: b.coeur } : { ...sujet(s.secours[i]!), hauteur: null, vaut: s.r.secours, coeur: false }, rythme: a !== null && s.rythme[a]!, vaut: VAUT_PASSE, mini: s.variant === "filet-haut" ? 1 : 0, plus: s.r.coeur, paires: s.points.map((points, k) => ({ points, sieges: [2 * k, 2 * k + 1].filter((x) => x < s.equipe.length) })), mienne: i === null ? null : paire(i) };
  },
});
