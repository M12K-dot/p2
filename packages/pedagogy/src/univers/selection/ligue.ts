/**
 * Ligue des Académies (ligue). Quatre académies, quatre façons de jouer, une saison complète.
 *
 * On choisit d'abord son académie. Chaque journée oppose les quatre deux par deux, en quelques
 * tours : marquer, garder, ou jouer le style de la maison. Harmattan va vite (question facile).
 * Monolithe verrouille. Marée grossit à chaque réussite de suite de l'équipe. Foudre frappe fort,
 * avec une question plus dure. Tout se compte en moyenne : une petite équipe vaut une grande.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, mean, oneOf, rankBy, stars } from "./commun";

export const ACADEMIES = ["harmattan", "monolithe", "maree", "foudre"] as const;
export const LigueRules = z.object({
  /** Une académie avec un élève pèse plus face à une académie de guerriers seuls. */ homeBonus: z.int().min(100).max(200).default(133), playTurns: z.int().min(1).max(6).default(3), shortPlayTurns: z.int().min(1).max(4).default(2), strike: z.number().min(0.5).max(6).default(2), lock: z.number().min(0.5).max(6).default(2),
  breeze: z.number().min(0.5).max(6).default(1.8), block: z.number().min(0.5).max(8).default(3.2), tide: z.number().min(0).max(3).default(0.7), storm: z.number().min(0.5).max(8).default(3.4),
});
type R = z.infer<typeof LigueRules>;
type Club = { series: number; goals: number; against: number; points: number; played: number; atk: number; grd: number; last: [number, number] | null };
type Player = { club: number | null; right: number; points: number };
export type LigueState = { r: R; variant: string; base: Difficulty; day: number; turn: number; turns: number; pool: Topic[]; house: Topic[]; topics: Topic[]; clubs: Club[]; players: Player[]; /** Les places tenues par un vrai élève. */ pupils: boolean[] };
export type LigueChoice = { academie: number } | { act: "but" | "garde" | "style" };
export type LigueView = {
  phase: "choix" | "match"; day: number; days: number; turn: number; turns: number; club: number | null; rival: number | null; free: number[]; attaque: { topic: string; subject: string }; garde: { topic: string; subject: string }; house: { topic: string; subject: string }[];
  /** Force d'attaque et de garde de chaque académie, en moyenne, dans ce match. */ clubs: { points: number; goals: number; against: number; played: number; atk: number; grd: number; series: number; last: [number, number] | null }[]; table: number[]; members: number[][]; players: { club: number | null; points: number }[];
};
/** Qui rencontre qui, chaque journée. */
const DAYS = [[1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0]] as const;
const rivalOf = (day: number, c: number) => DAYS[(day - 1) % 3]![c]!;
const members = (s: LigueState) => ACADEMIES.map((_, c) => s.players.flatMap((p, i) => (p.club === c ? [i] : [])));
const cap = (s: LigueState) => Math.ceil(s.players.length / 4);
const table = (s: LigueState) => ACADEMIES.map((_, c) => c).sort((a, b) => { const x = s.clubs[a]!, y = s.clubs[b]!; return y.points - x.points || y.goals - y.against - (x.goals - x.against) || y.goals - x.goals || a - b; });
const deal = (s: LigueState, r: Rng) => { const t = r.shuffle(s.pool); s.topics = [t[0]!, t[1] ?? t[0]!]; };

export const ligue: Engine<LigueState, LigueChoice, LigueView, R> = {
  rules: LigueRules, variants: ["classique", "terrain"], seats: { min: 2, max: 40, fill: 8 }, teams: 0,
  room: (n) => Math.max(8, Math.ceil(n / 4) * 4),
  setup(o) {
    const r = new Rng(o.seed), pool = drawTopics(o.topics, Math.min(12, Math.max(4, o.topics.length)), r), s: LigueState = { r: o.rules, variant: o.variant, base: o.difficulty, day: 0, turn: 1, turns: o.short ? o.rules.shortPlayTurns : o.rules.playTurns, pool, house: r.shuffle(pool).slice(0, 4), topics: [], clubs: ACADEMIES.map(() => ({ series: 0, goals: 0, against: 0, points: 0, played: 0, atk: 0, grd: 0, last: null })), players: o.seats.map(() => ({ club: null, right: 0, points: 0 })), pupils: o.seats.map((x) => !x.bot) };
    while (s.house.length < 4) s.house.push(pool[0]!); deal(s, r); return s;
  },
  clock: (s) => ({ round: s.day === 0 ? 1 : (s.day - 1) * s.turns + s.turn + 1, rounds: 3 * s.turns + 1 }),
  active: () => true,
  check(s, _i, raw) {
    if (s.day > 0) return { act: oneOf(raw, "act", ["but", "garde", "style"] as const) };
    if (field(raw, "act") !== undefined) throw new RuleError("invalide"); return { academie: between(raw, "academie", 0, 3) };
  },
  demand(s, i, c) {
    if ("academie" in c) return null; const club = s.players[i]!.club ?? 0;
    // en terrain, l'académie qui reçoit joue sa propre matière quand elle garde
    if (c.act === "style") return { topic: s.house[club]!.id, difficulty: levelOf(s.base + (club === 0 ? -1 : club === 3 ? 1 : 0)) };
    return { topic: s.variant === "terrain" && c.act === "garde" ? s.house[club]!.id : s.topics[c.act === "but" ? 0 : 1]!.id, difficulty: s.base };
  },
  bot(s, _i, r) { if (s.day === 0) return { academie: r.int(0, 3) }; const x = r.next(); return { act: x < 0.4 ? "style" : x < 0.75 ? "but" : "garde" }; },
  shares: (s, a, b) => s.day > 0 && s.players[a]!.club === s.players[b]!.club,
  camp: (s, i) => s.players[i]!.club,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m]));
    if (s.day === 0) {
      // les élèves d'abord servis dans l'ordre du sort ; une académie pleine envoie vers la moins remplie
      const n = [0, 0, 0, 0], max = cap(s); for (const i of r.shuffle(s.players.map((_, k) => k)).sort((a, b) => Number(!!by.get(b)?.choice) - Number(!!by.get(a)?.choice))) { const c = by.get(i)?.choice, want = c && "academie" in c ? c.academie : -1, club = want >= 0 && n[want]! < max ? want : n.indexOf(Math.min(...n)); n[club]!++; s.players[i]!.club = club; }
      s.players.forEach((p, i) => ev.push({ k: "rejoint", s: i, x: ACADEMIES[p.club!] })); s.day = 1; return { state: s, events: ev, outcome: null };
    }
    const crews = members(s);
    ACADEMIES.forEach((_, c) => {
      const crew = crews[c]!, C = s.clubs[c]!; if (!crew.length) return; const A: number[] = [], G: number[] = [];
      for (const i of crew) {
        const m = by.get(i), a = m?.choice && "act" in m.choice ? m.choice.act : null, ok = !!a && hit(m!); let atk = 0, grd = 0;
        if (ok) { s.players[i]!.right++; if (a === "but") atk = s.r.strike; else if (a === "garde") grd = s.r.lock; else if (c === 0) { atk = s.r.breeze; grd = s.r.breeze * 0.4; } else if (c === 1) grd = s.r.block; else if (c === 2) atk = 1 + s.r.tide * Math.min(4, C.series + 1); else atk = s.r.storm; s.players[i]!.points += Math.round((atk + grd) * 3); ev.push({ k: a === "style" ? "style" : a === "but" ? "frappe" : "verrou", s: i, t: c, n: Math.round((atk + grd) * 10), x: ACADEMIES[c] }); } else ev.push({ k: "rate", s: i, t: c });
        A.push(atk); G.push(grd);
      }
      C.series = crew.filter((i) => { const m = by.get(i); return !!m?.choice && hit(m); }).length * 2 >= crew.length ? C.series + 1 : 0; const home = [c, rivalOf(s.day, c)].map((k) => crews[k]!.some((i) => s.pupils[i])), more = home[0] && !home[1] ? s.r.homeBonus / 100 : 1;
      C.atk += mean(A) * more; C.grd += mean(G) * more;
    });
    if (s.turn < s.turns) { s.turn++; deal(s, r); return { state: s, events: ev, outcome: null }; }
    for (const c of [0, 1, 2, 3]) { const d = rivalOf(s.day, c); if (c > d) continue; const X = s.clubs[c]!, Y = s.clubs[d]!, goal = (a: Club, b: Club) => Math.max(0, Math.round(a.atk - b.grd * 0.75)), x = goal(X, Y), y = goal(Y, X); X.goals += x; X.against += y; Y.goals += y; Y.against += x; X.played++; Y.played++; X.last = [x, y]; Y.last = [y, x]; if (x === y) { for (const C of [X, Y]) if (C.atk + C.grd > 0) C.points++; } else (x > y ? X : Y).points += 3; ev.push({ k: x === y ? "nul" : "victoire", t: x >= y ? c : d, n: Math.max(x, y), s: undefined, o: undefined, x: `${ACADEMIES[x >= y ? c : d]}/${ACADEMIES[x >= y ? d : c]}/${Math.min(x, y)}` }); }
    if (s.day >= 3) return { state: s, events: ev, outcome: end(s) };
    s.day++; s.turn = 1; for (const c of s.clubs) Object.assign(c, { atk: 0, grd: 0, series: 0 }); deal(s, r); ev.push({ k: "journee", n: s.day });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const club = seat === null ? null : s.players[seat]!.club, t = (x: Topic) => ({ topic: x.label, subject: x.subject }), k = (x: number) => Math.round(x * 10) / 10;
    return { phase: s.day === 0 ? "choix" : "match", day: Math.max(1, s.day), days: 3, turn: s.turn, turns: s.turns, club, rival: club === null || s.day === 0 ? null : rivalOf(s.day, club), free: [0, 1, 2, 3], attaque: t(s.topics[0]!), garde: t(s.variant === "terrain" && club !== null ? s.house[club]! : s.topics[1]!), house: s.house.map(t), clubs: s.clubs.map((c) => ({ points: c.points, goals: c.goals, against: c.against, played: c.played, atk: k(c.atk), grd: k(c.grd), series: c.series, last: c.last })), table: table(s), members: members(s), players: s.players.map((p) => ({ club: p.club, points: p.points })) };
  },
};

function end(s: LigueState): Outcome {
  const t = table(s).filter((c) => s.players.some((p) => p.club === c)), won = (p: Player) => p.club === t[0] && p.right > 0, ranks = rankBy(s.players.map((p) => [-t.indexOf(p.club!), p.points])), top = Math.max(...s.players.filter((p) => p.club === t[0]).map((p) => p.points));
  return { won: s.players.some(won), reason: "saison-finie", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.points + 3 * p.right, stars: stars(won(p), s.clubs[t[0]!]!.points >= 7, p.points === top) })) };
}
