import { bilan, defiToucher, entier, hasard, jeu, justesDe, manches, paie, piocher, reg, regarde, z, type Socle } from "./commun";
import type { Defi } from "./defis";

/** Aucun effet ne nuit à quelqu'un : chacun change la façon de jouer, ou ce qu'une réussite rapporte. */
export const EFFETS = ["double", "miroir", "brume", "foule", "etoile", "eclaircie", "cadeau"] as const;
export type Effet = (typeof EFFETS)[number];
const Rules = z.object({ ...manches(7, 4), base: reg(1, 20, 3), hard: reg(0, 20, 2), gift: reg(0, 10, 1) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; score: number[]; derniers: Effet[] }; type C = { dos: number };
export type SurpriseView = { score: number[]; /** Les trois effets de la manche d'avant, pour qu'on voie ce qu'on a laissé. */ derniers: Effet[]; base: number };
/** Les trois dos de la manche, les mêmes pour tous. Ils restent sur le serveur tant qu'on n'a pas choisi. */
const dos = (s: S): Effet[] => hasard(s, "effets").shuffle(EFFETS.filter((x) => s.variant !== "douce" || (x !== "brume" && x !== "foule"))).slice(0, 3);
const gain = (s: S, x: Effet) => s.rules.base * (x === "double" ? 2 : 1) + (x === "miroir" || x === "brume" || x === "foule" ? s.rules.hard : 0);

/** La Carte surprise : on retourne un dos sans savoir, et son effet change la manche. */
export const surprise = jeu<S, C, SurpriseView, R>({
  rules: Rules, variants: ["marche", "douce"], seats: { min: 1, max: 40, fill: 6 },
  cartes: ({ rules, short }) => ({ paires: 18 + 2 * (short ? rules.shortRounds : rules.rounds) }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, score: o.seats.map(() => 0), derniers: [] }),
  check: (_s, _i, raw) => ({ dos: entier(raw, "dos", 0, 2) }),
  defi(s, _i, c): Defi {
    const x = dos(s)[c.dos]!, r = hasard(s, "surprise", c.dos), n = x === "foule" ? 10 : x === "eclaircie" ? 3 : 6, k = x === "etoile" ? 2 : 1, poses = piocher(s, r, n, k, { max: n > 9 ? 42 : 60 }), d = defiToucher(s, r, poses, k);
    if (x === "miroir") { const t = d.table.map((a) => poses.find((p) => p.carte === a)!.lu); return { ...d, effet: x, table: t, lectures: [{ lu: poses[0]!.carte, ctx: null }] }; }
    if (x === "brume") return { ...d, effet: x, regard: { cartes: d.table, ms: regarde(s, 7) }, table: d.table.map(() => "") };
    return { ...d, effet: x };
  },
  bot: (_s, _i, r) => ({ dos: r.int(0, 2) }),
  joue(s, coups, _r, ev) {
    const l = dos(s), avant = [...s.score];
    for (const c of coups) if (c.ok) {
      const x = l[c.c.dos]!, n = paie(gain(s, x) * (x === "etoile" ? justesDe(c) : 1), c); s.score[c.s]! += n; ev.push({ k: "surprise", s: c.s, n, x });
      // un cadeau : celui qui réussit donne aussi quelque chose au dernier, sans rien perdre
      if (x === "cadeau" && avant.length > 1) { const bas = Math.min(...avant.filter((_, i) => i !== c.s)), a = avant.findIndex((y, i) => i !== c.s && y === bas); s.score[a]! += s.rules.gift; ev.push({ k: "cadeau", s: c.s, o: a, n: s.rules.gift }); }
    }
    s.derniers = l;
  },
  bilan: (s) => bilan(s, { reason: "total", scores: s.score }),
  view: (s) => ({ score: s.score, derniers: s.derniers, base: s.rules.base }),
});
