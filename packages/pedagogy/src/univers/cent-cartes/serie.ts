import { ranked } from "../moteur";
import { bilan, entier, hasard, jeu, justesDe, manches, moitie, paie, rang, refDe, reg, retenir, z, type Socle } from "./commun";
import type { Defi } from "./defis";
import { plat } from "./paquet";

const Rules = z.object({ ...manches(7, 5), share: reg(10, 100, 50), pupil: reg(1, 6, 2), ally: reg(1, 6, 1) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; murs: number[]; but: number; apport: number[] }; type C = { mur: number };
export type SerieView = { murs: number[]; but: number; apport: number[]; series: { ask: string; subject: string; cartes: number; trous: number }[] };
export const MURS = 3;
/** La série d'un mur pour cette manche, et ses trous. */
function serie(s: S, mur: number) {
  const r = hasard(s, "serie", mur), l = s.paquet.feuilles.flatMap((x, f) => (x.suite ? [{ f, ...x.suite }] : [])), ordre = hasard({ ...s, round: 0 }, "ordre").shuffle(l), x = ordre[((s.round - 1) * MURS + mur) % ordre.length]!, n = x.items.length;
  // la première carte reste souvent posée : elle donne le départ
  const trous = new Set(r.shuffle(rang(n).slice(n > 4 ? 1 : 0)).slice(0, Math.min(n > 5 ? 3 : 2, n - 2))), autres = l.filter((y) => y.f !== x.f && refDe(s, y.f).chapterId !== refDe(s, x.f).chapterId).flatMap((y) => y.items).filter((t) => t.length <= 60 && !x.items.some((u) => plat(u) === plat(t)));
  return { ...x, trous, intrus: s.base > 1 && autres.length ? [r.pick(autres)] : [] };
}

/** La Série incomplète : toute la salle complète trois frises avant la fin. On gagne ou on perd ensemble. */
export const serieMode = jeu<S, C, SerieView, R>({
  rules: Rules, variants: ["frises", "une-frise"], seats: { min: 1, max: 40, fill: 4 }, camp: () => 0, shares: () => true,
  cartes: ({ rules, short }) => ({ paires: 8, suites: Math.min(18, MURS * (short ? rules.shortRounds : rules.rounds)) }),
  setup(o, _r, b) { const eleves = o.seats.filter((x) => !x.bot).length, force = eleves * o.rules.pupil + (o.seats.length - eleves) * o.rules.ally, rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { ...b, rules: o.rules, rounds, murs: Array.from({ length: MURS }, () => 0), but: Math.max(3, Math.round((force * rounds * 2.2 * o.rules.share) / 100 / MURS)), apport: o.seats.map(() => 0) }; },
  check: (s, _i, raw) => ({ mur: s.variant === "une-frise" ? s.murs.findIndex((x) => x < s.but) : entier(raw, "mur", 0, MURS - 1) }),
  defi(s, _i, c): Defi {
    const x = serie(s, c.mur), manque = [...x.trous].sort((a, b) => a - b).map((k) => x.items[k]!), table = hasard(s, "cartes", c.mur).shuffle([...manque, ...x.intrus]);
    return { forme: "trous", ref: refDe(s, x.f), n: manque.length, ask: x.ask, regard: null, table, lectures: [], rangee: x.items.map((t, k) => (x.trous.has(k) ? null : t)), attendu: manque.map((t) => table.indexOf(t)), correction: x.items.map((t, k) => `${k + 1}. ${t}`), retenir: retenir(s, x.f) };
  },
  // un guerrier va au mur le moins avancé ; son choix se voit, pour que les élèves se répartissent
  bot: (s, i, r) => { const ouverts = rang(MURS).filter((k) => s.murs[k]! < s.but); return { mur: s.variant === "une-frise" ? ouverts[0]! : r.next() < 0.3 ? r.pick(ouverts) : ouverts[i % ouverts.length]! }; },
  joue(s, coups, _r, ev) {
    for (const c of coups) if (c.ok) {
      const n = paie(justesDe(c) * (s.bots[c.s] ? s.rules.ally : s.rules.pupil), c); let k = c.c.mur, trop = n; s.apport[c.s]! += n; ev.push({ k: "pose", s: c.s, n, t: k });
      // ce qui dépasse une frise finie commence la suivante : aucune carte juste n'est perdue
      while (trop > 0 && k >= 0) { const met = Math.min(trop, s.but - s.murs[k]!); s.murs[k]! += met; trop -= met; k = s.murs.findIndex((x) => x < s.but); }
    }
    s.murs.forEach((x, k) => { if (x >= s.but && coups.some((c) => c.ok && c.c.mur === k)) ev.push({ k: "frise-finie", t: k }); });
  },
  finie: (s) => s.murs.every((x) => x >= s.but),
  bilan: (s) => { const ok = s.murs.every((x) => x >= s.but); return bilan(s, { reason: ok ? "frises" : "frises-perdues", scores: s.apport, won: () => ok, exploit: (i) => ok && ranked(s.apport)[i]! <= moitie(s.apport.length) }); },
  view: (s) => ({ murs: s.murs, but: s.but, apport: s.apport, series: rang(MURS).map((k) => { const x = serie(s, k); return { ask: x.ask, subject: refDe(s, x.f).subject, cartes: x.items.length, trous: x.trous.size }; }) }),
});
