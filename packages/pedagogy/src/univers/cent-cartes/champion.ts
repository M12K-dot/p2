import { RuleError, field, ranked } from "../moteur";
import { bilan, defiToucher, entier, hasard, jeu, manches, paie, piocher, reg, z, type Socle } from "./commun";
import type { Defi } from "./defis";

const Rules = z.object({ ...manches(8, 5), cards: reg(4, 9, 8), shield: reg(1, 12, 2), crowd: reg(2, 40, 5), crown: reg(1, 20, 3), swift: reg(1, 20, 1), strong: reg(1, 20, 2), take: reg(0, 20, 2) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; champion: number; garde: number; plein: number; score: number[]; regnes: number[]; theme: string; themes: string[] };
type C = { theme: number } | { coup: "vif" | "fort" };
export type ChampionView = { champion: number; garde: number; plein: number; score: number[]; regnes: number[]; theme: string; themes: string[]; vif: number; fort: number; couronne: number };
const coupDe = (raw: unknown): "vif" | "fort" => { const x = field(raw, "coup"); if (x !== "vif" && x !== "fort") throw new RuleError("invalide"); return x; };
const matieres = (s: Socle) => [...new Set(s.paquet.feuilles.filter((f) => f.paires.length).map((f) => s.paquet.refs[f.src]!.subject))];
/** Les thèmes proposés au champion pour la manche suivante. */
const themes = (s: S) => hasard(s, "themes").shuffle(matieres(s)).slice(0, 3);

const comptes = (s: S) => (s.variant === "sacre" ? s.score.map((x, i) => x + (i === s.champion ? 3 : 0)) : s.score);
/** Le podium est un tiers de la salle. */
const tete = (s: S) => ranked(comptes(s));

/** Le Champion contre tous : un joueur porte la couronne, toute la salle use sa garde. Le plus vif des vainqueurs la prend. */
export const champion = jeu<S, C, ChampionView, R>({
  rules: Rules, variants: ["couronne", "sacre"], seats: { min: 1, max: 40, fill: 6 }, camp: (s, i) => (i === s.champion ? null : 0),
  cartes: ({ rules, short }) => ({ paires: 18 + 3 * (short ? rules.shortRounds : rules.rounds) }),
  setup(o, r, b) {
    const n = o.seats.length, plein = o.rules.shield + Math.floor(Math.max(0, n - 1) / o.rules.crowd), s = { ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, champion: r.int(0, n - 1), garde: plein, plein, score: o.seats.map(() => 0), regnes: o.seats.map(() => 0), theme: "", themes: [] as string[] };
    s.theme = r.pick(matieres(s)); s.themes = themes(s); return s;
  },
  check: (s, i, raw) => (i === s.champion ? { theme: entier(raw, "theme", 0, s.themes.length - 1) } : { coup: coupDe(raw) }),
  dur: (c) => ("coup" in c && c.coup === "vif" ? 0 : 1),
  defi(s, i, c): Defi {
    // la même lecture pour tous ; le champion et les coups forts en ont une de plus
    const r = hasard(s, "champion"), poses = piocher(s, r, s.rules.cards, 2, { max: 56, sujet: s.theme }); return defiToucher(s, r, poses, i === s.champion || ("coup" in c && c.coup === "fort") ? 2 : 1);
  },
  bot: (s, i, r) => (i === s.champion ? { theme: r.int(0, s.themes.length - 1) } : { coup: r.next() < s.skill[i]! - 0.2 ? "fort" : "vif" }),
  joue(s, coups, _r, ev) {
    const roi = coups.find((c) => c.s === s.champion), theme = roi && "theme" in roi.c ? s.themes[roi.c.theme] : undefined, bons = coups.filter((c) => c.s !== s.champion && c.ok && "coup" in c.c), un = s.champion;
    if (roi?.ok) { const n = paie(s.rules.crown, roi); s.score[un]! += n; s.garde = Math.min(s.plein, s.garde + 1); ev.push({ k: "tient", s: un, n }); }
    for (const c of bons) { const fort = "coup" in c.c && c.c.coup === "fort", n = paie(fort ? s.rules.strong : s.rules.swift, c); s.score[c.s]! += n; s.garde -= fort ? 2 : 1; ev.push({ k: "entame", s: c.s, n, t: fort ? 2 : 1 }); }
    s.regnes[un]!++;
    if (s.garde <= 0 && bons.length) {
      // posé : la couronne va à qui a le moins de points parmi ceux qui ont réussi, sinon au plus vif
      const l = [...bons].sort((a, b) => (s.calme ? s.score[a.s]! - s.score[b.s]! : a.ms - b.ms) || a.s - b.s)[0]!.s; s.champion = l; s.garde = s.plein; s.score[l]! += s.rules.take; ev.push({ k: "couronne", s: l, o: un, n: s.rules.take });
    } else s.garde = Math.max(1, s.garde);
    if (theme) s.theme = theme;
  },
  suite: (s) => { s.themes = themes(s); },
  bilan: (s) => bilan(s, { reason: "couronne", won: (i) => tete(s)[i]! <= Math.max(1, Math.floor(s.score.length / 3)), scores: comptes(s), exploit: (i) => i === s.champion }),
  view: (s) => ({ champion: s.champion, garde: s.garde, plein: s.plein, score: s.score, regnes: s.regnes, theme: s.theme, themes: s.themes, vif: s.rules.swift, fort: s.rules.strong, couronne: s.rules.crown }),
});
