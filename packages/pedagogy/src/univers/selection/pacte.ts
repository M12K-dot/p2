/**
 * Alliance Temporaire (rôles). S'allier pour un match, rompre au suivant.
 *
 * Trois temps, plusieurs fois. Le pacte : on tend la main à quelqu'un, jamais deux fois de suite au
 * même. Le match : les alliés répondent ensemble et remplissent un pot. Le serment : fidèle, on
 * partage ; traître, on prend tout, à condition de réussir une question plus dure. Raté, le pot va
 * à celui qu'on voulait tromper, s'il a répondu juste. Qui rate ne touche rien. Et chacun voit combien de fois les autres ont trahi.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { oneOf, rankBy, stars } from "./commun";

export const PacteRules = z.object({ cycles: z.int().min(2).max(8).default(4), shortCycles: z.int().min(2).max(5).default(3), pot: z.int().min(0).max(40).default(6), sure: z.int().min(1).max(30).default(8), bold: z.int().min(1).max(40).default(14), both: z.int().min(0).max(40).default(8), honour: z.int().min(0).max(20).default(4) });
type R = z.infer<typeof PacteRules>;
type Player = { ally: number | null; last: number | null; score: number; betrayals: number; loyal: number; right: number };
export type PacteState = { r: R; variant: string; base: Difficulty; cycle: number; cycles: number; phase: "pacte" | "match" | "serment"; players: Player[]; pots: number[]; topics: Topic[]; pool: Topic[] };
export type PacteChoice = { avec: number } | { act: "sur" | "ose" } | { act: "fidele" | "trahir" };
export type PacteView = {
  cycle: number; cycles: number; phase: PacteState["phase"]; me: number | null; ally: number | null; /** À qui je peux tendre la main. */ hands: number[]; pot: number; topic: string; subject: string;
  players: { ally: number | null; score: number; /** null : dans l'ombre, personne ne sait qui a trahi. */ betrayals: number | null; loyal: number }[]; places: number;
};
const places = (n: number) => Math.max(1, Math.round(n / 3));
const hands = (s: PacteState, i: number) => { const all = s.players.flatMap((_, k) => (k === i ? [] : [k])), ok = all.filter((k) => k !== s.players[i]!.last); return ok.length ? ok : all; };
/** Le pot d'un duo vit chez son premier membre. */
const home = (s: PacteState, i: number) => { const a = s.players[i]!.ally; return a === null ? i : Math.min(i, a); };

export const pacte: Engine<PacteState, PacteChoice, PacteView, R> = {
  rules: PacteRules, variants: ["classique", "ombre"], seats: { min: 2, max: 40, fill: 6 }, teams: 0,
  room: (n) => Math.max(6, n + (n % 2)),
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, pool = drawTopics(o.topics, Math.min(12, Math.max(2, o.topics.length)), r);
    return { r: o.rules, variant: o.variant, base: o.difficulty, cycle: 1, cycles: o.short ? o.rules.shortCycles : o.rules.cycles, phase: "pacte", players: o.seats.map(() => ({ ally: null, last: null, score: 0, betrayals: 0, loyal: 0, right: 0 })), pots: Array.from({ length: n }, () => 0), topics: Array.from({ length: n }, () => pool[0]!), pool };
  },
  clock: (s) => ({ round: (s.cycle - 1) * 3 + ["pacte", "match", "serment"].indexOf(s.phase) + 1, rounds: s.cycles * 3 }),
  active: () => true,
  check(s, i, raw) {
    if (s.phase === "match") return { act: oneOf(raw, "act", ["sur", "ose"] as const) };
    if (s.phase === "serment") return { act: oneOf(raw, "act", ["fidele", "trahir"] as const) };
    const on = asIndex(field(raw, "avec"), s.players.length); if (on === i) throw new RuleError("soi-meme"); if (!hands(s, i).includes(on)) throw new RuleError("deja-allies"); return { avec: on };
  },
  demand: (s, i, c) => ("avec" in c ? null : { topic: s.topics[home(s, i)]!.id, difficulty: levelOf(s.base + (c.act === "ose" || c.act === "trahir" ? 1 : 0)) }),
  bot(s, i, r) {
    if (s.phase === "match") return { act: r.next() < 0.5 ? "ose" : "sur" };
    // un guerrier trahit surtout ceux qui ont déjà trahi, et surtout à la fin
    if (s.phase === "serment") { const a = s.players[i]!.ally, bad = a === null || s.variant === "ombre" ? 0 : s.players[a]!.betrayals; return { act: r.next() < 0.2 + 0.2 * bad + (s.cycle === s.cycles ? 0.12 : 0) ? "trahir" : "fidele" }; }
    const h = hands(s, i), w = r.shuffle(h).sort((a, b) => (s.variant === "ombre" ? 0 : s.players[a]!.betrayals - s.players[b]!.betrayals)); return { avec: r.next() < 0.6 ? w[0]! : r.pick(h) };
  },
  /** Le pot se remplit à deux ; au serment, chacun pour soi. */ camp: (s, i) => (s.phase === "match" ? home(s, i) : null),
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), ok = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); }, act = (i: number) => { const c = by.get(i)?.choice; return c && "act" in c ? c.act : null; }, n = s.players.length;
    if (s.phase === "pacte") {
      const want = s.players.map((_, i) => { const c = by.get(i)?.choice; return c && "avec" in c ? c.avec : null; }), free = new Set(s.players.map((_, i) => i)), join = (a: number, b: number, k: string) => { free.delete(a); free.delete(b); s.players[a]!.ally = b; s.players[b]!.ally = a; ev.push({ k, s: a, o: b }); };
      for (let i = 0; i < n; i++) { const w = want[i]; if (w !== null && w !== undefined && want[w] === i && free.has(i) && free.has(w)) join(i, w, "pacte"); }
      // une main tendue sans retour trouve quand même preneur, si l'autre est encore libre ; le sort réunit ceux qui restent
      const late: [number, number, string][] = [], hold = (a: number, b: number, k: string) => { free.delete(a); free.delete(b); late.push([a, b, k]); }, again = (a: number, b: number) => s.players[a]!.last === b;
      for (const i of r.shuffle([...free])) { const w = want[i]; if (free.has(i) && w !== null && w !== undefined && free.has(w) && !again(w, i)) hold(i, w, "main"); }
      const rest = r.shuffle([...free]); while (rest.length > 1) { const a = rest.shift()!, k = Math.max(0, rest.findIndex((x) => !again(a, x))); hold(a, rest.splice(k, 1)[0]!, "sort"); }
      // le sort ne réunit pas deux fois de suite les mêmes : il échange avec une autre paire, sans toucher aux pactes conclus à deux
      for (const p of late) if (again(p[0], p[1])) {
        const q = [...late.filter((x) => x[2] === "sort"), ...late.filter((x) => x[2] === "main")].find((x) => x !== p && !again(p[0], x[1]) && !again(x[0], p[1]));
        if (q) { [p[1], q[1]] = [q[1], p[1]]; p[2] = q[2] = "sort"; } else if (rest.length) [p[1], rest[0]] = [rest[0]!, p[1]];
      }
      for (const [a, b, k] of late) join(a, b, k);
      if (rest.length) ev.push({ k: "seul", s: rest[0]! });
      s.pots = s.pots.map(() => 0); s.topics = s.topics.map(() => r.pick(s.pool)); s.phase = "match";
      return { state: s, events: ev, outcome: null };
    }
    for (const m of moves) if (m.choice && hit(m)) s.players[m.seat]!.right++;
    if (s.phase === "match") {
      for (let i = 0; i < n; i++) {
        const a = s.players[i]!.ally; if (home(s, i) !== i) continue; const crew = a === null ? [i] : [i, a]; let pot = s.r.pot;
        for (const k of crew) if (ok(k)) { const g = act(k) === "ose" ? s.r.bold : s.r.sure; pot += g; ev.push({ k: "remplit", s: k, n: g }); } else ev.push({ k: "vide", s: k });
        if (a !== null && ok(i) && ok(a)) { pot += s.r.both; ev.push({ k: "ensemble", s: i, o: a, n: s.r.both }); }
        s.pots[i] = pot;
      }
      s.phase = "serment"; s.topics = s.topics.map(() => r.pick(s.pool)); return { state: s, events: ev, outcome: null };
    }
    const give = (i: number, g: number) => { s.players[i]!.score += Math.round(g); return Math.round(g); };
    for (let i = 0; i < n; i++) {
      const a = s.players[i]!.ally, pot = s.pots[i]!; if (home(s, i) !== i) continue;
      if (a === null) { if (ok(i)) ev.push({ k: "seul-garde", s: i, n: give(i, pot) }); else ev.push({ k: "mains-vides", s: i }); continue; }
      const T = [i, a].filter((k) => act(k) === "trahir"); for (const k of T) s.players[k]!.betrayals++;
      if (!T.length) { for (const k of [i, a]) { s.players[k]!.loyal++; ev.push(ok(k) ? { k: "partage", s: k, o: k === i ? a : i, n: give(k, pot / 2 + s.r.honour) } : { k: "mains-vides", s: k }); } }
      else if (T.length === 1) { const t = T[0]!, l = t === i ? a : i; s.players[l]!.loyal++; if (ok(t)) ev.push({ k: "trahit", s: t, o: l, n: give(t, pot) }); else if (ok(l)) ev.push({ k: "demasque", s: l, o: t, n: give(l, pot) }); else ev.push({ k: "pot-perdu", s: t, o: l }); if (ok(t) && ok(l)) give(l, s.r.honour); }
      else { const good = T.filter(ok); if (good.length === 1) ev.push({ k: "plus-rapide", s: good[0]!, o: good[0] === i ? a : i, n: give(good[0]!, pot / 2) }); else ev.push({ k: "pot-brise", s: i, o: a, n: pot }); }
    }
    for (const p of s.players) { p.last = p.ally; p.ally = null; }
    s.pots = s.pots.map(() => 0);
    if (s.cycle >= s.cycles) return { state: s, events: ev, outcome: end(s) };
    s.cycle++; s.phase = "pacte"; ev.push({ k: "rompu", n: s.cycle }); return { state: s, events: ev, outcome: null };
  },
  shares: (s, a, b) => s.phase === "match" && s.players[a]!.ally === b,
  view: (s, seat) => ({
    cycle: s.cycle, cycles: s.cycles, phase: s.phase, me: seat, ally: seat === null ? null : s.players[seat]!.ally, hands: seat !== null && s.phase === "pacte" ? hands(s, seat) : [], pot: seat === null ? 0 : s.pots[home(s, seat)]!, topic: s.phase === "pacte" ? "" : s.topics[seat === null ? 0 : home(s, seat)]!.label, subject: s.phase === "pacte" ? "" : s.topics[seat === null ? 0 : home(s, seat)]!.subject,
    players: s.players.map((p) => ({ ally: p.ally, score: p.score, betrayals: s.variant === "ombre" ? null : p.betrayals, loyal: s.variant === "ombre" ? 0 : p.loyal })), places: places(s.players.length),
  }),
};

function end(s: PacteState): Outcome {
  const ranks = rankBy(s.players.map((p) => [p.right > 0 ? 1 : 0, p.score, p.right])), k = places(s.players.length), won = (i: number) => ranks[i]! <= k && s.players[i]!.right > 0;
  return { won: s.players.some((_, i) => won(i)), reason: "pactes-finis", results: s.players.map((p, i) => ({ seat: i, won: won(i), rank: ranks[i]!, score: p.score, stars: stars(won(i), ranks[i] === 1, p.right >= s.cycles * 2 - 1) })) };
}
