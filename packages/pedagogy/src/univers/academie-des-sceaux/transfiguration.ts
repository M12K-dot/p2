/**
 * Transfiguration (combat, coopératif). Un fléau fait d'une seule notion, qui change de forme à
 * chaque manche : il faut la ranger, puis la calculer, puis l'ordonner.
 *
 * Suivre, c'est répondre dans la forme du moment. Devancer, c'est parier sur la prochaine : si elle
 * vient, le fléau se fige, prend le triple et n'attaque pas. Ses formes ne sont pas au hasard : elles
 * reviennent toujours dans le même ordre. Qui regarde finit par savoir.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, type Engine, type Ev, type Topic } from "../moteur";
import { together, type Form } from "./souffle";

export const TransfigurationRules = z.object({
  rounds: z.int().min(6).max(18).default(12), shortRounds: z.int().min(5).max(12).default(8), foes: z.int().min(1).max(4).default(2), shortFoes: z.int().min(1).max(3).default(1), /** Vie, par joueur. */ toughness: z.number().min(10).max(90).default(26), shortToughness: z.number().min(10).max(120).default(42),
  power: z.int().min(5).max(20).default(10), ahead: z.number().min(1.5).max(5).default(3), missed: z.number().min(0).max(1).default(0.5), circle: z.number().min(1).max(8).default(4), /** Ce qu'une attaque enlève au cercle, par joueur. */ assault: z.number().min(0.1).max(2).default(0.5), cycle: z.int().min(3).max(6).default(4),
});
type R = z.infer<typeof TransfigurationRules>;
type Foe = { topic: Topic; order: Form[]; hp: number; max: number };
type Agent = { points: number; right: number; ahead: number };
export type TransfigurationState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; foes: Foe[]; at: number; step: number; way: 1 | -1; seen: Form[]; circle: number; circleMax: number; agents: Agent[] };
export type TransfigurationChoice = { act: "suivre" } | { act: "devancer"; form: Form };
export type TransfigurationView = { round: number; rounds: number; at: number; total: number; topic: string; subject: string; form: Form; forms: Form[]; seen: Form[]; cycle: number; turned: boolean; hp: number; max: number; circle: number; circleMax: number; agents: { points: number; ahead: number }[] };
const cur = (s: TransfigurationState) => s.foes[s.at]!;
const formAt = (s: TransfigurationState, k: number) => { const o = cur(s).order, n = o.length; return o[((k % n) + n) % n]!; };
const forms = (f: Foe) => [...new Set(f.order)].sort() as Form[];

export const transfiguration: Engine<TransfigurationState, TransfigurationChoice, TransfigurationView, R> = {
  rules: TransfigurationRules, variants: ["cycle", "volte"], seats: { min: 1, max: 40, fill: 3 }, teams: 0, shapes: true,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, count = o.short ? o.rules.shortFoes : o.rules.foes, rich = o.topics.filter((t) => t.shapes.length > 1), many = o.topics.filter((t) => t.shapes.length > 2), hp = Math.round(n * (o.short ? o.rules.shortToughness : o.rules.toughness) * (1 + 0.5 * Math.max(0, 1 - 3 / n))), circle = Math.round(2 + n * o.rules.circle);
    // la notion qui sait prendre le plus de formes d'abord
    const topics = drawTopics(many.length ? many : rich.length ? rich : o.topics, count, r);
    const foes = topics.map((topic): Foe => { const all = r.shuffle([...topic.shapes]) as Form[], order: Form[] = [...all.slice(0, o.rules.cycle)]; while (all.length > 1 && order.length < o.rules.cycle) { const ok = all.filter((x) => x !== order.at(-1) && (order.length < o.rules.cycle - 1 || x !== order[0])); order.push(r.pick(ok.length ? ok : all.filter((x) => x !== order.at(-1)))); } return { topic, order, hp, max: hp }; });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, foes, at: 0, step: 0, way: 1, seen: [foes[0]!.order[0]!], circle, circleMax: circle, agents: o.seats.map(() => ({ points: 0, right: 0, ahead: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const act = field(raw, "act"); if (act === "suivre") return { act }; if (act !== "devancer") throw new RuleError("invalide");
    const all = forms(cur(s)), form = all.find((f) => f === field(raw, "form")); if (!form) throw new RuleError("invalide"); if (all.length < 2) throw new RuleError("une-seule-forme"); if (form === formAt(s, s.step)) throw new RuleError("forme-du-moment");
    return { act, form };
  },
  demand: (s, _i, c) => ({ topic: cur(s).topic.id, shape: c.act === "suivre" ? formAt(s, s.step) : c.form, difficulty: s.base }),
  bot(s, i, r) {
    const f = cur(s), all = forms(f).filter((x) => x !== formAt(s, s.step)); if (!all.length) return { act: "suivre" };
    // un guerrier se souvient du tour : il devance plus volontiers quand il a déjà vu la suite
    const known = s.seen.length > f.order.length; if (known && r.next() < 0.5) return { act: "devancer", form: r.next() < 0.75 ? formAt(s, s.step + s.way) === formAt(s, s.step) ? all[0]! : formAt(s, s.step + s.way) : r.pick(all) };
    return r.next() < (i % 3 === 0 ? 0.25 : 0.1) ? { act: "devancer", form: r.pick(all) } : { act: "suivre" };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], f = cur(s), n = s.agents.length, coming = formAt(s, s.step + s.way); let frozen = false;
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!;
      if (!hit(m)) { ev.push({ k: "glisse", s: m.seat }); continue; }
      const bet = c.act === "devancer", good = bet && c.form === coming, d = Math.round(s.r.power * m.strength * (bet ? (good ? s.r.ahead : s.r.missed) : 1));
      a.right++; a.points += d; f.hp -= d; if (good) { a.ahead++; frozen = true; } ev.push({ k: good ? "devance" : bet ? "pari-rate" : "suit", s: m.seat, n: d });
    }
    let done = false, won = false;
    if (f.hp <= 0) {
      f.hp = 0; for (const m of moves) if (hit(m)) s.agents[m.seat]!.points += 6; ev.push({ k: "fige", n: s.at + 1 });
      if (s.at + 1 >= s.foes.length) done = won = true; else { s.at++; s.step = 0; s.way = 1; s.seen = [cur(s).order[0]!]; s.circle = Math.min(s.circleMax, s.circle + Math.ceil(n / 2)); ev.push({ k: "arrive", n: s.at + 1 }); }
    } else {
      if (frozen) ev.push({ k: "stupeur" }); else { const d = Math.max(1, Math.round(n * s.r.assault)); s.circle -= d; ev.push({ k: "assaut", n: d }); }
      if (s.variant === "volte" && s.way === 1 && f.hp <= f.max / 2) { s.way = -1; s.seen = []; ev.push({ k: "volte" }); }
      s.step += s.way; const next = formAt(s, s.step); s.seen = [...s.seen, next].slice(-10); ev.push({ k: "mue", x: next });
    }
    s.circle = Math.max(0, s.circle);
    if (!done && s.circle === 0) { done = true; ev.push({ k: "cercle-rompu" }); }
    if (!done && s.round >= s.rounds) { done = true; ev.push({ k: "aube" }); }
    if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), won, won ? "transfigure" : s.circle === 0 ? "cercle-rompu" : "aube", (i) => Number(s.circle >= s.circleMax / 2) + Number(s.agents[i]!.ahead > 0)) };
  },
  view(s) { const f = cur(s); return { round: s.round, rounds: s.rounds, at: s.at, total: s.foes.length, topic: f.topic.label, subject: f.topic.subject, form: formAt(s, s.step), forms: forms(f), seen: [...s.seen], cycle: f.order.length, turned: s.way < 0, hp: f.hp, max: f.max, circle: s.circle, circleMax: s.circleMax, agents: s.agents.map((a) => ({ points: a.points, ahead: a.ahead })) }; },
};
