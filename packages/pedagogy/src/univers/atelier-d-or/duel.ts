/**
 * Le Duel de production. Chacun monte une œuvre de trois pièces, puis les œuvres s'affrontent deux à deux, sans
 * nom. Chaque pièce se choisit entre trois affirmations : plus elle brille, plus la question est dure, et une
 * affirmation fausse ne vaut rien. Au vote, chacun n'a qu'une voix, pour une œuvre qui n'est jamais la sienne.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clone, field, hit, sum, type Engine, type Ev } from "../moteur";
import { carte, dur, faitsNotion, juste, lit, mains, paires, piece, podium, stockDe, type Carte, type Main, type Piece } from "./etabli";
import { POSES } from "./listes";
import type { Stock } from "./matiere";

export const DuelRules = z.object({ duels: z.int().min(1).max(3).default(2), win: z.int().min(0).max(30).default(6), voice: z.int().min(0).max(10).default(1), eye: z.int().min(0).max(20).default(3) });
type R = z.infer<typeof DuelRules>;
type Oeuvre = (number | null)[];
type Manche = { n: number; choix: Piece[][]; paires: [number, number][]; oeuvres: Oeuvre[]; /** Vote de chaque siège : duel, côté. */ votes: ({ d: number; cote: 0 | 1; motif: number } | null)[] };
export type DuelState = { r: R; variant: string; base: Difficulty; stock: Stock; duels: Manche[]; at: number; step: number; seats: (Main & { points: number; wins: number })[]; over: boolean };
export type DuelChoice = { carte: number } | { vote: 0 | 1; motif: number };
type Pose = { carte: Carte; eclat: number };
export type DuelView = { duel: number; duels: number; step: number; phase: "pose" | "vote"; theme: { notion: string; subject: string }; choix: Pose[]; mienne: (Pose | null)[]; /** Les deux œuvres à départager, sans auteur. */ vote: { oeuvres: [(Pose | null)[], (Pose | null)[]] } | null; libre: boolean; points: number[]; wins: number[]; bilan: { moi: number; lui: number; voix: [number, number]; motif: number | null; valeurs: [number, number] } | null };
const valeur = (m: Manche, seat: number) => sum(m.oeuvres[seat]!.map((c, k) => (c !== null && juste(m.choix[k]![c]!) ? c + 1 : 0)));
/** Le duel que juge un siège : jamais le sien. null : il n'y en a pas d'autre. */
const juge = (m: Manche, seat: number): number | null => { const own = m.paires.findIndex((p) => p.includes(seat)), D = m.paires.length; if (own < 0) return D ? seat % D : null; return D < 2 ? null : (own + 1 + (D > 2 && m.paires[own]![1] === seat ? 1 : 0)) % D; };
const posesDe = (s: DuelState, m: Manche, seat: number) => m.oeuvres[seat]!.map((c, k) => (c === null ? null : { carte: carte(s.stock, m.choix[k]![c]!), eclat: c + 1 }));

export const duel: Engine<DuelState, DuelChoice, DuelView, R> = {
  rules: DuelRules, variants: ["classique", "meme-eclat"], seats: { min: 4, max: 16, fill: 4 }, by: 2, teams: 0,
  stock: (o) => ({ notions: o.short ? 1 : o.rules.duels, faits: 6, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), n = o.seats.length, k = o.short ? 1 : o.rules.duels;
    const duels = Array.from({ length: k }, (_, d): Manche => {
      const no = d % stock.notions.length, pool = r.shuffle(faitsNotion(stock, no));
      // dans chaque trio, une ou deux affirmations tiennent ; la plus brillante n'est pas toujours la bonne
      const choix = Array.from({ length: POSES }, (_, c) => { const ok = r.pick([[true, false, true], [false, true, false], [true, true, false], [false, true, true], [true, false, false]]); return ok.map((x, j) => piece(stock, pool[(c * 3 + j) % pool.length]!, x, r)); });
      return { n: no, choix, paires: paires(n, d), oeuvres: Array.from({ length: n }, () => [null, null, null]), votes: Array.from({ length: n }, () => null) };
    });
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, duels, at: 0, step: 1, seats: mains(o).map((m) => ({ ...m, points: 0, wins: 0 })), over: false };
  },
  clock: (s) => ({ round: s.at * (POSES + 1) + s.step, rounds: s.duels.length * (POSES + 1) }),
  active: (s, i) => s.step <= POSES || juge(s.duels[s.at]!, i) !== null,
  check(s, _i, raw) { return s.step <= POSES ? { carte: asIndex(field(raw, "carte"), 3) } : { vote: asIndex(field(raw, "vote"), 2) as 0 | 1, motif: asIndex(field(raw, "motif"), 3) }; },
  demand: (s, _i, c) => ("carte" in c ? { topic: s.stock.notions[s.duels[s.at]!.n]!.topic, difficulty: s.variant === "meme-eclat" ? s.base : dur(s.base + c.carte - 1) } : null),
  bot(s, i, r) {
    const d = s.duels[s.at]!, me = s.seats[i]!;
    if (s.step > POSES) { const [a, b] = d.paires[juge(d, i)!]!, va = valeur(d, a), vb = valeur(d, b), best = va === vb ? r.int(0, 1) : Number(vb > va); return { vote: (lit(me, r) ? best : 1 - best) as 0 | 1, motif: r.int(0, 2) }; }
    const c = d.choix[s.step - 1]!, good = [0, 1, 2].filter((k) => juste(c[k]!)), top = good[good.length - 1]!; return { carte: lit(me, r) ? (me.skill > 0.62 ? top : good[0]!) : r.int(0, 2) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], d = s.duels[s.at]!;
    if (s.step <= POSES) {
      for (const m of moves) { const c = m.choice; if (!c || !("carte" in c)) continue; if (!hit(m)) { ev.push({ k: "pose-ratee", s: m.seat, to: [m.seat] }); continue; } d.oeuvres[m.seat]![s.step - 1] = c.carte; ev.push({ k: "pose", s: m.seat, t: s.step - 1, n: c.carte + 1, to: [m.seat] }); }
      // à tous, un nombre seulement : dire qui a posé quoi trahirait les auteurs au moment du vote
      ev.push({ k: "poses", n: d.oeuvres.filter((x) => x[s.step - 1] !== null).length });
      s.step++; if (s.step > POSES) { ev.push({ k: "au-vote" }); if (d.oeuvres.some((_, i) => juge(d, i) !== null)) return { state: s, events: ev, outcome: null }; } else return { state: s, events: ev, outcome: null };
    }
    for (const m of moves) { const c = m.choice, j = juge(d, m.seat); if (c && "vote" in c && j !== null) d.votes[m.seat] = { d: j, cote: c.vote, motif: c.motif }; }
    d.paires.forEach(([a, b], k) => {
      const voix = [0, 1].map((x) => d.votes.filter((v) => v?.d === k && v.cote === x).length) as [number, number], va = valeur(d, a), vb = valeur(d, b), side = voix[0] === voix[1] ? (va === vb ? null : Number(vb > va)) : Number(voix[1] > voix[0]);
      // une œuvre vide ne gagne rien, même avec des voix
      for (const [x, seat] of [a, b].entries()) { const v = x ? vb : va; if (v > 0) s.seats[seat]!.points += v + voix[x]! * s.r.voice; if (side === x && v > 0) { s.seats[seat]!.points += s.r.win; s.seats[seat]!.wins++; ev.push({ k: "duel-gagne", s: seat, t: k, n: voix[x]! }); } }
      if (side === null) ev.push({ k: "duel-nul", t: k });
      // l'œil juste se paie à qui a posé au moins une pièce
      if (va !== vb) d.votes.forEach((v, i) => { if (v?.d === k && v.cote === Number(vb > va) && d.oeuvres[i]!.some((c) => c !== null)) { s.seats[i]!.points += s.r.eye; ev.push({ k: "bon-oeil", s: i, to: [i] }); } });
    });
    if (s.at + 1 < s.duels.length) { s.at++; s.step = 1; return { state: s, events: ev, outcome: null }; }
    s.over = true; const pts = s.seats.map((x) => x.points);
    return { state: s, events: ev, outcome: podium(pts, "oeuvre-choisie", "aucune-oeuvre", (i, k) => 1 + Number(s.seats[i]!.wins === s.duels.length) + Number(k === 1)) };
  },
  view(s, seat) {
    const d = s.duels[s.at]!, vote = s.step > POSES && !s.over, j = seat === null ? null : juge(d, seat), pair = vote && j !== null ? d.paires[j]! : null, last = s.over ? d : s.at > 0 && s.step <= POSES ? s.duels[s.at - 1]! : null, mine = last && seat !== null ? last.paires.findIndex((p) => p.includes(seat)) : -1;
    const [a, b] = mine >= 0 ? last!.paires[mine]! : [0, 0], x = a === seat ? 0 : 1, voix = (k: number) => last!.votes.filter((v) => v?.d === mine && v.cote === k), motifs = mine >= 0 ? voix(x).map((v) => v!.motif) : [];
    return {
      duel: s.at + 1, duels: s.duels.length, step: s.step, phase: vote ? "vote" : "pose", theme: { notion: s.stock.notions[d.n]!.label, subject: s.stock.notions[d.n]!.subject },
      choix: vote || s.over ? [] : d.choix[s.step - 1]!.map((p, k) => ({ carte: carte(s.stock, p), eclat: k + 1 })), mienne: seat === null ? [] : posesDe(s, d, seat), vote: pair && { oeuvres: [posesDe(s, d, pair[0]), posesDe(s, d, pair[1])] }, libre: vote && j === null,
      points: s.seats.map((p) => p.points), wins: s.seats.map((p) => p.wins),
      // on dit ce qui a plu, jamais ce qui a déplu
      bilan: mine >= 0 ? { moi: voix(x).length, lui: voix(1 - x).length, voix: [voix(0).length, voix(1).length], motif: motifs.length ? [0, 1, 2].reduce((m, k) => (motifs.filter((y) => y === k).length > motifs.filter((y) => y === m).length ? k : m), 0) : null, valeurs: [valeur(last!, seat!), valeur(last!, a === seat ? b : a)] } : null,
    };
  },
};
