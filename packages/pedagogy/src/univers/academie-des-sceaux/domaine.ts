/**
 * Domaine Absolu (combat, chacun pour soi). Le terrain n'a pas de règle à lui : c'est un joueur
 * qui l'écrit, pour quelques manches.
 *
 * Bien répondre emplit l'emprise ; puiser l'emplit plus vite. Emprise pleine, on peut ouvrir son
 * domaine et y poser une loi, valable pour tous. Les autres jouent avec, ou s'unissent pour briser
 * ses murs. Deux domaines ouverts à la même manche s'affrontent, et le plus fort reste.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Topic } from "../moteur";
import { LAWS, alone, type Law } from "./souffle";

export const DomaineRules = z.object({
  rounds: z.int().min(6).max(16).default(11), shortRounds: z.int().min(5).max(10).default(8), gain: z.int().min(4).max(20).default(8), draw: z.int().min(1).max(10).default(3),
  hold: z.int().min(2).max(8).default(4), lasts: z.int().min(2).max(5).default(3), tribute: z.int().min(1).max(8).default(3), breaker: z.int().min(0).max(20).default(5),
});
type R = z.infer<typeof DomaineRules>;
type Agent = { points: number; hold: number; laws: Law[]; opened: number; broke: number };
type Domain = { owner: number; law: Law; topic: number; left: number; walls: number };
export type DomaineState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; agents: Agent[]; domain: Domain | null };
export type DomaineChoice = { act: "frapper" | "puiser" | "briser"; at: number } | { act: "ouvrir"; law: Law; at: number };
export type DomaineView = {
  round: number; rounds: number; topics: { topic: string; subject: string }[]; domain: Domain | null; holdMax: number; laws: Law[]; full: boolean;
  agents: { points: number; hold: number }[];
};

export const domaine: Engine<DomaineState, DomaineChoice, DomaineView, R> = {
  rules: DomaineRules, variants: ["trois-tours", "sans-fin"], seats: { min: 2, max: 30, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, 4, r), agents: o.seats.map(() => ({ points: 0, hold: 0, laws: r.shuffle(LAWS).slice(0, 3), opened: 0, broke: 0 })), domain: null };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  camp: () => null,
  active: () => true,
  check(s, i, raw) {
    const act = field(raw, "act"), at = asIndex(field(raw, "at"), s.topics.length), a = s.agents[i]!;
    if (act === "frapper" || act === "puiser") return { act, at };
    if (act === "briser") { if (!s.domain) throw new RuleError("sans-domaine"); if (s.domain.owner === i) throw new RuleError("ton-domaine"); return { act, at }; }
    if (act === "ouvrir") { const law = a.laws.find((l) => l === field(raw, "law")); if (!law) throw new RuleError("invalide"); if (a.hold < s.r.hold) throw new RuleError("emprise"); return { act, law, at }; }
    throw new RuleError("invalide");
  },
  demand: (s, _i, c) => ({ topic: s.topics[c.at]!.id, difficulty: levelOf(s.base + (c.act === "ouvrir" || (s.domain?.law === "sommet" && c.act === "frapper") ? 1 : 0)) }),
  bot(s, i, r) {
    const a = s.agents[i]!, d = s.domain, at = d?.law === "unique" && r.next() < 0.8 ? d.topic : r.int(0, s.topics.length - 1);
    if (a.hold >= s.r.hold && d?.owner !== i && s.rounds - s.round >= 1 && r.next() < 0.75) return { act: "ouvrir", law: r.pick(a.laws), at };
    if (d && d.owner !== i && d.law === "tribut" && r.next() < 0.5) return { act: "briser", at };
    return { act: a.hold < s.r.hold && s.rounds - s.round > 3 && r.next() < 0.35 ? "puiser" : "frapper", at };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], d = s.domain, low = ranked(prev.agents.map((a) => a.points)).map((k) => k > Math.ceil(s.agents.length / 2));
    // l'hôte ne récolte que s'il a lui-même réussi
    const recolte = !!d && moves.some((m) => m.seat === d.owner && hit(m)), opens: { seat: number; law: Law; at: number; strength: number }[] = []; let cracks = 0;
    for (const m of moves) {
      const c = m.choice; if (!c) continue;
      const a = s.agents[m.seat]!, ok = hit(m), foreign = d && d.owner !== m.seat;
      if (foreign && d.law === "tribut" && ok && recolte) s.agents[d.owner]!.points += s.r.tribute;
      if (!ok) { ev.push({ k: c.act === "ouvrir" ? "ouverture-ratee" : "rate", s: m.seat }); continue; }
      if (c.act === "ouvrir") { opens.push({ seat: m.seat, law: c.law, at: c.at, strength: m.strength }); continue; }
      if (c.act === "briser") { cracks++; a.broke++; a.points += s.r.breaker; ev.push({ k: "fissure", s: m.seat }); }
      let gain = c.act === "frapper" ? s.r.gain * m.strength : c.act === "puiser" ? s.r.draw * m.strength : 0;
      if (d && c.act === "frapper") {
        if (d.law === "unique") gain *= c.at === d.topic ? 2 : 0.5;
        if (d.law === "sommet") gain *= 2;
        if (d.law === "renverse" && low[m.seat]) gain *= 2;
        if (d.law === "foule" && moves.some((x) => x !== m && x.choice?.act === "frapper" && x.choice.at === c.at && hit(x))) gain *= 1.75;
        if (d.law === "silence") gain *= m.strength < m.score ? 0.5 : 1.5;
      }
      gain = Math.round(gain); a.points += gain; a.hold = Math.min(s.r.hold, a.hold + (c.act === "puiser" ? 2 : 1));
      if (c.act !== "briser") ev.push({ k: c.act, s: m.seat, n: gain, t: c.at });
    }
    if (d) {
      const got = moves.filter((m) => m.choice && m.seat !== d.owner && d.law === "tribut" && hit(m)).length;
      if (got && recolte) ev.push({ k: "tribut", s: d.owner, n: got * s.r.tribute, x: d.law });
      d.walls -= cracks; if (s.variant !== "sans-fin") d.left--;
      if (d.walls <= 0) { ev.push({ k: "domaine-brise", s: d.owner }); s.domain = null; } else if (d.left <= 0) { ev.push({ k: "domaine-fini", s: d.owner }); s.domain = null; }
    }
    if (opens.length) {
      const best = [...r.shuffle(opens)].sort((a, b) => b.strength - a.strength)[0]!;
      if (opens.length > 1) ev.push({ k: "choc", n: opens.length });
      if (s.domain) ev.push({ k: "domaine-recouvert", s: s.domain.owner, o: best.seat });
      for (const x of opens) s.agents[x.seat]!.hold = x === best ? 0 : Math.floor(s.r.hold / 2);
      const a = s.agents[best.seat]!; a.opened++; a.points += s.r.gain;
      s.domain = { owner: best.seat, law: best.law, topic: best.at, left: s.r.lasts, walls: Math.max(2, Math.ceil((s.agents.length - 1) * 0.6)) };
      ev.push({ k: "domaine", s: best.seat, x: best.law, t: best.at });
    }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: alone(s.agents.map((a) => a.points), "terrain", (i) => Number(s.agents[i]!.opened > 0) + Number(s.agents[i]!.opened > 1 || s.agents[i]!.broke > 1)) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, topics: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), domain: s.domain ? { ...s.domain } : null, holdMax: s.r.hold, laws: seat === null ? [] : [...s.agents[seat]!.laws], full: seat !== null && s.agents[seat]!.hold >= s.r.hold, agents: s.agents.map((a) => ({ points: a.points, hold: a.hold })) }),
};
