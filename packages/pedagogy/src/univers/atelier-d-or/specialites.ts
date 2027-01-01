/**
 * La Bataille des spécialités. Chacun ouvre un stand pour SA matière et se dispute les visiteurs du salon. EXPOSER :
 * choisir, entre deux arguments, celui qui tient, puis répondre dans sa matière ; plus on vise haut, plus on attire.
 * DÉFIER : répondre dans la matière d'un rival pour lui prendre du public, moins s'il vient de bien exposer.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { carte, dur, juste, lit, mains, piece, podium, stockDe, type Carte, type Main, type Piece } from "./etabli";
import type { Stock } from "./matiere";

export const SpecialitesRules = z.object({ rounds: z.int().min(4).max(10).default(6), shortRounds: z.int().min(3).max(8).default(4), crowd: z.int().min(2).max(12).default(6), steal: z.int().min(1).max(6).default(3), held: z.int().min(0).max(4).default(1), draw: z.int().min(0).max(4).default(1) });
type R = z.infer<typeof SpecialitesRules>;
type Siege = Main & { champ: number | null; public: number; bien: number };
export type SpecialitesState = { r: R; variant: string; base: Difficulty; stock: Stock; /** Spécialités possibles : notions de chaque champ. */ champs: { subject: string; label: string; notions: number[] }[]; centre: number; round: number; rounds: number; args: [Piece, Piece][][]; seats: Siege[]; over: boolean };
export type SpecialitesChoice = { champ: number } | { expose: 1 | 2 | 3; arg: 0 | 1 } | { defie: number };
export type SpecialitesView = { round: number; rounds: number; phase: "choix" | "salon"; champs: { subject: string; label: string }[]; stands: { champ: number | null; public: number }[]; centre: number; args: [Carte, Carte] | null; /** Visiteurs d'un exposé court, d'un défi, et d'un défi contre un exposé qui a tenu. */ gains: { expose: number; defi: number; tenu: number } };
const argsDe = (s: SpecialitesState, i: number): [Piece, Piece] => { const c = s.args[s.seats[i]!.champ!]!; return c[(s.round + i) % c.length]!; };
const notionDe = (s: SpecialitesState, champ: number, i: number) => { const n = s.champs[champ]!.notions; return s.stock.notions[n[(s.round + i) % n.length]!]!; };

export const specialites: Engine<SpecialitesState, SpecialitesChoice, SpecialitesView, R> = {
  rules: SpecialitesRules, variants: ["classique", "salon-bonde"], seats: { min: 2, max: 16, fill: 5 }, teams: 0,
  stock: () => ({ notions: 8, faits: 3, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), subjects = [...new Set(stock.notions.map((n) => n.subject))], all = stock.notions.map((_, i) => i);
    // trois matières au moins, sinon chaque leçon devient une spécialité
    const champs = (subjects.length >= 3 ? subjects.map((x) => ({ subject: x, label: "", notions: all.filter((i) => stock.notions[i]!.subject === x) })) : all.slice(0, 6).map((i) => ({ subject: stock.notions[i]!.subject, label: stock.notions[i]!.label, notions: [i] }))).slice(0, 8);
    const args = champs.map((c) => { const f = r.shuffle(stock.faits.flatMap((x, i) => (c.notions.includes(x.n) ? [i] : []))); return Array.from({ length: Math.max(1, Math.min(10, f.length)) }, (_, k): [Piece, Piece] => { const a = piece(stock, f[k % f.length]!, true, r), b = piece(stock, f[(k + 1) % f.length]!, false, r); return r.next() < 0.5 ? [a, b] : [b, a]; }); });
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, champs, args, centre: o.seats.length * o.rules.crowd * (o.variant === "salon-bonde" ? 2 : 1), round: 1, rounds: 1 + (o.short ? o.rules.shortRounds : o.rules.rounds), seats: mains(o).map((m) => ({ ...m, champ: null, public: 0, bien: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (s.round === 1) return { champ: asIndex(field(raw, "champ"), s.champs.length) };
    const d = field(raw, "defie"); if (d !== undefined) { const defie = asIndex(d, s.seats.length); if (defie === i) throw new RuleError("soi-meme"); if (!s.seats[defie]!.public) throw new RuleError("stand-vide"); return { defie }; }
    return { expose: (asIndex(typeof field(raw, "expose") === "number" ? (field(raw, "expose") as number) - 1 : undefined, 3) + 1) as 1 | 2 | 3, arg: asIndex(field(raw, "arg"), 2) as 0 | 1 };
  },
  demand(s, i, c) { if ("champ" in c) return null; if ("defie" in c) return { topic: notionDe(s, s.seats[c.defie]!.champ!, i).topic, difficulty: dur(s.base + 1) }; return { topic: notionDe(s, s.seats[i]!.champ!, i).topic, difficulty: dur(s.base + c.expose - 1) }; },
  bot(s, i, r) {
    const me = s.seats[i]!; if (s.round === 1) return { champ: (i + r.int(0, s.champs.length - 1)) % s.champs.length };
    const rich = s.seats.map((x, k) => ({ k, n: x.public })).filter((x) => x.k !== i && x.n > 0).sort((x, y) => y.n - x.n)[0]; if (rich && rich.n >= me.public && r.next() < (s.centre > 0 ? 0.2 : 0.55)) return { defie: rich.k };
    const pair = argsDe(s, i), good = juste(pair[0]) ? 0 : 1; return { expose: (me.skill > 0.75 ? r.pick([2, 3]) : me.skill > 0.55 ? r.pick([1, 2]) : 1) as 1 | 2 | 3, arg: (lit(me, r) ? good : 1 - good) as 0 | 1 };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.round === 1) { for (const m of moves) if (m.choice && "champ" in m.choice) { s.seats[m.seat]!.champ = m.choice.champ; ev.push({ k: "stand", s: m.seat, t: m.choice.champ }); } s.seats.forEach((x, i) => (x.champ ??= i % s.champs.length)); s.round++; return { state: s, events: ev, outcome: null }; }
    const tient = new Set<number>(), defis: { s: number; o: number }[] = [];
    for (const m of moves) {
      const c = m.choice; if (!c || "champ" in c) continue; if (!hit(m)) { ev.push({ k: "expose-rate", s: m.seat, to: [m.seat] }); continue; }
      if ("defie" in c) { defis.push({ s: m.seat, o: c.defie }); continue; }
      if (!juste(argsDe(prev, m.seat)[c.arg])) { ev.push({ k: "argument-creux", s: m.seat, to: [m.seat] }); continue; }
      const me = s.seats[m.seat]!, want = c.expose + s.r.draw, got = Math.min(want, s.centre); s.centre -= got; me.public += got; me.bien++; tient.add(m.seat); ev.push({ k: "expose", s: m.seat, n: got, t: c.expose });
      // plus personne au centre : on n'attire que des curieux de passage
      if (got < want) { me.public += 1; ev.push({ k: "curieux", s: m.seat, n: 1 }); }
    }
    for (const d of defis) { const n = Math.min(tient.has(d.o) ? s.r.held : s.r.steal, s.seats[d.o]!.public); s.seats[d.o]!.public -= n; s.seats[d.s]!.public += n; s.seats[d.s]!.bien++; ev.push({ k: n ? "defi" : "defi-tenu", s: d.s, o: d.o, n }); }
    if (s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; return { state: s, events: ev, outcome: podium(s.seats.map((x) => x.public), "salon-conquis", "salon-desert", (i, k) => 1 + Number(s.seats[i]!.bien >= s.rounds - 2) + Number(k === 1)) };
  },
  view(s, seat) {
    const pair = seat !== null && s.round > 1 && !s.over ? argsDe(s, seat) : null;
    return { round: s.round, rounds: s.rounds, phase: s.round === 1 ? "choix" : "salon", champs: s.champs.map(({ subject, label }) => ({ subject, label })), stands: s.seats.map((x) => ({ champ: x.champ, public: x.public })), centre: s.centre, args: pair && [carte(s.stock, pair[0]), carte(s.stock, pair[1])], gains: { expose: 1 + s.r.draw, defi: s.r.steal, tenu: s.r.held } };
  },
};
