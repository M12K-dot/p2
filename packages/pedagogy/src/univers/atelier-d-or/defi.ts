/**
 * Le Défi de création. Un thème tombe ; chacun choisit SA forme (exposé, schéma ou problème), puis la monte
 * case par case. Une bonne réponse soude une étiquette ; au fil d'or, la question est plus dure et la soudure
 * vaut plus. Après chaque soudure, la cloche dit tout bas combien de cases sonnent juste. Noté en carats, sur 24.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { dur, lit, mains, seuil, stockDe, type Main } from "./etabli";
import { bonne, compte, justes, planDe, planView, tient, type Plan, type PlanView } from "./formes";
import { CARATS, FORMES } from "./listes";
import type { Stock } from "./matiere";

export const DefiRules = z.object({ spare: z.int().min(1).max(6).default(3), shortSpare: z.int().min(0).max(4).default(2), wire: z.int().min(0).max(3).default(1), finish: z.int().min(0).max(8).default(4), par: z.int().min(6).max(24).default(13) });
type R = z.infer<typeof DefiRules>;
type Case = { p: number; fil: boolean };
type Siege = Main & { forme: number | null; cases: (Case | null)[] };
export type DefiState = { r: R; variant: string; base: Difficulty; stock: Stock; theme: number; plans: Plan[]; round: number; rounds: number; seats: Siege[]; over: boolean };
export type DefiChoice = { forme: number } | { case: number; piece: number; fil: boolean };
export type DefiView = { theme: { subject: string; notion: string }; round: number; rounds: number; phase: "forme" | "montage"; forme: number | null; plan: PlanView | null; cases: (Case | null)[]; sonne: number | null; /** Ce que chaque établi montre aux autres : rien que des cases pleines. */ etablis: { forme: number | null; pleines: number; fil: number; carats: number | null }[]; par: number; solution: boolean[] | null; /** L'œuvre juste, à la fin. */ bon: (string | null)[] | null };
const carats = (s: DefiState, x: Siege): number => {
  if (x.forme === null) return 0;
  const p = s.plans[x.forme]!, ok = justes(p, x.cases.map((c) => c?.p ?? null)), n = compte(ok); if (!n) return 0;
  const fil = x.cases.filter((c, i) => c?.fil && ok[i]).length, full = n === p.cases.length;
  return Math.min(CARATS, Math.round((16 * n) / p.cases.length) + Math.round((4 * fil * s.r.wire) / p.cases.length) + (full ? s.r.finish : 0));
};

export const defi: Engine<DefiState, DefiChoice, DefiView, R> = {
  rules: DefiRules, variants: ["classique", "tout-au-fil"], seats: { min: 1, max: 12, fill: 4 }, teams: 0,
  stock: () => ({ notions: 4, faits: 3, methodes: 2, pieges: 2 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), plans = FORMES.map((f) => planDe(stock, f, 0, r));
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, theme: 0, plans, round: 1, rounds: 1 + 4 + (o.short ? o.rules.shortSpare : o.rules.spare), seats: mains(o).map((m) => ({ ...m, forme: null, cases: [] })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const me = s.seats[i]!; if (me.forme === null) return { forme: asIndex(field(raw, "forme"), s.plans.length) };
    const p = s.plans[me.forme]!, c = asIndex(field(raw, "case"), p.cases.length), piece = asIndex(field(raw, "piece"), p.bac.length);
    return { case: c, piece, fil: s.variant === "tout-au-fil" || field(raw, "fil") === true };
  },
  demand: (s, i, c) => ("forme" in c ? null : { topic: s.stock.notions[s.plans[s.seats[i]!.forme!]!.n]!.topic, difficulty: dur(s.base + Number(c.fil && s.variant !== "tout-au-fil")) }),
  bot(s, i, r) {
    const me = s.seats[i]!; if (me.forme === null) return { forme: r.int(0, s.plans.length - 1) };
    const p = s.plans[me.forme]!, now = me.cases.map((c) => c?.p ?? null), vide = p.cases.map((_, c) => c).filter((c) => now[c] == null), ok = justes(p, now), at = vide[0] ?? ok.findIndex((x) => !x), c = at >= 0 ? at : Math.max(0, me.cases.findIndex((x) => !x?.fil)), good = tient(p, now, c);
    const piece = (good.length && lit(me, r) ? good[0]! : r.int(0, p.bac.length - 1)), fil = r.next() < me.skill - 0.45;
    // tout sonne juste : il repolit une case au lieu de la gâcher
    return at < 0 ? { case: c, piece: now[c]!, fil: true } : { case: c, piece, fil };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue;
      if ("forme" in c) { me.forme = c.forme; me.cases = s.plans[c.forme]!.cases.map(() => null); ev.push({ k: "forme", s: m.seat, t: c.forme }); continue; }
      if (!hit(m)) { ev.push({ k: "soudure-ratee", s: m.seat, to: [m.seat] }); continue; }
      me.cases[c.case] = { p: c.piece, fil: c.fil };
      const n = compte(justes(s.plans[me.forme!]!, me.cases.map((x) => x?.p ?? null)));
      ev.push({ k: "soude", s: m.seat, t: c.case, n: Number(c.fil) }, { k: "sonne", s: m.seat, n, to: [m.seat] });
    }
    // qui n'a pas choisi de forme à temps reçoit l'exposé
    if (s.round === 1) for (const x of s.seats) if (x.forme === null) { x.forme = 0; x.cases = s.plans[0]!.cases.map(() => null); }
    if (s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; const pts = s.seats.map((x) => carats(s, x)), won = pts.map((p) => p >= s.r.par);
    pts.forEach((p, i) => { if (won[i]) ev.push({ k: "poincon", s: i, n: p }); });
    return { state: s, events: ev, outcome: seuil(pts, won, "pieces-d-or", "pieces-a-reprendre", (i) => 1 + Number(pts[i]! >= 19) + Number(pts[i]! >= 23)) };
  },
  view(s, seat) {
    const me = seat === null ? null : s.seats[seat]!, p = me && me.forme !== null ? s.plans[me.forme]! : null, t = s.stock.notions[s.theme]!, ok = p && justes(p, me!.cases.map((c) => c?.p ?? null));
    return {
      theme: { subject: t.subject, notion: t.label }, round: s.round, rounds: s.rounds, phase: s.round === 1 ? "forme" : "montage", forme: me?.forme ?? null, plan: p && planView(s.stock, p), cases: clone(me?.cases ?? []), sonne: me?.cases.some(Boolean) && ok ? compte(ok) : null,
      etablis: s.seats.map((x, i) => ({ forme: x.forme, pleines: x.cases.filter(Boolean).length, fil: x.cases.filter((c) => c?.fil).length, carats: s.over && (i === seat || carats(s, x) >= s.r.par) ? carats(s, x) : null })), par: s.r.par, solution: s.over ? ok : null, bon: s.over && p ? bonne(p) : null,
    };
  },
};
