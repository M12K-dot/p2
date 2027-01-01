/**
 * La Renaissance (construction, coopératif). Partir de rien et rallumer un premier savoir.
 *
 * Il reste une braise. À chaque manche on ramène du bois, de la pierre ou de l'argile, on souffle
 * sur la braise, ou on bâtit l'ouvrage en cours. La braise baisse toute seule, davantage les
 * nuits, qui sont annoncées. Cinq ouvrages dans l'ordre, et chacun rend une force au village :
 * le foyer nourrit la braise, l'abri protège des nuits, les outils remplissent mieux les bras,
 * le four accélère les chantiers, et le phare gagne la partie.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, equipe, flag, place, r2, share, type Place } from "./commun";

export const RenaissanceRules = z.object({
  rounds: z.int().min(6).max(16).default(13), shortRounds: z.int().min(5).max(13).default(11),
  flame: z.int().min(3).max(10).default(6), start: z.int().min(1).max(10).default(5), decay: z.number().min(0.2).max(3).default(1), night: z.number().min(1).max(4).default(2),
  blow: z.number().min(0.5).max(4).default(1.9), harvest: z.int().min(1).max(4).default(2), toughness: z.number().min(0.4).max(2.5).default(0.74),
});
type R = z.infer<typeof RenaissanceRules>;
export const MATIERES = ["bois", "pierre", "argile"] as const;
export const OUVRAGES = ["foyer", "abri", "outils", "four", "phare"] as const;
/** Bois, pierre, argile et coups de main, pour quatre artisans. */
const COST = [[2, 1, 0, 1], [3, 0, 1, 2], [1, 3, 0, 2], [0, 2, 3, 2], [2, 3, 2, 3]] as const, SHORT = [[2, 0, 0, 1], [2, 0, 1, 1], [1, 2, 0, 1], [0, 1, 2, 2], [2, 2, 1, 2]] as const;
type Work = { cost: number[]; need: number; labour: number; done: boolean; topic: Topic };
export type RenaissanceState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; flame: number; stock: number[]; works: Work[]; places: Topic[]; /** Effectif pour le partage. */ crew: number; agents: { given: number; right: number }[] };
export type RenaissanceChoice = { va: number } | { souffler: true } | { batir: true };
export type RenaissanceView = {
  round: number; rounds: number; flame: number; flameMax: number; /** Ce que la braise perdra à la fin de cette manche. */ loss: number; night: boolean; nextNight: number | null;
  stock: number[]; places: Place[]; works: (Place & { cost: number[]; need: number; labour: number; done: boolean })[]; now: number; ready: boolean; harvest: number; agents: { given: number }[];
};
const night = (round: number) => round % 3 === 0;
const current = (s: RenaissanceState) => s.works.findIndex((w) => !w.done);
const done = (s: RenaissanceState, i: number) => s.works[i]!.done;
const ready = (s: RenaissanceState) => { const w = s.works[current(s)]; return !!w && w.cost.every((c, i) => s.stock[i]! >= c); };
const loss = (s: RenaissanceState) => r2(s.r.decay * (s.variant === "grand-froid" ? 1.18 : 1) * (night(s.round) && !done(s, 1) ? s.r.night : 1));
const harvest = (s: RenaissanceState) => s.r.harvest + (done(s, 2) ? 1 : 0);

export const renaissance: Engine<RenaissanceState, RenaissanceChoice, RenaissanceView, R> = {
  rules: RenaissanceRules, variants: ["classique", "grand-froid"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), k = (equipe(o.seats, 0.25) / 4) * o.rules.toughness, topics = drawTopics(o.topics, 8, r), up = (x: number, top = x) => (x ? Math.max(x === top ? 1 : 0, Math.round(x * k)) : 0);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, flame: Math.min(o.rules.flame, o.rules.start), stock: [0, 0, 0], places: topics.slice(0, 3),
      works: (o.short ? SHORT : COST).map((c, i) => ({ cost: c.slice(0, 3).map((x) => up(x, Math.max(c[0], c[1], c[2]))), need: up(c[3]), labour: 0, done: false, topic: topics[3 + i]! })), crew: equipe(o.seats, 0.25), agents: o.seats.map(() => ({ given: 0, right: 0 })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (flag(raw, "souffler")) return { souffler: true };
    if (flag(raw, "batir")) { if (!ready(s)) throw new RuleError("manque-materiaux"); return { batir: true }; }
    return { va: asIndex(field(raw, "va"), 3) };
  },
  demand: (s, _i, c) => ("va" in c ? { topic: s.places[c.va]!.id, difficulty: s.base } : "batir" in c ? { topic: s.works[current(s)]!.topic.id, difficulty: levelOf(s.base + 1) } : { topic: null, difficulty: levelOf(s.base - 1) }),
  bot(s, _i, r) {
    if (s.flame - loss(s) < 1.5 && r.next() < 0.62) return { souffler: true };
    if (ready(s) && r.next() < 0.72) return { batir: true };
    if (s.flame < s.r.flame * 0.6 && r.next() < 0.25) return { souffler: true };
    const w = s.works[current(s)]!, next = s.works[current(s) + 1], lack = [0, 1, 2].map((i) => Math.max(0, w.cost[i]! - s.stock[i]!)), open = lack.some(Boolean) ? lack : [0, 1, 2].map((i) => Math.max(0, w.cost[i]! + (next?.cost[i] ?? 0) - s.stock[i]!));
    const total = open.reduce((a, b) => a + b, 0); if (!total) return { souffler: true };
    let x = r.next() * total; for (let i = 0; i < 3; i++) if ((x -= open[i]!) < 0) return { va: i };
    return { va: open.findIndex(Boolean) };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], at = current(s), w = s.works[at]!, gain = harvest(prev), four = done(s, 3) ? 1.5 : 1;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue; const ok = hit(m); if (ok) a.right++;
      if ("va" in c) { if (ok) { const g = Math.max(1, Math.round(gain * m.strength)); s.stock[c.va]! += g; a.given += g; ev.push({ k: "recolte", s: m.seat, t: c.va, n: g }); } else ev.push({ k: "recolte-rate", s: m.seat, t: c.va }); }
      else if ("souffler" in c) { if (ok) { s.flame = Math.min(s.r.flame, r2(s.flame + s.r.blow * m.strength * share(s.crew) * (done(s, 0) ? 1.25 : 1))); a.given += 2; ev.push({ k: "souffle", s: m.seat }); } else ev.push({ k: "souffle-rate", s: m.seat }); }
      else if (ok) { w.labour = r2(w.labour + m.strength * four); a.given += 3; ev.push({ k: "marteau", s: m.seat }); } else ev.push({ k: "marteau-rate", s: m.seat });
    }
    if (w.labour >= w.need - 0.01) { w.labour = w.need; w.done = true; w.cost.forEach((c, i) => { s.stock[i]! -= c; }); ev.push({ k: "ouvrage", t: at }); }
    const all = s.works.every((x) => x.done);
    if (!all) { const l = loss(s); s.flame = Math.max(0, r2(s.flame - l)); if (night(s.round)) ev.push({ k: "nuit", n: l }); ev.push({ k: "braise", n: s.flame }); }
    if (s.flame <= 0 && !all) { ev.push({ k: "eteint" }); return { state: s, events: ev, outcome: end(s, "braise-eteinte") }; }
    if (all || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, all ? "phare-allume" : "phare-froid") };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    const next = [1, 2, 3].map((d) => s.round + d).find((x) => night(x) && x <= s.rounds) ?? null;
    return {
      round: s.round, rounds: s.rounds, flame: s.flame, flameMax: s.r.flame, loss: loss(s), night: night(s.round), nextNight: next === null ? null : next - s.round, stock: [...s.stock], places: s.places.map(place),
      works: s.works.map((w) => ({ ...place(w.topic), cost: [...w.cost], need: w.need, labour: w.labour, done: w.done })), now: current(s), ready: ready(s), harvest: harvest(s), agents: s.agents.map((a) => ({ given: a.given })),
    };
  },
};
function end(s: RenaissanceState, reason: string) {
  const built = s.works.filter((w) => w.done).length, won = built === s.works.length, spare = s.rounds - s.round;
  return bilan({ reason, scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(spare >= 1 || s.flame >= s.r.flame * 0.6) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => built >= 3 && s.agents[i]!.right > 0 });
}
