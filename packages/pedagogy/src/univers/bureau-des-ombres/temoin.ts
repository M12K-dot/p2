/**
 * Le Témoin mystère (enquête). Quelqu'un a tout vu, derrière la vitre dépolie. Il ne répond que
 * par oui ou par non.
 *
 * Il faut retrouver le lieu, l'heure et l'objet. Onze questions possibles ; chacune coupe une
 * des trois listes en deux. Mauvaise réponse à la question de cours : le témoin se tait. Ses
 * réponses ne sont que pour celui qui les a obtenues. On conclut quand on veut, une seule fois.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { ASKS, type Heard } from "./affaire";

export const TemoinRules = z.object({
  rounds: z.int().min(7).max(16).default(11), shortRounds: z.int().min(5).max(12).default(7), nervous: z.int().min(0).max(4).default(2),
  part: z.int().min(0).max(50).default(12), solved: z.int().min(0).max(100).default(24), early: z.int().min(0).max(20).default(5),
});
type R = z.infer<typeof TemoinRules>;
type Desk = { heard: Heard[]; lie: number; closed: number | null; said: number[] | null };
export type TemoinState = { r: R; variant: string; base: Difficulty; dims: number[]; round: number; rounds: number; truth: number[]; topics: Topic[]; desks: Desk[]; over: boolean };
export type TemoinChoice = { ask: number } | { say: number[] };
export type TemoinView = { round: number; rounds: number; last: boolean; dims: number[]; nervous: boolean; asks: { q: number; topic: string; subject: string }[]; heard: Heard[]; closed: boolean; said: number[] | null; agents: { heard: number; closed: boolean }[]; truth: number[] | null };

export const temoin: Engine<TemoinState, TemoinChoice, TemoinView, R> = {
  rules: TemoinRules, variants: ["classique", "nerveux"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), dims = o.short ? r.shuffle([0, 1, 2]).slice(0, 2).sort() : [0, 1, 2], nervous = o.variant === "nerveux";
    return { r: o.rules, variant: o.variant, base: o.difficulty, dims, round: 1, rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) + (nervous ? o.rules.nervous : 0), truth: [0, 1, 2].map(() => r.int(0, 5)), topics: drawTopics(o.topics, ASKS.length, r), desks: o.seats.map(() => ({ heard: [], lie: nervous ? r.int(0, 3) : -1, closed: null, said: null })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.closed === null,
  check(s, _i, raw) {
    const say = field(raw, "say");
    if (Array.isArray(say) || s.round >= s.rounds) return { say: s.dims.map((_, k) => asIndex(Array.isArray(say) ? say[k] : null, 6)) };
    const ask = asIndex(field(raw, "ask"), ASKS.length);
    if (!s.dims.includes(ASKS[ask]!.d)) throw new RuleError("invalide");
    return { ask };
  },
  demand: (s, _i, c) => ("ask" in c ? { topic: s.topics[c.ask]!.id, difficulty: s.base } : null),
  bot(s, i, r) {
    // tous les mondes encore possibles : une réponse par liste, et le rang du mensonge s'il y en a un
    const me = s.desks[i]!, lies = s.variant === "nerveux" ? [0, 1, 2, 3] : [-1], all = ASKS.map((_, q) => q).filter((q) => s.dims.includes(ASKS[q]!.d)), six = [0, 1, 2, 3, 4, 5];
    const says = (q: number, w: { t: number[]; lie: number }, rank: number) => ASKS[q]!.yes.includes(w.t[ASKS[q]!.d]!) !== (rank === w.lie);
    let worlds = [0, 1, 2].reduce<number[][]>((acc, d) => acc.flatMap((t) => (s.dims.includes(d) ? six : [0]).map((x) => [...t, x])), [[]]).flatMap((t) => lies.map((lie) => ({ t, lie })));
    worlds = worlds.filter((w) => me.heard.every((h, k) => says(h.q, w, k) === h.yes));
    const say = (t: number[]) => ({ say: s.dims.map((d) => t[d]!) });
    if (s.round >= s.rounds || new Set(worlds.map((w) => w.t.join())).size === 1) return say(r.pick(worlds).t);
    const cut = all.map((q) => { const y = worlds.filter((w) => says(q, w, me.heard.length)).length; return Math.min(y, worlds.length - y); }), best = Math.max(...cut);
    return { ask: r.pick(all.filter((_, k) => cut[k] === best)) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice;
      if (!c) continue;
      if ("say" in c) { me.closed = s.round; me.said = c.say; ev.push({ k: "conclusion", s: m.seat }); continue; }
      if (!hit(m)) { ev.push({ k: "silence", s: m.seat, to: [m.seat] }); continue; }
      const q = ASKS[c.ask]!, truth = q.yes.includes(s.truth[q.d]!), yes = me.heard.length === me.lie ? !truth : truth;
      me.heard.push({ q: c.ask, yes }); ev.push({ k: yes ? "oui" : "non", s: m.seat, t: c.ask, to: [m.seat] });
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.closed !== null)) { s.over = true; ev.push({ k: "verite-temoin" }); return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!;
    return {
      round: s.round, rounds: s.rounds, last: s.round >= s.rounds, dims: [...s.dims], nervous: s.variant === "nerveux", asks: ASKS.flatMap((a, q) => (s.dims.includes(a.d) ? [{ q, topic: s.topics[q]!.label, subject: s.topics[q]!.subject }] : [])),
      heard: clone(me?.heard ?? []), closed: me ? me.closed !== null : false, said: me?.said ? [...me.said] : null, agents: s.desks.map((d) => ({ heard: d.heard.length, closed: d.closed !== null })), truth: s.over ? s.dims.map((d) => s.truth[d]!) : null,
    };
  },
};

function end(s: TemoinState): Outcome {
  const good = s.desks.map((d) => (d.said ? s.dims.filter((x, k) => d.said![k] === s.truth[x]).length : 0)), all = good.map((g) => g === s.dims.length);
  const pts = s.desks.map((d, i) => good[i]! * s.r.part + (all[i] ? s.r.solved + (s.rounds - d.closed!) * s.r.early : 0)), ranks = ranked(pts);
  return { won: all.some(Boolean), reason: all.some(Boolean) ? "temoin-compris" : "temoin-perdu", results: s.desks.map((d, i) => ({ seat: i, won: all[i]!, rank: ranks[i]!, score: pts[i]!, stars: (all[i] ? clamp(1 + Number(d.closed! < s.rounds) + Number(d.closed! < s.rounds - 2), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
