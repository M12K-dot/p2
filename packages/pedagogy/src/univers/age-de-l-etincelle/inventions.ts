/**
 * La Guerre des inventions (combat et construction, deux équipes). L'invention de l'un contre celle de l'autre.
 *
 * Deux manches d'atelier, une manche de duel, et on recommence. À l'atelier, chaque équipe monte
 * son levier, son engrenage ou sa vapeur : tout le monde voit les niveaux. Au duel, on lance un
 * de ces mécanismes, ou on tient le blindage. Le levier fait dérailler l'engrenage, l'engrenage
 * broie la vapeur, la vapeur brûle le levier. Le mécanisme lancé s'use d'un cran. La force d'une
 * équipe est une moyenne : trois élèves peuvent battre vingt élèves.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clamp, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, flag, place, r2, type Place } from "./commun";

export const InventionsRules = z.object({
  duels: z.int().min(2).max(6).default(4), shortDuels: z.int().min(1).max(4).default(3), hull: z.int().min(30).max(300).default(100), power: z.int().min(5).max(60).default(20),
  level: z.number().min(0).max(2).default(0.45), max: z.int().min(1).max(6).default(4), edge: z.number().min(1).max(3).default(1.5), weak: z.number().min(0.2).max(1).default(0.7), armour: z.number().min(0).max(1.5).default(0.8), build: z.number().min(0.5).max(3).default(1.4),
});
type R = z.infer<typeof InventionsRules>;
export const MECANISMES = ["levier", "engrenage", "vapeur"] as const;
/** Le mécanisme k bat le mécanisme suivant. */
export const beats = (a: number, b: number) => (a + 1) % 3 === b;
export type InventionsState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; shield: Topic; machines: { hull: number; levels: number[]; last: number | null }[]; team: number[]; agents: { points: number; right: number }[] };
export type InventionsChoice = { monter: number } | { lancer: number } | { parer: true };
export type InventionsView = {
  round: number; rounds: number; duel: boolean; hullMax: number; levelMax: number; mechs: Place[]; shield: Place; /** Force d'un lancer parfait de toute l'équipe, par mécanisme. */ force: number[] | null;
  machines: { hull: number; levels: number[]; last: number | null }[]; points: number[];
};
const duel = (round: number) => round % 3 === 0;

export const inventions: Engine<InventionsState, InventionsChoice, InventionsView, R> = {
  rules: InventionsRules, variants: ["classique", "machines-lourdes"], seats: { min: 1, max: 80, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), topics = drawTopics(o.topics, 4, r), hull = Math.round(o.rules.hull * (o.variant === "machines-lourdes" ? 1.3 : 1)), level = o.variant === "machines-lourdes" ? 1 : 0;
    return { r: { ...o.rules, hull }, variant: o.variant, base: o.difficulty, round: 1, rounds: 3 * (o.short ? o.rules.shortDuels : o.rules.duels), topics: topics.slice(0, 3), shield: topics[3]!, machines: [0, 1].map(() => ({ hull, levels: [level, level, level], last: null })), team: o.seats.map((x) => x.team), agents: o.seats.map(() => ({ points: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (!duel(s.round)) return { monter: asIndex(field(raw, "monter"), 3) };
    return flag(raw, "parer") ? { parer: true } : { lancer: asIndex(field(raw, "lancer"), 3) };
  },
  demand: (s, _i, c) => ("parer" in c ? { topic: s.shield.id, difficulty: s.base } : { topic: s.topics["monter" in c ? c.monter : c.lancer]!.id, difficulty: levelOf(s.base + ("lancer" in c ? 1 : 0)) }),
  bot(s, i, r) {
    const t = s.team[i]!, me = s.machines[t]!, foe = s.machines[1 - t]!, top = Math.max(...me.levels), best = me.levels.indexOf(top), threat = foe.levels.indexOf(Math.max(...foe.levels)), answer = (threat + 2) % 3;
    if (!duel(s.round)) return { monter: r.next() < 0.55 ? best : r.next() < 0.6 ? answer : r.int(0, 2) };
    if (r.next() < 0.18) return { parer: true };
    return { lancer: r.next() < 0.6 ? best : answer };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], size = (t: number) => Math.max(1, s.team.filter((x) => x === t).length);
    const team = (t: number) => moves.filter((m) => m.choice && s.team[m.seat] === t);
    for (const m of moves) if (m.choice) { const a = s.agents[m.seat]!; if (hit(m)) { a.right++; a.points += Math.round(10 * m.strength); } ev.push({ k: hit(m) ? ("monter" in m.choice ? "monte" : "parer" in m.choice ? "blinde" : "arme") : "grippe", s: m.seat, t: "monter" in m.choice ? m.choice.monter : "lancer" in m.choice ? m.choice.lancer : 3 }); }
    if (!duel(s.round)) {
      for (const t of [0, 1]) for (let k = 0; k < 3; k++) {
        const add = (sum(team(t).filter((m) => hit(m) && "monter" in m.choice! && m.choice!.monter === k).map((m) => m.strength)) / size(t)) * s.r.build; if (!add) continue;
        const was = s.machines[t]!.levels[k]!; s.machines[t]!.levels[k] = Math.min(s.r.max, r2(was + add)); if (Math.floor(s.machines[t]!.levels[k]!) > Math.floor(was)) ev.push({ k: "niveau", t: k, o: t, n: Math.floor(s.machines[t]!.levels[k]!) });
      }
    } else {
      const side = [0, 1].map((t) => {
        const good = team(t).filter(hit), by = [0, 1, 2].map((k) => sum(good.filter((m) => "lancer" in m.choice! && m.choice!.lancer === k).map((m) => m.strength))), all = sum(by), kind = all ? by.indexOf(Math.max(...by)) : null;
        // le mécanisme le plus servi donne le coup ; les autres lancers poussent à demi
        return { kind, push: kind === null ? 0 : (by[kind]! + (all - by[kind]!) / 2) / size(t), guard: sum(good.filter((m) => "parer" in m.choice!).map((m) => m.strength)) / size(t) };
      });
      const damage = [0, 1].map((t) => {
        const a = side[t]!, d = side[1 - t]!; if (a.kind === null) return 0;
        const edge = d.kind === null ? 1 : beats(a.kind, d.kind) ? s.r.edge : beats(d.kind, a.kind) ? s.r.weak : 1;
        return Math.round(s.r.power * a.push * (1 + s.r.level * s.machines[t]!.levels[a.kind]!) * edge * (1 - clamp(d.guard * s.r.armour, 0, 0.8)));
      });
      for (const t of [0, 1]) { const k = side[t]!.kind, m = s.machines[t]!; m.last = k; if (k === null) { ev.push({ k: "muet", o: t }); continue; } ev.push({ k: "lance", o: t, t: k }); m.levels[k] = Math.max(0, r2(m.levels[k]! - 1)); }
      if (side[0]!.kind !== null && side[1]!.kind !== null) for (const t of [0, 1]) if (beats(side[t]!.kind!, side[1 - t]!.kind!)) ev.push({ k: "domine", o: t, t: side[t]!.kind! });
      for (const t of [0, 1]) if (damage[t]) { s.machines[1 - t]!.hull = Math.max(0, s.machines[1 - t]!.hull - damage[t]!); ev.push({ k: "choc", o: 1 - t, n: damage[t]! }); }
    }
    if (s.machines.some((m) => m.hull === 0) || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++; if (duel(s.round)) ev.push({ k: "duel" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const t = seat === null ? null : s.team[seat]!;
    return {
      round: s.round, rounds: s.rounds, duel: duel(s.round), hullMax: s.r.hull, levelMax: s.r.max, mechs: s.topics.map(place), shield: place(s.shield), force: t === null ? null : s.machines[t]!.levels.map((l) => Math.round(s.r.power * (1 + s.r.level * l))),
      machines: s.machines.map((m) => ({ hull: m.hull, levels: [...m.levels], last: m.last })), points: s.agents.map((a) => a.points),
    };
  },
};
function end(s: InventionsState) {
  const [a, b] = s.machines.map((m) => m.hull) as [number, number], better = (x: number, y: number) => (Math.abs(x - y) < 0.01 ? null : x > y ? 0 : 1);
  // coques égales : la machine la mieux montée l'emporte, puis l'équipe la plus juste
  const levels = s.machines.map((m) => sum(m.levels)) as [number, number], right = [0, 1].map((t) => { const xs = s.agents.filter((_, i) => s.team[i] === t); return sum(xs.map((x) => x.right)) / Math.max(1, xs.length); }) as [number, number];
  const team = better(a, b) ?? better(...levels) ?? better(...right);
  return bilan({ reason: team === null ? "egalite" : a === b ? "mieux-montee" : Math.min(a, b) === 0 ? "machine-brisee" : "machine-debout", scores: s.agents.map((x) => x.points), won: (i) => s.team[i] === team, more: (i) => Number(s.agents[i]!.right >= s.round * 0.6) + Number(s.machines[s.team[i]!]!.hull >= s.r.hull * 0.5), close: (i) => (team === null || Math.abs(a - b) <= s.r.hull * 0.15) && s.agents[i]!.right > 0 });
}
