/**
 * Le Sacrifice stratégique. Perdre des pierres pour gagner une position.
 *
 * Cinq hauteurs dominent le plateau. Une pierre n'y monte pas seule : il faut en donner
 * plusieurs des siennes, qu'on choisit soi-même. La mise est cachée ; si deux couleurs visent
 * la même hauteur, la plus grosse mise l'emporte et l'autre garde ses pierres. Une hauteur prise
 * se reprend, plus cher. Rater ne coûte rien : on ne donne ses pierres qu'en réussissant.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { RuleError, clamp, clone, field, hit, sum, type Engine, type Ev } from "../moteur";
import { COULEURS, arbitre, ask, abords, bilan, caseOf, choisir, coeur, cote, credite, flou, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, autour, centres, type Carte } from "./plan";

export const SacrificeRules = z.object({ ...rounds(9, 6), /** Valeur d'une hauteur, par pierre qu'elle coûte au départ. */ worth: z.int().min(2).max(10).default(3), /** Pierres de départ. */ start: z.int().min(1).max(6).default(3), /** Pierres qu'on peut ajouter à la mise demandée. */ over: z.int().min(0).max(4).default(2) });
type R = z.infer<typeof SacrificeRules>;
type Hauteur = { at: number; cost: number; value: number };
export type SacrificeState = Coeur & { r: R; peaks: Hauteur[] };
export type SacrificeChoice = { at: number; give?: number[] };
export type SacrificeView = Base & { peaks: Hauteur[]; over: number };

const mine = (s: SacrificeState, c: number) => s.own.flatMap((o, i) => (o === c && !s.peaks.some((p) => p.at === i) ? [i] : []));
const peakAt = (s: SacrificeState, at: number) => s.peaks.find((p) => p.at === at);
const ground = (s: SacrificeState, c: number) => { const all = abords(s, c), flat = all.filter((i) => !peakAt(s, i)); return flat.length ? flat : s.own.flatMap((o, i) => (o === LIBRE && !peakAt(s, i) ? [i] : [])); };
/** Hauteurs qu'une couleur peut viser : elles touchent ses pierres, ne sont pas à elle, et elle a de quoi payer. */
const reach = (s: SacrificeState, c: number) => s.peaks.filter((p) => s.own[p.at] !== c && p.cost <= mine(s, c).length && autour(s.carte)[p.at]!.some((j) => s.own[j] === c)).map((p) => p.at);
const totals = (s: SacrificeState) => Array.from({ length: nCouleurs(s) }, (_, c) => mine(s, c).length + sum(s.peaks.filter((p) => s.own[p.at] === c).map((p) => p.value)));

export const sacrifice: Engine<SacrificeState, SacrificeChoice, SacrificeView, R> = {
  rules: SacrificeRules, variants: ["classique", "sommets"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, w = cote(o.seats.length * n * 0.6 + 12, 7, 12, 1.35), carte: Carte = { forme: "ruche", w, h: w }, s: SacrificeState = { ...coeur(o, r, carte, o.seats.map((_, i) => i % COULEURS)), r: o.rules, peaks: [] };
    const at = (x: number, y: number) => y * w + x, m = Math.floor((w - 1) / 2), e = Math.floor(w / 4), many = s.variant === "sommets";
    const peak = (i: number, cost: number) => { if (!s.peaks.some((p) => p.at === i)) s.peaks.push({ at: i, cost, value: cost * o.rules.worth }); };
    peak(at(m, m), many ? 3 : 4); peak(at(m, e - (w > 8 ? 1 : 0)), 2); peak(at(m, w - 1 - e + (w > 8 ? 1 : 0)), 2); peak(at(e - (w > 8 ? 1 : 0), m), many ? 2 : 3); peak(at(w - 1 - e + (w > 8 ? 1 : 0), m), many ? 2 : 3);
    if (many) { peak(at(e, e), 2); peak(at(w - 1 - e, w - 1 - e), 2); }
    [[0, w - 1], [w - 1, 0], [0, 0], [w - 1, w - 1]].slice(0, nCouleurs(s)).forEach(([x, y], c) => { const near = [at(x!, y!)]; for (const i of near) { if (near.length >= o.rules.start * Math.max(1, Math.ceil(o.seats.length / 8))) break; for (const j of autour(carte)[i]!) if (!near.includes(j) && !peakAt(s, j) && near.length < o.rules.start * Math.max(1, Math.ceil(o.seats.length / 8))) near.push(j); } for (const i of near) s.own[i] = c; });
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, i, raw) {
    const at = caseOf(s, raw), c = s.col[i]!, p = peakAt(s, at);
    if (!p) { refuse(s.own[at] === LIBRE, "case-prise"); refuse(ground(s, c).includes(at), "trop-loin-des-tiennes"); return { at }; }
    refuse(s.own[at] !== c, "deja-a-toi"); refuse(autour(s.carte)[at]!.some((j) => s.own[j] === c), "trop-loin-des-tiennes");
    const give = field(raw, "give"), own = mine(s, c); if (!Array.isArray(give) || give.some((x) => !own.includes(x as number)) || new Set(give).size !== give.length) throw new RuleError("mise-invalide");
    refuse(give.length >= p.cost, "mise-trop-petite"); refuse(give.length <= p.cost + s.r.over, "mise-trop-grande");
    return { at, give: [...(give as number[])].sort((a, b) => a - b) };
  },
  demand: (s, _i, c) => ask(s, c.at, c.give ? 1 : 0),
  bot(s, i, r) {
    const c = s.col[i]!, own = mine(s, c), left = s.rounds - s.round, near = autour(s.carte), xy = centres(s.carte), goals = s.peaks.filter((q) => s.own[q.at] !== c && q.value > q.cost), rival = (at: number) => near[at]!.some((j) => s.own[j]! >= 0 && s.own[j] !== c);
    const far = (x: number) => (goals.length ? Math.min(...goals.map((q) => Math.hypot(xy[q.at]!.x - xy[x]!.x, xy[q.at]!.y - xy[x]!.y))) : 0);
    const at = choisir(r, [...ground(s, c), ...reach(s, c)], (x) => { const p = peakAt(s, x); if (p) return 0.45 * (p.value - p.cost) * (rival(x) && own.length === p.cost ? 0.7 : 1) + (s.own[x]! >= 0 ? 0.8 : 0) + (left < 2 ? 1.5 : 0); return 1.4 - 0.35 * far(x) + (own.length < 3 ? 0.8 : 0); }, flou(s, i, 5.5, 0.5)), p = peakAt(s, at);
    if (!p) return { at };
    // on donne d'abord les pierres les plus éloignées de la hauteur, et une de plus si quelqu'un d'autre la touche
    const n = clamp(p.cost + Number(r.next() < (rival(at) ? 0.6 : 0.15)), p.cost, Math.min(own.length, p.cost + s.r.over));
    return { at, give: [...own].sort((a, b) => Number(near[at]!.includes(a)) - Number(near[at]!.includes(b)) || a - b).slice(0, n) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = []; rates(s, moves, ev);
    const good = moves.filter((m) => m.choice && hit(m));
    for (const p of arbitre(s, good.filter((m) => !m.choice!.give).map((m) => ({ seat: m.seat, at: m.choice!.at, strength: m.strength })), ev)) { s.own[p.at] = p.col; credite(s, p.seats, 10); for (const i of p.seats) ev.push({ k: "pose", s: i, t: p.at }); }
    const gone = new Set<number>();
    for (const p of [...s.peaks].sort((a, b) => b.value - a.value || a.at - b.at)) {
      // deux joueurs d'une même couleur ne donnent pas deux fois la même pierre : seule la plus grosse mise compte
      const bids = good.filter((m) => m.choice!.give && m.choice!.at === p.at).map((m) => ({ m, c: s.col[m.seat]!, n: m.choice!.give!.length })).sort((a, b) => b.n - a.n || b.m.strength - a.m.strength || a.m.seat - b.m.seat), top = bids[0];
      if (!top) continue;
      const rival = bids.find((b) => b.c !== top.c);
      if (rival && rival.n === top.n && Math.abs(rival.m.strength - top.m.strength) < 1e-9) { ev.push({ k: "mise-egale", t: p.at, n: top.n }); continue; }
      if (top.m.choice!.give!.some((x) => gone.has(x))) { ev.push({ k: "mise-perdue", s: top.m.seat, t: p.at }); continue; }
      const had = s.own[p.at]!; for (const x of top.m.choice!.give!) { gone.add(x); s.own[x] = LIBRE; }
      s.own[p.at] = top.c; s.points[top.m.seat]! += 5 * p.value; ev.push({ k: "sacrifice", s: top.m.seat, t: p.at, n: top.n, x: top.m.choice!.give!.join(",") });
      if (had >= 0) ev.push({ k: "hauteur-reprise", s: top.m.seat, t: p.at, o: had });
      s.peaks.find((q) => q.at === p.at)!.cost = p.cost + 2;
      for (const b of bids) if (b.c !== top.c) ev.push({ k: "mise-battue", s: b.m.seat, t: p.at, n: b.n });
    }
    const done = s.round >= s.rounds; if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "hauteurs", marge: 6 }) };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : [...ground(s, s.col[i]!), ...reach(s, s.col[i]!)], totals(s)), peaks: s.peaks.map((p) => ({ ...p })), over: s.r.over }),
};
