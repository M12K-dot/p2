import type { Rng } from "../../rng";
import { bilan, entier, hasard, jeu, manches, paie, refDe, reg, retenir, z, type Socle } from "./commun";
import type { Defi } from "./defis";
import { plat } from "./paquet";

const Rules = z.object({ ...manches(7, 4), goal: reg(3, 80, 12), shortGoal: reg(3, 60, 8), pace: reg(2, 20, 5), calm: reg(5, 60, 12), few: reg(2, 4, 3) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; lampes: number[]; but: number }; type C = { lampe: number };
export type SignalView = { lampes: number[]; but: number; signaux: { condition: string; ask: string; subject: string; cartes: number }[] };
type Signal = { f: number; condition: string; ask: string; cartes: { t: string; oui: boolean; dit: string }[] };
const VRAI = /^(vrai|true)$/i, FAUX = /^(faux|false)$/i;

/** Autant de cartes qui vérifient la condition que d'autres : toucher tout, ou rien, ne fait jamais réussir. */
const moitieMoitie = (r: Rng, oui: Signal["cartes"], non: Signal["cartes"], max: number) => { const m = Math.min(oui.length, non.length, max); return r.shuffle([...r.shuffle(oui).slice(0, m), ...r.shuffle(non).slice(0, m)]); };
/** Signal 0 : une notion, ses exemples et ceux des autres. Signal 1 : des paires, justes ou mélangées. */
function signal(s: S, lampe: number): Signal {
  const r = hasard(s, "signal", lampe), F = s.paquet.feuilles, max = s.rules.few + (s.base === 3 ? 1 : 0), en = refDe(s, 0).generator.endsWith(".en.v1");
  if (lampe === 0) {
    const l = F.flatMap((x, f) => (x.tri ? x.tri.zones.flatMap((z, k) => { const oui = x.tri!.items.filter((i) => i.z === k).length, non = x.tri!.items.length - oui; return oui >= 2 && non >= 2 && !FAUX.test(z) ? [{ f, k, z, m: Math.min(oui, non, max), vf: VRAI.test(z) }] : []; }) : [])), vives = l.filter((x) => !x.vf), base = vives.length ? vives : l, neuves = base.filter((x) => !s.deja.includes(plat(x.z)));
    if (base.length) { const x = r.pick(neuves.length ? neuves : base), t = F[x.f]!.tri!, c = (i: { t: string; z: number }) => ({ t: i.t, oui: i.z === x.k, dit: `${i.t} → ${t.zones[i.z]!}` }); return { f: x.f, condition: x.z, ask: t.ask, cartes: moitieMoitie(r, t.items.filter((i) => i.z === x.k).map(c), t.items.filter((i) => i.z !== x.k).map(c), max) }; }
  }
  // les réponses fausses viennent de la même feuille, où l'exercice garantit qu'elles sont fausses
  const l = F.flatMap((x, f) => (x.paires.length >= 4 ? [f] : [])), f = l.length ? r.pick(l) : F.findIndex((x) => x.paires.length >= 3), courtes = r.shuffle(F[f]!.paires).sort((a, b) => Number(a.lu.length + a.carte.length > 90) - Number(b.lu.length + b.carte.length > 90)), m = Math.min(max, Math.floor(courtes.length / 2)), justes = courtes.slice(0, m), fausses = courtes.slice(m, 2 * m);
  const mele = fausses.map((p, i) => ({ t: `${p.lu} → ${(fausses.length > 1 ? fausses[(i + 1) % fausses.length]! : justes[0]!).carte}`, oui: false, dit: `${p.lu} → ${p.carte}` }));
  return { f, condition: en ? "The card is true" : "La carte dit vrai", ask: courtes[0]!.ctx ?? "", cartes: r.shuffle([...justes.map((p) => ({ t: `${p.lu} → ${p.carte}`, oui: true, dit: `${p.lu} → ${p.carte}` })), ...mele]) };
}

/** Le Signal : les cartes passent une à une ; on ne touche que celles qui vérifient la condition. */
export const signalMode = jeu<S, C, SignalView, R>({
  rules: Rules, variants: ["cadence", "souffle"], seats: { min: 1, max: 40, fill: 5 },
  cartes: () => ({ paires: 16, tris: 6 }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, lampes: o.seats.map(() => 0), but: o.short ? o.rules.shortGoal : o.rules.goal }),
  active: (s, i) => s.lampes[i]! < s.but,
  check: (_s, _i, raw) => ({ lampe: entier(raw, "lampe", 0, 1) }),
  defi(s, _i, c): Defi { const x = signal(s, c.lampe); return { forme: "signal", ref: refDe(s, x.f), n: x.cartes.length, ask: x.ask || null, regard: null, table: x.cartes.map((k) => k.t), lectures: [{ lu: x.condition, ctx: null }], attendu: x.cartes.map((k) => Number(k.oui)), pas: 1000 * (s.calme || s.variant === "souffle" ? s.rules.calm : s.rules.pace), correction: x.cartes.map((k) => k.dit), retenir: retenir(s, x.f) }; },
  bot: (_s, _i, r) => ({ lampe: r.int(0, 1) }),
  joue(s, coups, _r, ev) { for (const c of coups) if (c.ok) { const n = paie(Math.max(1, c.defi!.attendu.filter((x, k) => x === 1 && c.justes[k]).length), c); s.lampes[c.s] = Math.min(s.but, s.lampes[c.s]! + n); ev.push({ k: "allume", s: c.s, n, t: s.lampes[c.s]! }); if (s.lampes[c.s]! >= s.but) ev.push({ k: "phare", s: c.s }); } },
  finie: (s) => s.lampes.every((x) => x >= s.but),
  bilan: (s) => bilan(s, { reason: s.lampes.some((x) => x >= s.but) ? "phares" : "nuit", scores: s.lampes, won: (i) => s.lampes[i]! >= s.but, exploit: (i) => s.faits[i]! <= s.rounds - 2 }),
  view: (s) => ({ lampes: s.lampes, but: s.but, signaux: [0, 1].map((k) => { const x = signal(s, k); return { condition: x.condition, ask: x.ask, subject: refDe(s, x.f).subject, cartes: x.cartes.length }; }) }),
});
