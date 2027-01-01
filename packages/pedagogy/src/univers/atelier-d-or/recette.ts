/**
 * La Recette secrète. Une vraie méthode du cours, en désordre, et pour chaque étape une dose de feu de 1 à 3. Il faut
 * retrouver l'ordre ET les doses. On propose une recette entière ; une bonne réponse la fait goûter au maître, qui dit
 * combien d'étapes sont à leur place et combien de doses sont justes. L'ordre se sait, les doses se déduisent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, sum, type Engine, type Ev } from "../moteur";
import { lit, mains, seuil, stockDe, type Main } from "./etabli";
import { DOSES } from "./listes";
import type { Stock } from "./matiere";

export const RecetteRules = z.object({ tries: z.int().min(4).max(12).default(7), shortTries: z.int().min(3).max(10).default(6), steps: z.int().min(4).max(6).default(5), found: z.int().min(0).max(60).default(16), early: z.int().min(0).max(10).default(3) });
type R = z.infer<typeof RecetteRules>;
type Gout = { ordre: number[]; doses: number[]; place: number; justes: number };
export type RecetteState = { r: R; variant: string; base: Difficulty; stock: Stock; /** Étapes montrées : leur rang dans la méthode. */ etapes: number[]; doses: number[]; round: number; rounds: number; seats: (Main & { gouts: Gout[]; trouve: number | null })[]; over: boolean };
export type RecetteChoice = { ordre: number[]; doses: number[] };
export type RecetteView = { ask: string; subject: string; notion: string; etapes: string[]; mesures: number; round: number; rounds: number; gouts: Gout[]; trouve: number | null; etablis: { gouts: number; place: number; justes: number; trouve: boolean }[]; recette: { ordre: number[]; doses: number[] } | null };
/** `ordre[i]` : l'étape mise en i-ème. `doses[e]` : feu de l'étape e. */
const vrai = (s: RecetteState) => s.etapes.map((_, i) => i).sort((a, b) => s.etapes[a]! - s.etapes[b]!);
export const goute = (s: RecetteState, c: RecetteChoice): Pick<Gout, "place" | "justes"> => { const v = vrai(s); return { place: c.ordre.filter((x, i) => x === v[i]).length, justes: c.doses.filter((d, i) => d === s.doses[i]).length }; };
/** Doses encore possibles, vu ce qu'on a goûté et le total de mesures. */
export function possibles(n: number, total: number, gouts: readonly Pick<Gout, "doses" | "justes">[]): number[][] { let out: number[][] = [[]]; for (let i = 0; i < n; i++) out = out.flatMap((x) => [1, 2, 3].map((d) => [...x, d])); return out.filter((x) => sum(x) === total && gouts.every((g) => g.doses.filter((d, i) => d === x[i]).length === g.justes)); }

export const recette: Engine<RecetteState, RecetteChoice, RecetteView, R> = {
  rules: RecetteRules, variants: ["classique", "sans-balance"], seats: { min: 1, max: 12, fill: 3 }, teams: 0,
  stock: () => ({ notions: 1, faits: 1, methodes: 1 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), m = r.pick(stock.methodes), k = Math.min(m.steps.length, o.short ? 4 : o.rules.steps), keep = r.shuffle(m.steps.map((_, i) => i)).slice(0, k); let doses: number[]; do doses = keep.map(() => r.int(1, DOSES)); while (new Set(doses).size < 2);
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock: { ...stock, methodes: [m] }, etapes: keep, doses, round: 1, rounds: o.short ? o.rules.shortTries : o.rules.tries, seats: mains(o).map((x) => ({ ...x, gouts: [], trouve: null })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.seats[i]!.trouve === null,
  check(s, _i, raw) {
    const n = s.etapes.length, o = field(raw, "ordre"), d = field(raw, "doses"); if (!Array.isArray(o) || o.length !== n || !Array.isArray(d) || d.length !== n) throw new RuleError("cases-vides");
    const ordre = o.map((x: unknown) => asIndex(x, n)), doses = d.map((x: unknown) => asIndex(typeof x === "number" ? x - 1 : x, DOSES) + 1); if (new Set(ordre).size !== n) throw new RuleError("cases-vides"); return { ordre, doses };
  },
  demand: (s) => ({ topic: s.stock.notions[s.stock.methodes[0]!.n]!.topic, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.seats[i]!, v = vrai(s), last = me.gouts.find((g) => g.place === v.length), ordre = last ? last.ordre : [...v]; if (!last && !lit(me, r)) { const k = r.int(0, v.length - 2); [ordre[k], ordre[k + 1]] = [ordre[k + 1]!, ordre[k]!]; }
    const all = possibles(v.length, sum(s.doses), me.gouts); return { ordre, doses: me.skill > 0.4 || r.next() < 0.7 ? r.pick(all) : v.map(() => r.int(1, DOSES)) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], n = s.etapes.length;
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "feu-eteint", s: m.seat, to: [m.seat] }); continue; }
      const g = goute(s, c); me.gouts.push({ ...c, ...g }); if (g.place === n && g.justes === n) { me.trouve = s.round; ev.push({ k: "recette-trouvee", s: m.seat }); } else ev.push({ k: "mijote", s: m.seat }, { k: "gout", s: m.seat, n: g.place, t: g.justes, to: [m.seat] });
    }
    if (s.round < s.rounds && s.seats.some((x) => x.trouve === null)) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; const best = (x: (typeof s.seats)[number]) => Math.max(0, ...x.gouts.map((g) => g.place + g.justes)), pts = s.seats.map((x) => (x.trouve !== null ? 2 * n + s.r.found + (s.rounds - x.trouve) * s.r.early : best(x)));
    return { state: s, events: ev, outcome: seuil(pts, s.seats.map((x) => x.trouve !== null), "recette-trouvee", "recette-gardee", (i) => 1 + Number(s.seats[i]!.gouts.length <= 5) + Number(s.seats[i]!.gouts.length <= 3)) };
  },
  view(s, seat) {
    const m = s.stock.methodes[0]!, n = s.stock.notions[m.n]!, me = seat === null ? null : s.seats[seat]!, best = (x: (typeof s.seats)[number], k: "place" | "justes") => Math.max(0, ...x.gouts.map((g) => g[k]));
    return { ask: m.ask, subject: n.subject, notion: n.label, etapes: s.etapes.map((i) => m.steps[i]!), mesures: s.variant === "sans-balance" && !s.over ? 0 : sum(s.doses), round: s.round, rounds: s.rounds, gouts: clone(me?.gouts ?? []), trouve: me?.trouve ?? null, etablis: s.seats.map((x) => ({ gouts: x.gouts.length, place: best(x, "place"), justes: best(x, "justes"), trouve: x.trouve !== null })), recette: s.over || me?.trouve != null ? { ordre: vrai(s), doses: [...s.doses] } : null };
  },
};
