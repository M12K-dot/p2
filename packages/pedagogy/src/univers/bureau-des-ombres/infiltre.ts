/**
 * L'Infiltré (rôles). Une cachette quelque part dans la ville, et un agent double dans l'équipe.
 *
 * Personne ne sait rien seul. On CONSULTE un collègue : une bonne réponse, et il vous glisse un
 * renseignement sur la cachette, à vous seul. Tous disent vrai, sauf l'infiltré, dont les
 * renseignements mènent vers un LEURRE qu'il choisit. Deux renseignements impossibles ensemble :
 * l'un des deux vient de lui. À la fin, chacun montre une case et un visage ; l'équipe fouille la
 * case la plus montrée.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { BLOCKS, secretCamp, helpers } from "./affaire";

export const InfiltreRules = z.object({ rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(10).default(6), tip: z.int().min(0).max(20).default(3), cell: z.int().min(0).max(100).default(25), face: z.int().min(0).max(100).default(15), lie: z.int().min(0).max(20).default(6) });
type R = z.infer<typeof InfiltreRules>;
/** `a` : 0 rangée, 1 colonne. « avant » : plus petit que v ; « apres » : v ou plus ; « pas » : pas v. */
export type Tip = { from: number; a: 0 | 1; op: "avant" | "apres" | "pas"; v: number };
export type InfiltreState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; spy: number; den: number; lure: number; topics: Topic[]; tips: Tip[][]; points: number[]; said: ({ cell: number; face: number } | null)[]; bots: boolean[]; over: boolean };
export type InfiltreChoice = { consult: number } | { lure: number } | { cell: number; face: number };
export type InfiltreView = {
  round: number; rounds: number; phase: "enquete" | "rapport"; mine: "loyal" | "infiltre" | null; quiet: boolean; size: number; mates: { topic: string; subject: string }[]; tips: Tip[]; /** L'infiltré connaît la cachette et son leurre. */ secret: { den: number; lure: number } | null;
  agents: { points: number; said: { cell: number; face: number } | null }[]; den: number | null; spy: number | null; lure: number | null;
  /** À la fin : ce que l'infiltré a dit, à qui, et si c'était faux. */ told: (Tip & { to: number; lie: boolean })[] | null;
};
const at = (cell: number): [number, number] => [Math.floor(cell / BLOCKS), cell % BLOCKS];
export const agrees = (t: Pick<Tip, "a" | "op" | "v">, cell: number) => { const x = at(cell)[t.a]; return t.op === "avant" ? x < t.v : t.op === "apres" ? x >= t.v : x !== t.v; };
const CELLS = Array.from({ length: BLOCKS * BLOCKS }, (_, i) => i);
const ALL: readonly Omit<Tip, "from">[] = ([0, 1] as const).flatMap((a) => [...[1, 2, 3, 4].flatMap((v) => [{ a, op: "avant" as const, v }, { a, op: "apres" as const, v }]), ...[0, 1, 2, 3, 4].map((v) => ({ a, op: "pas" as const, v }))]);
const closing = (s: InfiltreState) => s.round > s.rounds;
const open = (tips: readonly Tip[]) => CELLS.filter((c) => tips.every((t) => agrees(t, c)));

/** Le renseignement que `from` glisse à qui l'écoute : vrai, ou penché vers le leurre. */
function tipFrom(s: InfiltreState, from: number, to: number, bent: boolean, r: Rng): Tip {
  const known = s.tips[to]!, aim = bent ? s.lure : s.den, fits = ALL.filter((t) => agrees(t, aim) && !known.some((k) => k.from === from && k.a === t.a && k.op === t.op && k.v === t.v)), left = open(known.filter((k) => k.from !== s.spy || from === s.spy));
  const lies = bent ? fits.filter((t) => !agrees(t, s.den)) : fits, pool = lies.length ? lies : fits.length ? fits : ALL.filter((t) => agrees(t, aim));
  // un renseignement utile : il coupe ce qui reste, sans tout dire d'un coup
  const rest = (t: Omit<Tip, "from">) => left.filter((c) => agrees(t, c)).length, good = pool.filter((t) => rest(t) > 0 && rest(t) <= Math.max(1, left.length * 0.75));
  return { from, ...r.pick(good.length ? good : pool) };
}
export const infiltre: Engine<InfiltreState, InfiltreChoice, InfiltreView, R> = {
  rules: InfiltreRules, variants: ["classique", "silence"], seats: { min: 4, max: 12, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, bots = o.seats.map((q) => q.bot), spy = r.int(0, n - 1), alone = bots.filter((b) => !b).length === 1 && !bots[spy], den = r.pick(CELLS), [x, y] = at(den), far = CELLS.filter((c) => { const [a, b] = at(c); return Math.abs(a - x) + Math.abs(b - y) >= 3 && a !== x && b !== y; });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, // un élève seul contre la brigade a moins longtemps à tenir ; sinon les guerriers attendent les élèves
      rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) + (alone ? (o.short ? 0 : -1) : Math.round(helpers(bots) * (o.short ? 2 : 3))), spy, den, lure: r.pick(far), topics: drawTopics(o.topics, n, r), tips: o.seats.map(() => []), points: o.seats.map(() => 0), said: o.seats.map(() => null), bots, over: false };
  },
  clock: (s) => ({ round: Math.min(s.round, s.rounds + 1), rounds: s.rounds + 1 }),
  // l'infiltré rend aussi un rapport, pour la forme : attendre sans rien faire le trahirait
  active: () => true,
  check(s, i, raw) {
    if (closing(s)) { const face = asIndex(field(raw, "face"), s.tips.length); if (face === i) throw new RuleError("soi-meme"); return { cell: asIndex(field(raw, "cell"), CELLS.length), face }; }
    if (i === s.spy) { const lure = asIndex(field(raw, "lure"), CELLS.length), [a, b] = at(lure), [x, y] = at(s.den); if (a === x && b === y) throw new RuleError("invalide"); return { lure }; }
    const consult = asIndex(field(raw, "consult"), s.tips.length); if (consult === i) throw new RuleError("soi-meme");
    return { consult };
  },
  demand: (s, i, c) => ("consult" in c ? { topic: s.topics[c.consult]!.id, difficulty: levelOf(s.base + Number(s.tips[i]!.filter((t) => t.from === c.consult).length >= 2)) } : "lure" in c ? { topic: s.topics[i]!.id, difficulty: s.base } : null),
  bot(s, i, r) {
    const others = s.tips.map((_, k) => k).filter((k) => k !== i), mine = s.tips[i]!;
    if (closing(s)) {
      // sans qui tout s'accorde-t-il ? celui-là ment
      const views = others.map((k) => ({ k, left: open(mine.filter((t) => t.from !== k)), heard: mine.filter((t) => t.from === k).length })), clash = !open(mine).length, sus = clash ? views.filter((v) => v.left.length && v.heard) : [], pick = sus.length ? r.pick(sus) : r.pick(views);
      const left = clash ? (sus.length ? pick.left : CELLS) : open(mine); return { cell: r.pick(left), face: pick.k };
    }
    if (i === s.spy) return { lure: s.lure };
    const heard = (k: number) => mine.filter((t) => t.from === k).length, low = Math.min(...others.map(heard));
    return { consult: r.next() < 0.75 ? r.pick(others.filter((k) => heard(k) === low)) : r.pick(others) };
  },
  camp: (s, i) => secretCamp(s.bots, s.spy, i),
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], loyal = s.tips.map((_, k) => k).filter((k) => k !== s.spy);
    if (closing(s)) {
      for (const m of moves) if (m.choice && "cell" in m.choice) { s.said[m.seat] = m.choice; if (m.seat !== s.spy && m.choice.cell === s.den) s.points[m.seat]! += s.r.cell; if (m.seat !== s.spy && m.choice.face === s.spy) s.points[m.seat]! += s.r.face; ev.push({ k: "designe", s: m.seat, o: m.choice.face, t: m.choice.cell }); }
      const votes = CELLS.map((c) => loyal.filter((k) => s.said[k]?.cell === c).length), found = votes[s.den]!, win = found > 0 && votes.every((n, c) => c === s.den || n < found), named = loyal.filter((k) => s.said[k]?.face === s.spy).length;
      if (!win) s.points[s.spy]! += s.r.cell + s.r.face; s.over = true; ev.push({ k: "cachette", t: s.den, n: found, s: loyal.length }, { k: named * 2 > loyal.length ? "infiltre-demasque" : "infiltre-file", s: s.spy });
      return { state: s, events: ev, outcome: end(s, win) };
    }
    // l'infiltré règle son leurre d'abord ; s'il se trouble, il laisse échapper la vérité cette manche
    const spy = moves.find((m) => m.seat === s.spy), steady = !!spy?.choice && hit(spy); if (spy?.choice && "lure" in spy.choice && steady) s.lure = spy.choice.lure;
    if (spy) ev.push({ k: steady ? "leurre-pose" : "leurre-rate", s: s.spy, t: s.lure, to: [s.spy] });
    for (const m of moves) {
      const c = m.choice; if (!c) continue;
      // la brigade voit l'infiltré consulter quelqu'un, comme tout le monde
      if (!("consult" in c)) { if (steady && s.variant !== "silence") ev.push({ k: "consulte", s: s.spy, o: r.pick(loyal), to: loyal }); continue; }
      if (!hit(m)) { ev.push({ k: "muet", s: m.seat, o: c.consult, to: [m.seat] }); continue; }
      if (s.variant !== "silence") ev.push({ k: "consulte", s: m.seat, o: c.consult });
      const bent = c.consult === s.spy && steady, tip = tipFrom(s, c.consult, m.seat, bent, r); s.tips[m.seat]!.push(tip); s.points[m.seat]! += s.r.tip; if (bent) s.points[s.spy]! += s.r.lie;
      ev.push({ k: "renseignement", s: m.seat, o: c.consult, t: tip.a, n: tip.v, x: tip.op, to: [m.seat] });
    }
    if (++s.round > s.rounds) ev.push({ k: "heure-rapport" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const spy = seat === s.spy;
    return {
      round: Math.min(s.round, s.rounds + 1), rounds: s.rounds + 1, phase: closing(s) ? "rapport" : "enquete", mine: seat === null ? null : spy ? "infiltre" : "loyal", quiet: s.variant === "silence", size: BLOCKS, mates: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), tips: seat === null ? [] : clone(s.tips[seat]!), secret: spy ? { den: s.den, lure: s.lure } : null,
      agents: s.points.map((points, i) => ({ points: s.over || i === seat ? points : 0, said: s.over ? clone(s.said[i]!) : null })), den: s.over ? s.den : null, spy: s.over ? s.spy : null, lure: s.over ? s.lure : null, told: s.over ? s.tips.flatMap((l, to) => l.filter((t) => t.from === s.spy).map((t) => ({ ...t, to, lie: !agrees(t, s.den) }))) : null,
    };
  },
};
function end(s: InfiltreState, win: boolean): Outcome {
  const ranks = ranked(s.points), lies = s.tips.flat().filter((t) => t.from === s.spy && !agrees(t, s.den)).length;
  return { won: win, reason: win ? "cachette-trouvee" : "cachette-perdue", results: s.points.map((p, i) => { const spy = i === s.spy, won = spy ? !win : win, said = s.said[i]; return { seat: i, won, rank: ranks[i]!, score: p, stars: (!won ? 0 : spy ? Math.min(3, 1 + Number(lies >= 3) + Number(lies >= 6)) : 1 + Number(said?.cell === s.den) + Number(said?.cell === s.den && said?.face === s.spy)) as 0 | 1 | 2 | 3 }; }) };
}
