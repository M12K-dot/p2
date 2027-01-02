/**
 * Le Plan secret (information partagée, coopératif). Chacun a une trappe, et les autres ont son code.
 *
 * Le code d'une trappe tient en trois éléments : un signe, une couleur, un nombre de tours. On ne
 * voit jamais le sien. Chaque élément est connu d'un seul camarade, qui le SOUFFLE quand il
 * répond juste. On OUVRE sa trappe quand on sait, ou quand on ose deviner : un mauvais code fait
 * du bruit. On peut aussi faire le GUET pour calmer le bruit et gagner du temps.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, flag, lieu, rate, type Agent, type Lieu } from "./commun";

export const SecretRules = z.object({
  rounds: z.int().min(4).max(16).default(9), shortRounds: z.int().min(3).max(12).default(8), noise: z.int().min(1).max(6).default(3), /** Part des trappes à ouvrir. */ open: z.number().min(0.3).max(1).default(0.75), extra: z.int().min(0).max(4).default(2), values: z.int().min(3).max(4).default(4),
});
type R = z.infer<typeof SecretRules>;
type Hatch = { topic: Topic; code: number[]; /** Qui connaît chaque élément. */ by: number[]; told: boolean[]; open: boolean; tries: number[][] };
export type SecretState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; noise: number; watch: number; extra: number; hatches: Hatch[]; post: Topic; agents: Agent[]; over: boolean };
export type SecretChoice = { souffler: number; quoi: number } | { ouvrir: number[] } | { guet: true };
export type SecretView = {
  round: number; rounds: number; noise: number; noiseMax: number; need: number; opened: number; elements: number; values: number; extraLeft: number; post: Lieu; mine: number | null;
  /** `code` : ce que ce siège connaît, null sinon. `mine` : éléments que ce siège peut souffler. */ hatches: (Lieu & { open: boolean; told: boolean[]; code: (number | null)[]; mine: number[]; tries: { guess: number[]; right: number }[] })[]; agents: Agent[];
};
const need = (s: SecretState) => Math.max(1, Math.ceil(s.hatches.length * s.r.open - 0.001));
const right = (h: Hatch, g: number[]) => g.filter((x, k) => x === h.code[k]).length;
const canTell = (s: SecretState, i: number) => s.hatches.flatMap((h, j) => (h.open ? [] : h.by.flatMap((b, e) => (b === i && !h.told[e] ? [{ j, e }] : []))));

export const secret: Engine<SecretState, SecretChoice, SecretView, R> = {
  rules: SecretRules, variants: ["trois", "deux"], seats: { min: 3, max: 10, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, el = o.variant === "deux" ? 2 : 3, topics = drawTopics(o.topics, n + 1, r), turn = r.int(0, n - 1);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) - (el === 2 ? 2 : 0), noise: 0, watch: 0, extra: 0, post: topics[n]!, over: false, agents: agents(o.seats),
      hatches: o.seats.map((_, i) => ({ topic: topics[i]!, code: Array.from({ length: el }, () => r.int(0, o.rules.values - 1)), by: Array.from({ length: el }, (_, e) => (i + 1 + ((e + turn) % (n - 1))) % n), told: Array.from({ length: el }, () => false), open: false, tries: [] })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (flag(raw, "guet")) return { guet: true };
    if (field(raw, "souffler") !== undefined) {
      const j = asIndex(field(raw, "souffler"), s.hatches.length), h = s.hatches[j]!, quoi = asIndex(field(raw, "quoi"), h.code.length);
      if (h.by[quoi] !== i) throw new RuleError("pas-ton-secret"); if (h.open) throw new RuleError("trappe-ouverte"); if (h.told[quoi]) throw new RuleError("deja-dit");
      return { souffler: j, quoi };
    }
    const g = field(raw, "ouvrir"), h = s.hatches[i]!; if (h.open) throw new RuleError("trappe-ouverte");
    if (!Array.isArray(g) || g.length !== h.code.length) throw new RuleError("invalide");
    const code = g.map((x) => asIndex(x, s.r.values));
    if (h.told.some((t, e) => t && code[e] !== h.code[e])) throw new RuleError("contre-indice"); if (h.tries.some((t) => t.every((x, e) => x === code[e]))) throw new RuleError("deja-essaye");
    return { ouvrir: code };
  },
  demand: (s, i, c) => ("guet" in c ? { topic: s.post.id, difficulty: levelOf(s.base - 1) } : { topic: s.hatches["souffler" in c ? c.souffler : i]!.topic.id, difficulty: levelOf(s.base + ("ouvrir" in c ? 1 : 0)) }),
  bot(s, i, r) {
    const h = s.hatches[i]!, tell = canTell(s, i);
    if (!h.open && h.told.every(Boolean)) return { ouvrir: [...h.code] };
    // d'abord celui à qui il manque le moins
    if (tell.length) { const miss = (j: number) => s.hatches[j]!.told.filter((t) => !t).length; const best = [...tell].sort((a, b) => miss(a.j) - miss(b.j) || ((a.j + i) % 7) - ((b.j + i) % 7)); const x = r.next() < 0.75 ? best[0]! : r.pick(best); return { souffler: x.j, quoi: x.e }; }
    return { guet: true };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = []; let calm = false;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "souffler" in c ? c.souffler : undefined)); continue; }
      a.right++;
      if ("guet" in c) { calm = true; a.given += 3; ev.push({ k: "guet", s: m.seat }); }
      else if ("souffler" in c) { s.hatches[c.souffler]!.told[c.quoi] = true; a.given += 8; ev.push({ k: "souffle", s: m.seat, o: c.souffler, t: c.quoi }); }
      else {
        const h = s.hatches[m.seat]!;
        if (right(h, c.ouvrir) === h.code.length) { h.open = true; a.given += 10; ev.push({ k: "ouvre", s: m.seat }); }
        else { h.tries.push([...c.ouvrir]); s.noise++; ev.push({ k: "bruit", s: m.seat, n: right(h, c.ouvrir) }); }
      }
    }
    if (calm) { if (s.noise > 0) { s.noise--; ev.push({ k: "calme" }); } else if (++s.watch >= 2 && s.extra < s.r.extra) { s.watch = 0; s.extra++; s.rounds++; ev.push({ k: "sursis" }); } }
    const open = s.hatches.filter((h) => h.open).length, won = open >= need(s), all = open === s.hatches.length, loud = s.noise >= s.r.noise;
    if (all || loud || s.round >= s.rounds) { s.over = true; return { state: s, events: ev, outcome: end(s, won && !loud, loud) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    return {
      round: s.round, rounds: s.rounds, noise: s.noise, noiseMax: s.r.noise, need: need(s), opened: s.hatches.filter((h) => h.open).length, elements: s.hatches[0]!.code.length, values: s.r.values, extraLeft: s.r.extra - s.extra, post: lieu(s.post), mine: seat, agents: clone(s.agents),
      hatches: s.hatches.map((h, j) => ({
        ...lieu(h.topic), open: h.open, told: [...h.told], mine: seat === null || h.open ? [] : h.by.flatMap((b, e) => (b === seat && !h.told[e] ? [e] : [])),
        code: h.code.map((x, e) => (s.over || h.open || (seat !== null && ((j === seat && h.told[e]) || (j !== seat && h.by[e] === seat))) ? x : null)),
        tries: j === seat ? h.tries.map((g) => ({ guess: [...g], right: right(h, g) })) : [],
      })),
    };
  },
};
function end(s: SecretState, won: boolean, loud: boolean) {
  const all = s.hatches.every((h) => h.open);
  return bilan({ reason: won ? "trappes-ouvertes" : loud ? "trop-de-bruit" : "temps-ecoule", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(all) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => !loud && s.hatches.filter((h) => h.open).length >= need(s) - 1 && s.agents[i]!.right > 0 });
}
