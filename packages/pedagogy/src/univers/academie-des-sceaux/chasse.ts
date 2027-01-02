/**
 * Chasse aux Fléaux (exploration, coopératif). Une forêt de vingt clairières la nuit, et un fléau qu'on
 * ne voit pas. Il laisse des traces : on le piste, on comprend ce qu'il est, et alors seulement on
 * l'affronte.
 *
 * Une trace dit son âge, la direction prise et un des deux caractères de la bête. Six espèces, quatre
 * caractères : il faut les deux pour être sûr. Fouiller sa clairière, ou le guetter là où il va passer,
 * l'accule une manche. Il faut alors l'appeler par son nom : le mauvais nom le fait fuir.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { CLAIRIERES, ESPECES, LARGE, distance, voisines } from "./noms";
import { together } from "./souffle";

export const ChasseRules = z.object({
  rounds: z.int().min(6).max(24).default(18), shortRounds: z.int().min(5).max(16).default(12), goal: z.int().min(1).max(5).default(3), shortGoal: z.int().min(1).max(4).default(2), /** Joueurs pour un fléau de plus dans la forêt. */ pack: z.int().min(3).max(20).default(4),
  reach: z.int().min(1).max(4).default(3), /** Âge auquel une trace s'efface. */ fade: z.int().min(2).max(8).default(6), /** Manches où il reste acculé. */ held: z.int().min(1).max(3).default(3), /** Envie de continuer tout droit. */ straight: z.number().min(0).max(1).default(0.9),
  track: z.int().min(0).max(20).default(5), corner: z.int().min(0).max(30).default(10), named: z.int().min(1).max(40).default(14),
});
type R = z.infer<typeof ChasseRules>;
type Beast = { id: number; species: number; topic: Topic; cell: number; from: number; /** Cases quittées : où, quand, vers où, et le caractère laissé. */ path: { cell: number; round: number; to: number; trait: number }[]; traits: number[]; held: number; gone: boolean };
type Agent = { at: number; points: number; right: number; found: number };
export type ChasseState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; goal: number; caught: number; next: number; topics: Topic[]; pool: Topic[]; beasts: Beast[]; known: { cell: number; round: number; to: number; trait: number; b: number }[]; bare: { cell: number; round: number }[]; agents: Agent[] };
export type ChasseChoice = { act: "fouiller"; at: number } | { act: "guetter" } | { act: "nommer"; b: number; species: number };
export type ChasseView = { round: number; rounds: number; goal: number; caught: number; topics: { topic: string; subject: string }[]; tracks: { cell: number; age: number; to: number | null; trait: number; b: number }[]; bare: number[]; beasts: { b: number; traits: number[]; cell: number | null; left: number; topic: string | null; subject: string | null }[]; agents: { at: number; points: number }[]; reach: number; fade: number };
/** Une matière par colonne de clairières. */
const topicOf = (s: ChasseState, cell: number) => s.topics[cell % LARGE]!;
/** Bêtes à la fois : jamais plus de cinq, il n'y a que six espèces. */
const packsOf = (n: number, r: R) => Math.min(5, Math.max(1, Math.round(n / r.pack)));
const live = (s: ChasseState) => s.beasts.filter((b) => !b.gone);

function spawn(s: ChasseState, r: Rng): void {
  const far = Array.from({ length: CLAIRIERES }, (_, i) => i).filter((c) => s.agents.every((a) => distance(a.at, c) > 1)), cell = r.pick(far.length ? far : Array.from({ length: CLAIRIERES }, (_, i) => i)), used = live(s).map((b) => b.species), free = ESPECES.map((_, i) => i).filter((i) => !used.includes(i));
  const b: Beast = { id: s.next, species: r.pick(free.length ? free : ESPECES.map((_, i) => i)), topic: s.pool[s.next % s.pool.length]!, cell, from: cell, path: [], traits: [], held: 0, gone: false }; s.next++; s.beasts.push(b);
  // il rôde déjà depuis trois manches : ses premières traces sont là
  for (let k = 3; k > 0; k--) walk(s, b, r, s.round - k);
  // l'alerte vient d'un témoin : sa première trace visible est connue de tous
  const t = b.path[b.path.length - 2]!; s.known.push({ ...t, b: b.id }); b.traits = [t.trait];
}
/** Un pas : tout droit de préférence, jamais sur place. Il laisse un caractère sur deux. */
function walk(s: ChasseState, b: Beast, r: Rng, round: number): void {
  const around = voisines(b.cell), dir = b.cell - b.from, ahead = b.cell + dir, back = b.from, ok = around.filter((c) => c !== back), to = dir && around.includes(ahead) && r.next() < s.r.straight ? ahead : r.pick(ok.length ? ok : around);
  b.path.push({ cell: b.cell, round, to, trait: ESPECES[b.species]![b.path.length % 2]! }); b.path = b.path.slice(-(s.r.fade + 2)); b.from = b.cell; b.cell = to;
}

export const chasse: Engine<ChasseState, ChasseChoice, ChasseView, R> = {
  rules: ChasseRules, variants: ["lune", "sans-lune"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, packs = packsOf(n, o.rules), topics = drawTopics(o.topics, LARGE, r);
    const s: ChasseState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, goal: (o.short ? o.rules.shortGoal : o.rules.goal) * packs, caught: 0, next: 0, topics, pool: drawTopics(o.topics, 12, r), beasts: [], known: [], bare: [], agents: o.seats.map((_, i) => ({ at: [17, 15, 19, 16, 18][i % 5]!, points: 0, right: 0, found: 0 })) };
    for (let i = 0; i < packs; i++) spawn(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const act = field(raw, "act"); if (act === "guetter") return { act };
    if (act === "fouiller") { const at = asIndex(field(raw, "at"), CLAIRIERES); if (distance(s.agents[i]!.at, at) > s.r.reach) throw new RuleError("clairiere-loin"); return { act, at }; }
    if (act === "nommer") { const id = field(raw, "b"), b = live(s).find((x) => x.id === id); if (!b || !b.held) throw new RuleError("pas-accule"); return { act, b: b.id, species: asIndex(field(raw, "species"), ESPECES.length) }; }
    throw new RuleError("invalide");
  },
  demand: (s, i, c) => (c.act === "fouiller" ? { topic: topicOf(s, c.at).id, difficulty: s.base } : c.act === "guetter" ? { topic: topicOf(s, s.agents[i]!.at).id, difficulty: levelOf(s.base - 1) } : { topic: s.beasts.find((b) => b.id === c.b)!.topic.id, difficulty: levelOf(s.base + 1) }),
  bot(s, i, r) {
    const me = s.agents[i]!, held = live(s).filter((b) => b.held > 0); if (held.length && r.next() < 0.9) { const b = r.pick(held), fit = ESPECES.map((_, k) => k).filter((k) => b.traits.every((t) => ESPECES[k]!.includes(t))); return { act: "nommer", b: b.id, species: fit[(b.id + s.round) % fit.length]! }; }
    // la trace la plus fraîche dit où il allait : on compte ses pas
    const fresh = [...s.known].filter((t) => live(s).some((b) => b.id === t.b)).sort((a, b) => b.round - a.round)[0]; let to = r.int(0, CLAIRIERES - 1);
    if (fresh) { let c = fresh.cell, n = fresh.to; for (let k = s.round - fresh.round; k > 1; k--) { const d = n - c, l = voisines(n); c = n; n = l.includes(n + d) ? n + d : r.pick(l); } to = i % 3 === 0 ? n : r.pick([n, ...voisines(n)]); }
    else { const old = Array.from({ length: CLAIRIERES }, (_, k) => k).filter((k) => !s.bare.some((x) => x.cell === k && s.round - x.round < 3)); to = r.pick(old.length ? old : [to]); }
    if (to === me.at && fresh && r.next() < 0.4) return { act: "guetter" }; const best = Array.from({ length: CLAIRIERES }, (_, k) => k).filter((k) => distance(me.at, k) <= s.r.reach).sort((a, b) => distance(a, to) - distance(b, to))[0]!; return { act: "fouiller", at: best };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], watch: number[] = [], seen = new Set<number>(), said = new Map<number, { good: number[]; bad: number[] }>();
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!; if (!hit(m)) { ev.push({ k: "rate", s: m.seat }); continue; } a.right++;
      if (c.act === "guetter") { watch.push(m.seat); ev.push({ k: "guette", s: m.seat, t: a.at }); continue; }
      if (c.act === "nommer") { const b = s.beasts.find((x) => x.id === c.b)!, x = said.get(b.id) ?? { good: [], bad: [] }; (c.species === b.species ? x.good : x.bad).push(m.seat); said.set(b.id, x); continue; }
      a.at = c.at; seen.add(c.at); const here = live(s).filter((b) => b.cell === c.at && !b.held), tracks = live(s).flatMap((b) => { const t = [...b.path].reverse().find((x) => x.cell === c.at && s.round - x.round <= s.r.fade); return t ? [{ ...t, b: b.id }] : []; });
      if (here.length) { for (const b of here) { b.held = s.r.held + 1; b.traits = [...new Set([...b.traits, ESPECES[b.species]![b.path.length % 2]!])]; } a.points += s.r.corner; a.found++; ev.push({ k: "debusque", s: m.seat, t: c.at, n: s.r.corner, x: String(here[0]!.id) }); }
      else if (tracks.length) { let fresh = false; for (const t of tracks) { const b = s.beasts.find((x) => x.id === t.b)!; if (!b.traits.includes(t.trait)) b.traits.push(t.trait); if (!s.known.some((k) => k.b === t.b && k.cell === t.cell && k.round === t.round)) { s.known.push(t); fresh = true; } } a.points += fresh ? s.r.track : 1; ev.push({ k: "trace", s: m.seat, t: c.at, n: fresh ? s.r.track : 1 }); }
      else { a.points += 1; ev.push({ k: "rien", s: m.seat, t: c.at }); }
    }
    s.bare = [...s.bare.filter((x) => s.round - x.round < 4 && !seen.has(x.cell)), ...[...seen].filter((c) => !s.known.some((k) => k.cell === c && s.round - k.round <= s.r.fade)).map((cell) => ({ cell, round: s.round }))];
    // on l'appelle : un seul bon nom suffit, sinon le mauvais nom le délivre
    for (const [id, x] of said) { const b = s.beasts.find((q) => q.id === id)!; if (x.good.length) { for (const i of x.good) s.agents[i]!.points += s.r.named; b.gone = true; s.caught++; ev.push({ k: "nomme", s: x.good[0]!, t: b.cell, n: s.r.named, x: String(b.species) }); } else { b.held = 0; ev.push({ k: "mauvais-nom", s: x.bad[0]!, t: b.cell }); } }
    // puis la forêt bouge : ceux qui guettent là où il entre l'acculent
    for (const b of live(s)) { if (b.held) { b.held--; if (b.held) continue; ev.push({ k: "s-echappe", t: b.cell }); } walk(s, b, r, s.round); const w = watch.filter((i) => s.agents[i]!.at === b.cell); if (w.length) { b.held = s.r.held; for (const i of w) { s.agents[i]!.points += s.r.corner; s.agents[i]!.found++; } ev.push({ k: "tombe-dedans", s: w[0]!, t: b.cell, n: s.r.corner }); } }
    s.known = s.known.filter((k) => s.round + 1 - k.round <= s.r.fade && live(s).some((b) => b.id === k.b));
    const won = s.caught >= s.goal, last = s.round >= s.rounds;
    if (won || last) { if (!won) ev.push({ k: "aube" }); const mean = s.agents.reduce((n, a) => n + a.points, 0) / s.agents.length; return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), won, won ? "foret-calme" : "aube", (i) => Number(s.agents[i]!.points >= mean * 0.8) + Number(s.rounds - s.round >= 2)) }; }
    s.round++; const want = Math.min(packsOf(s.agents.length, s.r), s.goal - s.caught); while (live(s).length < want) { spawn(s, r); ev.push({ k: "arrive" }); }
    return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({
    round: s.round, rounds: s.rounds, goal: s.goal, caught: s.caught, topics: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), reach: s.r.reach, fade: s.r.fade,
    tracks: s.known.map((k) => ({ cell: k.cell, age: s.round - k.round, to: s.variant === "sans-lune" ? null : k.to, trait: k.trait, b: k.b })), bare: s.bare.map((x) => x.cell),
    // la case d'un fléau n'est dite que s'il est acculé
    beasts: live(s).map((b) => ({ b: b.id, traits: [...b.traits], cell: b.held ? b.cell : null, left: b.held, topic: b.held ? b.topic.label : null, subject: b.held ? b.topic.subject : null })), agents: s.agents.map((a) => ({ at: a.at, points: a.points })),
  }),
};
