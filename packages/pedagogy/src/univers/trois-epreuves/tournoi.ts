/**
 * Tournoi Final (ligue). Un tableau, un temps de préparation avant chaque duel, un champion.
 *
 * Personne ne sort : le battu continue dans le tableau des places, et finit avec un rang.
 * Avant un duel, on s'entraîne sur un des trois terrains, on observe son adversaire ou on
 * reprend son souffle. Pendant le duel, on annonce en même temps le terrain que l'on attaque
 * et celui que l'on protège. Un terrain protégé rend une touche de moins, un terrain travaillé
 * en donne une de plus.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { duelDe, gagneA, paires, type Duel } from "./duel";
import { etoiles } from "./trio";

export const TournoiRules = z.object({ exchanges: z.int().min(1).max(5).default(3), shortExchanges: z.int().min(1).max(4).default(2), touch: z.int().min(1).max(5).default(2), train: z.int().min(0).max(3).default(1), guard: z.int().min(0).max(3).default(1), breath: z.int().min(0).max(3).default(1) });
type R = z.infer<typeof TournoiRules>;
type Joueur = { path: number[]; trained: number | null; watching: boolean; breath: boolean; touches: number; right: number; lastGuard: number | null };
export type TournoiState = { r: R; base: Difficulty; variant: string; stage: number; stages: number; phase: "prep" | "duel"; exchange: number; exchanges: number; topics: Topic[]; duels: Duel[]; players: Joueur[]; history: { stage: number; a: number; b: number | null; sa: number; sb: number; w: number | null }[] };
export type TournoiChoice = { entraine: number } | { observe: true } | { souffle: true } | { at: number; garde: number };
export type TournoiView = {
  stage: number; stages: number; phase: "prep" | "duel"; exchange: number; exchanges: number; fields: { topic: string; subject: string }[]; foe: number | null; alone: boolean;
  me: { trained: number | null; watching: boolean; breath: boolean; path: number[]; /** Place encore possible : de `from` à `to`. */ from: number; to: number } | null;
  /** Ce que mon observation m'apprend de l'autre. */ spied: { trained: number | null; lastGuard: number | null } | null;
  duels: { a: number; b: number | null; sa: number; sb: number }[]; players: { path: number[] }[]; history: { stage: number; a: number; b: number | null; sa: number; sb: number; w: number | null }[];
};
const FIELDS = 3;
const fieldsOf = (s: TournoiState) => s.topics.slice((s.stage - 1) * FIELDS, s.stage * FIELDS);
const value = (p: Joueur) => p.path.reduce((v, x) => v * 2 + x, 0);
/** Ceux qui ont le même parcours se rencontrent ; un effectif impair fait glisser le dernier vers le groupe suivant. */
const tableau = (s: TournoiState, order: readonly number[]) => paires([...order].sort((a, b) => value(s.players[b]!) - value(s.players[a]!)));

export const tournoi: Engine<TournoiState, TournoiChoice, TournoiView, R> = {
  rules: TournoiRules, variants: ["classique", "brouillard"], seats: { min: 2, max: 16, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, stages = Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));
    const s: TournoiState = { r: o.rules, base: o.difficulty, variant: o.variant, stage: 1, stages, phase: "prep", exchange: 1, exchanges: o.short ? o.rules.shortExchanges : o.rules.exchanges, topics: Array.from({ length: stages }, () => drawTopics(o.topics, FIELDS, r)).flat(), duels: [], history: [], players: o.seats.map(() => ({ path: [], trained: null, watching: false, breath: false, touches: 0, right: 0, lastGuard: null })) };
    s.duels = tableau(s, r.shuffle(o.seats.map((_, i) => i))); return s;
  },
  clock: (s) => ({ round: (s.stage - 1) * (s.exchanges + 1) + (s.phase === "prep" ? 1 : 1 + s.exchange), rounds: s.stages * (s.exchanges + 1) }),
  active: () => true,
  check(s, _i, raw) {
    if (s.phase === "prep") {
      if (field(raw, "observe") === true) return { observe: true };
      if (field(raw, "souffle") === true) return { souffle: true };
      return { entraine: asIndex(field(raw, "entraine"), FIELDS) };
    }
    return { at: asIndex(field(raw, "at"), FIELDS), garde: asIndex(field(raw, "garde"), FIELDS) };
  },
  demand(s, _i, c) {
    if ("entraine" in c) return { topic: fieldsOf(s)[c.entraine]!.id, difficulty: s.base };
    if ("at" in c) return { topic: fieldsOf(s)[c.at]!.id, difficulty: levelOf(s.base + (s.stage === s.stages && s.stages > 1 ? 1 : 0)) };
    return { topic: null, difficulty: levelOf(s.base - 1) };
  },
  bot(s, i, r) {
    const me = s.players[i]!, d = duelDe(s.duels, i), foe = d && (d.a === i ? d.b : d.a), f = foe === null || foe === undefined ? null : s.players[foe]!;
    if (s.phase === "prep") { const x = r.next(); return x < 0.6 ? { entraine: r.int(0, 2) } : x < 0.8 ? { observe: true } : { souffle: true }; }
    return { at: me.trained !== null && r.next() < 0.6 ? me.trained : r.int(0, 2), garde: me.watching && f?.trained !== null && f ? f.trained! : r.int(0, 2) };
  },
  // chacun joue pour lui seul
  camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], move = (i: number) => moves.find((m) => m.seat === i);
    for (const m of moves) if (m.choice && hit(m)) s.players[m.seat]!.right++;
    if (s.phase === "prep") {
      for (const m of moves) {
        const p = s.players[m.seat]!, c = m.choice; if (!c) continue;
        if (!hit(m)) { ev.push({ k: "prep-rate", s: m.seat, to: [m.seat] }); continue; }
        if ("entraine" in c) { p.trained = c.entraine; ev.push({ k: "entraine", s: m.seat, t: c.entraine, to: [m.seat] }); }
        if ("observe" in c) { p.watching = true; ev.push({ k: "observe", s: m.seat, to: [m.seat] }); }
        if ("souffle" in c) p.breath = true;
      }
      for (const d of s.duels) { if (s.players[d.a]!.breath) { d.sa += s.r.breath; ev.push({ k: "souffle", s: d.a, n: s.r.breath }); } if (d.b !== null && s.players[d.b]!.breath) { d.sb += s.r.breath; ev.push({ k: "souffle", s: d.b, n: s.r.breath }); } }
      s.phase = "duel"; s.exchange = 1; ev.push({ k: "gong" });
      return { state: s, events: ev, outcome: null };
    }
    for (const d of s.duels) {
      const ma = move(d.a), mb = d.b === null ? undefined : move(d.b), A = ma?.choice && "at" in ma.choice ? ma.choice : null, B = d.b === null ? { at: r.int(0, 2), garde: r.int(0, 2) } : mb?.choice && "at" in mb.choice ? mb.choice : null;
      const touch = (m: typeof ma, c: typeof A, who: number, other: typeof B) => (c && m && hit(m) ? Math.max(0, s.r.touch + (s.players[who]!.trained === c.at ? s.r.train : 0) - (other?.garde === c.at ? s.r.guard : 0)) : 0);
      const pa = touch(ma, A, d.a, B), pb = d.b === null ? (r.next() < 0.55 ? s.r.touch : 0) : touch(mb, B, d.b, A);
      d.sa += pa; d.sb += pb; d.fa += pa ? ma!.strength : 0; d.fb += pb ? (mb?.strength ?? 0.5) : 0; s.players[d.a]!.touches += pa; if (d.b !== null) s.players[d.b]!.touches += pb;
      if (A) { s.players[d.a]!.lastGuard = A.garde; const face = d.b === null ? {} : { o: d.b }; ev.push(ma && hit(ma) ? { k: "assaut", s: d.a, ...face, t: A.at, n: pa, ...(B?.garde === A.at ? { x: "garde" } : {}) } : { k: "assaut-rate", s: d.a, ...face, t: A.at }); }
      if (B) { if (d.b !== null) s.players[d.b]!.lastGuard = B.garde; ev.push(d.b === null ? (pb ? { k: "maitre", o: d.a, t: B.at, n: pb } : { k: "maitre-rate", o: d.a, t: B.at }) : mb && hit(mb) ? { k: "assaut", s: d.b, o: d.a, t: B.at, n: pb, ...(A?.garde === B.at ? { x: "garde" } : {}) } : { k: "assaut-rate", s: d.b, o: d.a, t: B.at }); }
    }
    if (s.exchange < s.exchanges) { s.exchange++; return { state: s, events: ev, outcome: null }; }
    const next: number[] = [];
    for (const d of s.duels) {
      const a = gagneA(d, r), w = a ? d.a : d.b, l = a ? d.b : d.a; s.history.push({ stage: s.stage, a: d.a, b: d.b, sa: d.sa, sb: d.sb, w });
      for (const [i, x] of [[w, 1], [l, 0]] as const) if (i !== null) { s.players[i]!.path.push(x); next.push(i); }
      ev.push(w === null ? { k: "maitre-gagne", o: d.a } : { k: "vainqueur", s: w, ...(l === null ? {} : { o: l }) });
    }
    if (s.stage >= s.stages) { s.duels = []; return { state: s, events: ev, outcome: end(s) }; }
    s.stage++; s.phase = "prep"; s.exchange = 1; for (const p of s.players) { p.trained = null; p.watching = false; p.breath = false; }
    s.duels = tableau(s, next); ev.push({ k: "tableau", n: s.stage });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const d = seat === null ? undefined : duelDe(s.duels, seat), foe = d ? (d.a === seat ? d.b : d.a) : null, me = seat === null ? null : s.players[seat]!, F = foe === null ? null : s.players[foe]!, size = 2 ** s.stages, span = me ? size / 2 ** me.path.length : 0, from = me ? 1 + (2 ** me.path.length - 1 - value(me)) * span : 0;
    return {
      stage: s.stage, stages: s.stages, phase: s.phase, exchange: s.exchange, exchanges: s.exchanges, 
      // « brouillard » : on se prépare sans savoir ce qui pousse sur chaque terrain
      fields: fieldsOf(s).map((t) => (s.variant === "brouillard" && s.phase === "prep" ? { topic: "", subject: "" } : { topic: t.label, subject: t.subject })), foe, alone: !!d && d.b === null,
      me: me ? { trained: me.trained, watching: me.watching, breath: me.breath, path: [...me.path], from, to: Math.min(s.players.length, from + span - 1) } : null, spied: me?.watching && F && s.phase === "duel" ? { trained: F.trained, lastGuard: s.exchange > 1 ? F.lastGuard : null } : null,
      duels: s.duels.map(({ a, b, sa, sb }) => ({ a, b, sa, sb })), players: s.players.map((p) => ({ path: [...p.path] })), history: s.history.map((h) => ({ ...h })),
    };
  },
};

function end(s: TournoiState): Outcome {
  const val = s.players.map((p) => value(p) * 1000 + p.touches), rank = val.map((v) => 1 + val.filter((x) => x > v).length), some = s.players.some((p) => p.touches > 0);
  return { won: some, reason: some ? "champion" : "aucun-champion", results: s.players.map((p, i) => { const won = some && rank[i] === 1 && p.touches > 0; return { seat: i, won, rank: rank[i]!, score: p.path.reduce((a, b) => a + b, 0) * 20 + p.touches * 2 + p.right, stars: won ? etoiles(true, true, true) : rank[i]! <= 3 && p.touches > 0 ? 1 : 0 }; }) };
}
