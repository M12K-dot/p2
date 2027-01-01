import { RuleError } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, defiToucher, entier, hasard, jeu, manches, paie, piocher, rang, reg, z, type Socle } from "./commun";
import type { Defi } from "./defis";
import { clePose, type Pose } from "./paquet";

export const ETENDARDS = 3, MAIN = 3;
/** Une carte en main. `su` : combien de fois elle a déjà réussi ; elle frappe plus fort à chaque fois. */
type Arme = { carte: Pose; force: number; su: number };
const Rules = z.object({ ...manches(9, 6), cloth: reg(2, 40, 6), shortCloth: reg(2, 40, 4), learn: reg(0, 6, 1), known: reg(1, 5, 3), cards: reg(4, 9, 6), ally: reg(20, 100, 60) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; equipe: number[]; main: Arme[][]; etendards: [number[], number[]]; plein: number; coups: number[] }; type C = { carte: number; cible: number };
export type BatailleView = { equipe: number[]; etendards: [number[], number[]]; plein: number; coups: number[]; main: { lu: string; ctx: string | null; force: number; su: number; subject: string }[]; monCamp: number };
const arme = (carte: Pose, r: Rng): Arme => ({ carte, force: r.int(2, 4), su: 0 });
const puissance = (s: S, a: Arme) => a.force + a.su * s.rules.learn;

/** La Bataille des cartes : chaque carte qu'on sait part à l'assaut d'un étendard, et revient plus forte. */
export const bataille = jeu<S, C, BatailleView, R>({
  rules: Rules, variants: ["assaut", "apprentissage"], seats: { min: 1, max: 40, fill: 6 }, teams: 2,
  cartes: ({ rules, short, seats }) => ({ paires: Math.min(90, 12 + MAIN * seats + (short ? rules.shortRounds : rules.rounds)) }),
  setup(o, r, b) {
    const s = { ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds }, vues = new Set<string>(), camp = o.seats.filter((x) => x.team === 0).length;
    const main = o.seats.map(() => { const l = piocher(s, r, MAIN, MAIN, { deja: vues, max: 60 }); l.forEach((x) => vues.add(clePose(x))); return l.map((x) => arme(x, r)); });
    const plein = Math.max(3, Math.round((o.short ? o.rules.shortCloth : o.rules.cloth) * Math.max(1, camp) * 0.8)); return { ...s, equipe: o.seats.map((x) => x.team), main, etendards: [rang(ETENDARDS).map(() => plein), rang(ETENDARDS).map(() => plein)], plein, coups: o.seats.map(() => 0) };
  },
  check(s, i, raw) { const carte = entier(raw, "carte", 0, Math.max(0, s.main[i]!.length - 1)), cible = entier(raw, "cible", 0, ETENDARDS - 1); if (s.etendards[1 - s.equipe[i]! as 0 | 1]![cible]! <= 0) throw new RuleError("etendard-tombe"); return { carte, cible }; },
  defi(s, i, c): Defi { const r = hasard(s, "bataille", i, c.carte), x = s.main[i]![c.carte]!.carte; return defiToucher(s, r, piocher(s, r, s.rules.cards, 1, { cibles: [x], max: 60 }), 1); },
  bot(s, i, r) { const en = s.etendards[1 - s.equipe[i]! as 0 | 1]!, debout = rang(ETENDARDS).filter((k) => en[k]! > 0), bas = Math.min(...debout.map((k) => en[k]!)), m = s.main[i]!; return { carte: r.next() < 0.6 ? m.reduce((a, x, k) => (puissance(s, x) > puissance(s, m[a]!) ? k : a), 0) : r.int(0, m.length - 1), cible: r.next() < 0.65 ? debout.find((k) => en[k] === bas)! : r.pick(debout) }; },
  joue(s, coups, r, ev) {
    const avant: [number[], number[]] = [[...s.etendards[0]], [...s.etendards[1]]];
    for (const c of coups) if (c.ok) {
      const a = s.main[c.s]![c.c.carte]!, en = s.etendards[1 - s.equipe[c.s]! as 0 | 1]!, n = Math.max(1, Math.round(paie(puissance(s, a), c) * (s.bots[c.s] ? s.rules.ally / 100 : 1)));
      en[c.c.cible] = Math.max(0, en[c.c.cible]! - n); s.coups[c.s]! += n; a.su++; ev.push({ k: "assaut", s: c.s, n, t: c.c.cible, o: a.su, x: c.defi!.correction[0]! });
      // une carte bien sue quitte la main : une nouvelle à apprendre la remplace
      if (a.su >= (s.variant === "apprentissage" ? s.rules.known + 1 : s.rules.known)) { const autres = s.main[c.s]!.filter((x) => x !== a).map((x) => x.carte), [neuve] = piocher(s, r, 1, 1, { max: 60, sauf: [...autres, a.carte] }); if (neuve) { s.main[c.s]![c.c.carte] = arme(neuve, r); ev.push({ k: "sue", s: c.s }); } }
    }
    for (const e of [0, 1] as const) s.etendards[e].forEach((x, k) => { if (x <= 0 && avant[e][k]! > 0) ev.push({ k: "etendard", o: e, t: k }); });
  },
  finie: (s) => s.etendards.some((l) => l.every((x) => x <= 0)),
  bilan(s) {
    const reste = s.etendards.map((l) => l.reduce((a, b) => a + b, 0) + l.filter((x) => x > 0).length * 1000), gagne = reste[0] === reste[1] ? null : reste[0]! > reste[1]! ? 0 : 1;
    return bilan(s, { reason: s.etendards.some((l) => l.every((x) => x <= 0)) ? "etendards" : gagne === null ? "egalite" : "debout", scores: s.coups, won: (i) => gagne === null || s.equipe[i] === gagne, exploit: (i) => s.etendards[s.equipe[i]! as 0 | 1]!.every((x) => x > 0) });
  },
  view: (s, i) => ({ equipe: s.equipe, etendards: s.etendards, plein: s.plein, coups: s.coups, monCamp: i === null ? 0 : s.equipe[i]!, main: i === null ? [] : s.main[i]!.map((a) => ({ lu: a.carte.lu, ctx: a.carte.ctx, force: puissance(s, a), su: a.su, subject: s.paquet.refs[s.paquet.feuilles[a.carte.f]!.src]!.subject })) }),
});
