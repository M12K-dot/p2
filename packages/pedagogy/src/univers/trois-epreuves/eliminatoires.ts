/**
 * Éliminatoires (ligue). Les duels sont tirés au sort devant toute la promotion : deux victoires
 * et l'on est reçu, deux défaites et l'on s'arrête.
 *
 * Un duel dure quelques échanges, sur une matière tirée elle aussi. À chaque échange, on choisit
 * un geste puis on répond. Réponse fausse : rien. Réponse juste : deux touches, trois si le geste
 * prend l'autre à revers, une seule s'il est pris. La rafale passe à travers la liane, la liane
 * enserre le roc, le roc arrête la rafale. Chacun a son geste préféré : regarder les échanges
 * d'avant aide à deviner le suivant.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { duelDe, gagneA, paires, type Duel } from "./duel";
import { etoiles } from "./trio";

export const EliminatoiresRules = z.object({ exchanges: z.int().min(1).max(6).default(3), shortExchanges: z.int().min(1).max(4).default(2), touch: z.int().min(1).max(5).default(2), edge: z.int().min(0).max(3).default(1) });
type R = z.infer<typeof EliminatoiresRules>;
export const GESTES = ["rafale", "liane", "roc"] as const;
export type Geste = (typeof GESTES)[number];
/** Vrai si `a` prend `b` à revers. */
export const bat = (a: Geste, b: Geste) => (GESTES.indexOf(a) + 1) % 3 === GESTES.indexOf(b);
type Combattant = { wins: number; losses: number; touches: number; right: number; past: Geste[]; favori: Geste };
export type EliminatoiresState = { r: R; base: Difficulty; variant: string; draw: number; exchange: number; exchanges: number; topics: Topic[]; duels: Duel[]; fighters: Combattant[]; results: { draw: number; w: number; l: number | null }[] };
export type EliminatoiresChoice = { geste: Geste };
export type EliminatoiresView = {
  draw: number; draws: number; exchange: number; exchanges: number; topic: string; subject: string; foe: number | null; alone: boolean; me: { wins: number; losses: number } | null;
  duels: { a: number; b: number | null; sa: number; sb: number }[]; fighters: { wins: number; losses: number; past: Geste[]; state: "en-lice" | "recu" | "arrete" }[]; results: { draw: number; w: number; l: number | null }[];
};
const DRAWS = 3, etat = (f: Combattant) => (f.wins >= 2 ? "recu" : f.losses >= 2 ? "arrete" : "en-lice");
function tirage(s: EliminatoiresState, r: Rng): Duel[] {
  // on tire d'abord entre ceux qui ont le même bilan
  const live = r.shuffle(s.fighters.map((_, i) => i).filter((i) => etat(s.fighters[i]!) === "en-lice"));
  return paires(live.sort((a, b) => s.fighters[b]!.wins - s.fighters[b]!.losses - (s.fighters[a]!.wins - s.fighters[a]!.losses)));
}

export const eliminatoires: Engine<EliminatoiresState, EliminatoiresChoice, EliminatoiresView, R> = {
  rules: EliminatoiresRules, variants: ["classique", "masque"], seats: { min: 2, max: 40, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), exchanges = o.short ? o.rules.shortExchanges : o.rules.exchanges;
    const s: EliminatoiresState = { r: o.rules, base: o.difficulty, variant: o.variant, draw: 1, exchange: 1, exchanges, topics: drawTopics(o.topics, exchanges * DRAWS, r), duels: [], results: [], fighters: o.seats.map(() => ({ wins: 0, losses: 0, touches: 0, right: 0, past: [], favori: r.pick(GESTES) })) };
    s.duels = tirage(s, r); return s;
  },
  clock: (s) => ({ round: (s.draw - 1) * s.exchanges + s.exchange, rounds: DRAWS * s.exchanges }),
  active: (s, i) => !!duelDe(s.duels, i),
  check(_, _i, raw) { const g = GESTES.find((x) => x === field(raw, "geste")); if (!g) throw new RuleError("invalide"); return { geste: g }; },
  demand: (s) => ({ topic: s.topics[(s.draw - 1) * s.exchanges + s.exchange - 1]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.fighters[i]!, d = duelDe(s.duels, i), foe = d && (d.a === i ? d.b : d.a), past = foe === null || foe === undefined ? [] : s.fighters[foe]!.past;
    if (past.length && r.next() < 0.3) return { geste: GESTES.find((g) => bat(g, past.at(-1)!))! };
    return { geste: r.next() < 0.45 ? me.favori : r.pick(GESTES) };
  },
  // chacun joue pour lui seul
  camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], move = (i: number) => moves.find((m) => m.seat === i);
    const points = (mine: ReturnType<typeof move>, theirs: Geste | null) => { if (!mine?.choice || !hit(mine)) return 0; const g = mine.choice.geste; return Math.max(0, s.r.touch + (theirs === null ? 0 : bat(g, theirs) ? s.r.edge : bat(theirs, g) ? -s.r.edge : 0)); };
    for (const d of s.duels) {
      const a = move(d.a), b = d.b === null ? undefined : move(d.b), ga = a?.choice?.geste ?? null, gb = d.b === null ? r.pick(GESTES) : (b?.choice?.geste ?? null);
      const pa = points(a, gb), pb = d.b === null ? (r.next() < 0.55 ? s.r.touch : 0) : points(b, ga);
      d.sa += pa; d.sb += pb; d.fa += pa ? a!.strength : 0; d.fb += pb ? (b?.strength ?? 0.5) : 0;
      for (const [i, g, p, m] of [[d.a, ga, pa, a], [d.b, gb, pb, b]] as const) { if (i === null) continue; const f = s.fighters[i]!; if (g) f.past.push(g); f.touches += p; if (m?.choice && hit(m)) f.right++; }
      const face = d.b === null ? {} : { o: d.b };
      if (ga) ev.push(a && hit(a) ? { k: "geste", s: d.a, ...face, x: ga, n: pa } : { k: "geste-rate", s: d.a, ...face, x: ga });
      if (gb && d.b !== null) ev.push(b && hit(b) ? { k: "geste", s: d.b, o: d.a, x: gb, n: pb } : { k: "geste-rate", s: d.b, o: d.a, x: gb }); else if (d.b === null) ev.push(pb ? { k: "maitre", o: d.a, x: gb!, n: pb } : { k: "maitre-rate", o: d.a, x: gb! });
    }
    if (s.exchange < s.exchanges) { s.exchange++; return { state: s, events: ev, outcome: null }; }
    for (const d of s.duels) {
      // aucune touche des deux côtés : personne ne mérite la victoire
      if (d.b !== null && !d.sa && !d.sb) { for (const i of [d.a, d.b]) { s.fighters[i]!.losses++; if (etat(s.fighters[i]!) !== "en-lice") ev.push({ k: etat(s.fighters[i]!), s: i }); } s.results.push({ draw: s.draw, w: -1, l: d.a }, { draw: s.draw, w: -1, l: d.b }); ev.push({ k: "nul", s: d.a, o: d.b }); continue; }
      const a = gagneA(d, r), w = a ? d.a : d.b, l = a ? d.b : d.a; s.results.push({ draw: s.draw, w: w ?? -1, l });
      if (w !== null) { s.fighters[w]!.wins++; ev.push({ k: "vainqueur", s: w, ...(l === null ? {} : { o: l }) }); } else ev.push({ k: "maitre-gagne", o: d.a });
      if (l !== null) s.fighters[l]!.losses++;
      for (const i of [d.a, d.b]) if (i !== null && etat(s.fighters[i]!) !== "en-lice") ev.push({ k: etat(s.fighters[i]!), s: i });
    }
    s.duels = [];
    if (s.draw < DRAWS) { s.draw++; s.exchange = 1; s.duels = tirage(s, r); if (s.duels.length) ev.push({ k: "tirage", n: s.draw }); }
    return { state: s, events: ev, outcome: s.duels.length ? null : end(s) };
  },
  view(s, seat) {
    const d = seat === null ? undefined : duelDe(s.duels, seat), t = s.topics[Math.min(s.topics.length, (s.draw - 1) * s.exchanges + s.exchange) - 1]!, me = seat === null ? null : s.fighters[seat]!;
    return {
      draw: s.draw, draws: DRAWS, exchange: s.exchange, exchanges: s.exchanges, topic: t.label, subject: t.subject, foe: d ? (d.a === seat ? d.b : d.a) : null, alone: !!d && d.b === null, me: me ? { wins: me.wins, losses: me.losses } : null,
      // « masqué » : on ne voit pas les gestes passés de l'autre
      duels: s.duels.map(({ a, b, sa, sb }) => ({ a, b, sa, sb })), results: s.results.map((x) => ({ ...x })), fighters: s.fighters.map((f, i) => ({ wins: f.wins, losses: f.losses, past: s.variant === "masque" && i !== seat ? [] : f.past.slice(-6), state: etat(f) })),
    };
  },
};

function end(s: EliminatoiresState): Outcome {
  const val = s.fighters.map((f) => f.wins * 1000 - f.losses * 100 + f.touches), rank = val.map((v) => 1 + val.filter((x) => x > v).length);
  return { won: s.fighters.some((f) => f.wins >= 2), reason: "promotion-affichee", results: s.fighters.map((f, i) => ({ seat: i, won: f.wins >= 2, rank: rank[i]!, score: f.wins * 15 + f.touches, stars: etoiles(f.wins >= 2, f.losses === 0, rank[i] === 1) })) };
}
