/**
 * La Construction de ville (ensemble). Seize parcelles sur une île. Chaque matière donne son bâtiment : les
 * maths bâtissent la tour des mesures, l'histoire le musée. Une bonne réponse pose des pierres sur une
 * parcelle ; assez de pierres, et le bâtiment monte d'un étage. Deux bâtiments différents qui se touchent
 * s'embellissent. La ville doit atteindre le charme demandé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { voisines } from "./carte";
import { carnet, cent, charge, finCommune, mains, mieux, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const ConstructionRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(9).default(6), need: z.number().min(0.1).max(1.5).default(0.3), floors: z.int().min(1).max(4).default(3),
  level: z.int().min(1).max(6).default(2), pair: z.int().min(0).max(5).default(1), goal: z.number().min(0.5).max(5).default(2.1), view: z.int().min(1).max(4).default(2),
});
type R = z.infer<typeof ConstructionRules>;
export const BATIMENTS = 8, PARCELLES = 16, LIBRE = -1, ROCHER = -2;
/** Le bâtiment de chaque famille de matières : tour des mesures, observatoire, distillerie, serre, théâtre, porte des langues, musée, atelier. */
export function batimentDe(subject: string): number {
  const s = subject.toUpperCase(); const at = [/MATH/, /PHYS|PCT/, /CHEM|CHIM/, /SVT|BIO|SCIENCE|HEALTH|ENV/, /FREN|^FR|LIT|PHILO|READ|DICT/, /ENGL|ANGL|LANG|GERM|ESPA|SPAN|LATIN|ARAB/, /HIST|GEO|CIV|SOCIAL|ECM|CULT/, /INFO|COMP|ICT|ECO|TECH|ART|PRAC/].findIndex((x) => x.test(s));
  return at >= 0 ? at : [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % BATIMENTS;
}
export type Parcelle = { b: number; etages: number; pierres: number };
export type ConstructionState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; sol: Parcelle[]; belvedere: number; but: number; plans: { b: number; sujet: number }[]; sujets: Topic[]; seul: boolean; poses: number[] };
export type ConstructionChoice = { plan: number; at: number };
export type ConstructionView = { round: number; rounds: number; besoin: number; floors: number; level: number; pair: number; view: number; sujets: Sujet[]; plans: number[]; sol: Parcelle[]; belvedere: number; but: number; charme: number; /** Pour chaque plan, les parcelles où il peut aller. */ open: number[][]; mine: number | null };
const near = voisines(4, 4);
/** Le charme d'une ville : ses étages, ses voisinages variés, et le belvédère qui double ce qu'on y bâtit. */
export function charme(s: { r: Pick<R, "level" | "pair" | "view">; sol: readonly Parcelle[]; belvedere: number }): number {
  const up = (i: number) => s.sol[i]!.etages > 0; return sum(s.sol.map((p, i) => (up(i) ? p.etages * s.r.level * (i === s.belvedere ? s.r.view : 1) + sum(near[i]!.filter((j) => j > i && up(j) && s.sol[j]!.b !== p.b).map(() => s.r.pair)) : 0)));
}
const besoin = (s: ConstructionState) => charge(s.mains, s.r.need, 0.5), ou = (s: ConstructionState, b: number) => s.sol.flatMap((p, i) => (p.b === LIBRE || (p.b === b && p.etages < s.r.floors) ? [i] : []));
function planches(s: ConstructionState, r: Rng) {
  // plusieurs matières : une par plan ; une seule matière : ses chapitres se partagent les bâtiments
  const start = (s.round - 1) * 3; s.plans = [0, 1, 2].map((k) => { const i = (start + k) % s.sujets.length; return { sujet: i, b: s.seul ? (i * 3 + 1) % BATIMENTS : batimentDe(s.sujets[i]!.subject) }; });
  if (!s.plans.some((p) => ou(s, p.b).length)) s.plans[0]!.b = r.pick(s.sol.filter((p) => p.b >= 0 && p.etages < s.r.floors)).b;
}
export const construction: Engine<ConstructionState, ConstructionChoice, ConstructionView, R> = {
  rules: ConstructionRules, variants: ["plaine", "falaise"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, rocks = r.shuffle(Array.from({ length: PARCELLES }, (_, i) => i)).slice(0, o.variant === "falaise" ? 5 : 1), sol = Array.from({ length: PARCELLES }, (_, i): Parcelle => ({ b: rocks.includes(i) ? ROCHER : LIBRE, etages: 0, pierres: 0 }));
    const s: ConstructionState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, mains: mains(o), c: carnet(o.seats.length), sol, belvedere: [...r.shuffle([5, 6, 9, 10]), 0, 1, 2, 3, 4, 7].find((i) => !rocks.includes(i))!, but: 0, plans: [], sujets: drawTopics(o.topics, 15, r), seul: new Set(o.topics.map((t) => t.subject)).size < 3, poses: o.seats.map(() => 0) };
    s.but = Math.round(rounds * o.rules.goal * o.rules.level * (o.variant === "falaise" ? 0.94 : 1)); planches(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, _i, raw) { const plan = nombre(raw, "plan", 3), at = nombre(raw, "at", PARCELLES); if (!ou(s, s.plans[plan]!.b).includes(at)) throw new RuleError(s.sol[at]!.b === ROCHER ? "parcelle-rocher" : "parcelle-prise"); return { plan, at }; },
  demand: (s, _i, c) => ({ topic: s.sujets[s.plans[c.plan]!.sujet]!.id, difficulty: s.base }),
  bot(s, _i, r) {
    const opts = s.plans.flatMap((p, plan) => ou(s, p.b).map((at) => ({ plan, at, v: s.sol[at]!.pierres * 2 + (at === s.belvedere ? 1.5 : 0) + (s.sol[at]!.b >= 0 ? 0.8 : 0) + sum(near[at]!.map((j) => (s.sol[j]!.b >= 0 && s.sol[j]!.b !== p.b ? 0.9 : 0))) })));
    const b = mieux(opts, (x) => x.v, new Rng(s.round * 31 + 7)); return r.next() < 0.8 ? { plan: b.plan, at: b.at } : (({ plan, at }) => ({ plan, at }))(r.pick(opts));
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], need = besoin(s); noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m));
    for (let at = 0; at < PARCELLES; at++) {
      const here = ok.filter((m) => m.choice!.at === at); if (!here.length) continue; const p = s.sol[at]!, by = new Map<number, number>(); for (const m of here) { const b = s.plans[m.choice!.plan]!.b; by.set(b, (by.get(b) ?? 0) + val(m)); }
      const b = p.b >= 0 ? p.b : mieux([...by.keys()].sort((x, y) => x - y), (x) => by.get(x)!, r); p.b = b; p.pierres = cent(p.pierres + sum([...by.entries()].filter(([x]) => x === b).map(([, n]) => n)));
      for (const m of here) { s.poses[m.seat]!++; ev.push({ k: s.plans[m.choice!.plan]!.b === b ? "pierre" : "autre-plan", s: m.seat, t: at, n: b }); }
      while (p.pierres >= need && p.etages < s.r.floors) { p.pierres = cent(p.pierres - need); p.etages++; ev.push({ k: "etage", t: at, n: p.etages, o: b }); } if (p.etages >= s.r.floors) p.pierres = 0;
    }
    const now = charme(s); ev.push({ k: "charme", n: now });
    if (now >= s.but) return { state: s, events: ev, outcome: finCommune(s.c, true, "ville-belle", () => s.round < s.rounds) };
    if (s.round >= s.rounds || !s.sol.some((p) => p.b === LIBRE || (p.b >= 0 && p.etages < s.r.floors))) return { state: s, events: ev, outcome: finCommune(s.c, false, "ville-inachevee", () => false) };
    s.round++; planches(s, r); return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, besoin: besoin(s), floors: s.r.floors, level: s.r.level, pair: s.r.pair, view: s.r.view, sujets: sujets(s.plans.map((p) => s.sujets[p.sujet]!)), plans: s.plans.map((p) => p.b), sol: s.sol.map((p) => ({ ...p })), belvedere: s.belvedere, but: s.but, charme: charme(s), open: seat === null ? [[], [], []] : s.plans.map((p) => ou(s, p.b)), mine: seat }),
};
export const apportConstruction = (s: ConstructionState, i: number): Apport[] => { const top = s.sol.filter((p) => p.b >= 0).sort((a, b) => b.etages - a.etages || b.pierres - a.pierres)[i % 3] ?? s.sol.find((p) => p.b >= 0); return top ? [{ k: "chantier", i: top.b, n: s.c.justes[i]! }] : []; };
