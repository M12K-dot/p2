/**
 * Reliques Maudites (économie, chacun pour soi). Sur l'autel, des objets aux effets doubles : un
 * don, et une malédiction qui court tant qu'on ne l'a pas purifiée.
 *
 * On porte au plus trois charges. Prendre demande une question du sujet de la relique ; si trop de
 * mains se tendent, les réponses les plus nettes passent d'abord. Purifier demande la même matière,
 * en plus dur : la relique ne pèse plus, ne nuit plus, et son don reste. Rendre se fait à bas prix.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { RELIC, RELICS, alone, type Relic } from "./souffle";

export const ReliquesRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), load: z.int().min(2).max(6).default(3), take: z.int().min(0).max(20).default(4), purify: z.int().min(0).max(30).default(6), sell: z.int().min(0).max(30).default(7), late: z.int().min(0).max(10).default(2),
});
type R = z.infer<typeof ReliquesRules>;
type Thing = { id: Relic; topic: Topic };
type Held = Thing & { pure: boolean; seen: boolean; /** Manches passées dans la besace. */ age: number };
type Agent = { points: number; bag: Held[]; pures: number };
export type ReliquesState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; altar: Thing[]; copies: number; agents: Agent[] };
export type ReliquesChoice = { take: number } | { purify: number } | { sell: number };
export type ReliquesView = {
  round: number; rounds: number; loadMax: number; load: number; copies: number; sell: number;
  altar: { id: Relic; topic: string; subject: string; known: boolean }[]; bag: { id: Relic; topic: string; subject: string; pure: boolean }[]; agents: { points: number; bag: { id: Relic; pure: boolean }[] }[];
};
const loadOf = (a: Agent) => a.bag.reduce((n, x) => n + (x.pure ? 0 : (RELIC[x.id].mal.poids ?? 1)), 0);
/** Ce qu'une besace rapporte à chaque manche. */
const rent = (a: Agent, round: number) => a.bag.reduce((n, x) => n + (RELIC[x.id].don.rente ?? 0) + (RELIC[x.id].don.pile ? a.bag.length : 0) - (x.pure ? 0 : (RELIC[x.id].mal.rente ?? 0) + (round % 2 === 0 ? (RELIC[x.id].mal.mord ?? 0) : 0)), 0);

export const reliques: Engine<ReliquesState, ReliquesChoice, ReliquesView, R> = {
  rules: ReliquesRules, variants: ["autel", "tombeau"], seats: { min: 2, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, size = clamp(Math.ceil(n * 0.75) + 1, 3, 6), topics = drawTopics(o.topics, 10, r);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics, altar: r.shuffle(RELICS).slice(0, size).map((id) => ({ id, topic: r.pick(topics) })), copies: Math.max(1, Math.round(n / size / 1.6)), agents: o.seats.map(() => ({ points: 0, bag: [], pures: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  camp: () => null,
  active: () => true,
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (field(raw, "take") !== undefined) { const take = asIndex(field(raw, "take"), s.altar.length); if (loadOf(a) + (RELIC[s.altar[take]!.id].mal.poids ?? 1) > s.r.load) throw new RuleError("mains-pleines"); return { take }; }
    if (field(raw, "purify") !== undefined) { const purify = asIndex(field(raw, "purify"), a.bag.length); if (a.bag[purify]!.pure) throw new RuleError("deja-pure"); return { purify }; }
    return { sell: asIndex(field(raw, "sell"), a.bag.length) };
  },
  demand(s, i, c) {
    const a = s.agents[i]!, up = a.bag.some((x) => !x.pure && RELIC[x.id].mal.dur) ? 1 : 0;
    if ("take" in c) return { topic: s.altar[c.take]!.topic.id, difficulty: levelOf(s.base + up) };
    return "purify" in c ? { topic: a.bag[c.purify]!.topic.id, difficulty: levelOf(s.base + 1) } : { topic: null, difficulty: levelOf(s.base - 1 + up) };
  },
  bot(s, i, r) {
    const a = s.agents[i]!, left = s.rounds - s.round, room = s.r.load - loadOf(a), can = s.altar.map((x, k) => ({ x, k })).filter(({ x }) => (RELIC[x.id].mal.poids ?? 1) <= room), dirty = a.bag.map((x, k) => ({ x, k })).filter(({ x }) => !x.pure);
    if (dirty.length && (!can.length || (dirty.length > 1 && r.next() < 0.55) || dirty.some(({ x }) => x.id === "sablier") && left <= 2)) return { purify: (dirty.find(({ x }) => x.id === "sablier") ?? r.pick(dirty)).k };
    if (can.length && (left > 1 || !a.bag.length)) return { take: r.pick(can).k };
    return dirty.length ? { purify: r.pick(dirty).k } : a.bag.length && !can.length ? { sell: r.int(0, a.bag.length - 1) } : { take: r.pick(can).k };
  },
  resolve(prev, moves, r) {
    // une réponse ratée laisse la besace comme elle est : ni rente, ni morsure, ni usure
    const s = clone(prev), ev: Ev[] = [], bon = prev.agents.map((_, i) => moves.some((m) => m.seat === i && m.choice && hit(m))), before = prev.agents.map((a, i) => (bon[i] ? rent(a, prev.round) : 0)), wins = s.altar.map(() => 0);
    const gone = s.agents.map(() => new Set<number>());
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      const ok = hit(m), old = prev.agents[m.seat]!.bag;
      if (ok) { const plus = old.reduce((n, x) => n + (RELIC[x.id].don.juste ?? 0), 0); a.points += plus; }
      if ("purify" in c) { if (ok && !gone[m.seat]!.has(c.purify)) { a.bag[c.purify]!.pure = true; a.pures++; a.points += s.r.purify; ev.push({ k: "purifie", s: m.seat, x: old[c.purify]!.id }); } else if (!ok) ev.push({ k: "purifie-rate", s: m.seat, x: old[c.purify]!.id }); }
      if ("sell" in c) { if (ok) { gone[m.seat]!.add(c.sell); a.points += s.r.sell; ev.push({ k: "rend", s: m.seat, x: old[c.sell]!.id, n: s.r.sell }); } else ev.push({ k: "rate", s: m.seat }); }
      if ("take" in c && !ok) ev.push({ k: "rate", s: m.seat });
    }
    // une relique fêlée se brise si on ne l'a pas purifiée à temps
    s.agents.forEach((a, i) => { if (bon[i]) a.bag.forEach((x, k) => { x.age++; const use = RELIC[x.id].mal.use; if (use && !x.pure && x.age >= use && !gone[i]!.has(k)) { gone[i]!.add(k); ev.push({ k: "perdue", s: i, x: x.id }); } }); a.bag = a.bag.filter((_, k) => !gone[i]!.has(k)); });
    s.altar.forEach((x, k) => {
      const hands = r.shuffle(moves.filter((m) => m.choice && "take" in m.choice && m.choice.take === k && hit(m))), first = (seat: number) => Number(prev.agents[seat]!.bag.some((y) => RELIC[y.id].don.premier));
      hands.sort((p, q) => first(q.seat) - first(p.seat) || q.strength - p.strength);
      hands.forEach((m, at) => {
        const a = s.agents[m.seat]!;
        if (at >= s.copies) { a.points += s.r.late; ev.push({ k: "trop-tard", s: m.seat, x: x.id }); return; }
        wins[k]!++; a.bag.push({ ...x, pure: false, seen: true, age: 0 }); a.points += s.r.take + (RELIC[x.id].don.tout ?? 0); ev.push({ k: "prend", s: m.seat, t: k, x: x.id });
      });
    });
    // la rente tombe sur ce qu'on portait déjà : une relique prise à l'instant ne rapporte qu'à la manche suivante
    s.agents.forEach((a, i) => { const d = before[i]!; if (d) { a.points = Math.max(0, a.points + d); ev.push({ k: d > 0 ? "rente" : "saigne", s: i, n: Math.abs(d) }); } });
    if (s.round >= s.rounds) {
      s.agents.forEach((a, i) => { const d = a.bag.reduce((n, x) => n + (RELIC[x.id].don.fin ? (x.pure ? RELIC[x.id].don.fin! : -(RELIC[x.id].mal.fin ?? 0)) : 0), 0); if (d) { a.points = Math.max(0, a.points + d); ev.push({ k: d > 0 ? "sable" : "sable-noir", s: i, n: Math.abs(d) }); } });
      return { state: s, events: ev, outcome: alone(s.agents.map((a) => a.points), "autel-vide", (i) => Number(s.agents[i]!.pures > 0) + Number(s.agents[i]!.bag.every((x) => x.pure) && s.agents[i]!.pures > 1)) };
    }
    s.round++;
    // ce qui a été pris est remplacé, et la plus ancienne relique boudée s'en va aussi
    const idle = wins.findIndex((w) => !w); s.altar = s.altar.map((x, k) => { if (!wins[k] && k !== idle) return x; const free = RELICS.filter((id) => !s.altar.some((y) => y.id === id)); return { id: r.pick(free.length ? free : RELICS), topic: r.pick(s.topics) }; });
    const seen = new Set<Relic>(); s.altar = s.altar.map((x) => { let id = x.id; if (seen.has(id)) id = RELICS.find((y) => !seen.has(y) && !s.altar.some((z) => z.id === y)) ?? id; seen.add(id); return { ...x, id }; });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    return { round: s.round, rounds: s.rounds, loadMax: s.r.load, load: me ? loadOf(me) : 0, copies: s.copies, sell: s.r.sell, altar: s.altar.map((x) => ({ id: x.id, topic: x.topic.label, subject: x.topic.subject, known: s.variant !== "tombeau" })), bag: (me?.bag ?? []).map((x) => ({ id: x.id, topic: x.topic.label, subject: x.topic.subject, pure: x.pure })), agents: s.agents.map((a) => ({ points: a.points, bag: a.bag.map((x) => ({ id: x.id, pure: x.pure })) })) };
  },
};
