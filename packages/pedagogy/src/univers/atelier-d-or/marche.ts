/**
 * Le Marché des créations. D'abord, chacun fabrique des énigmes : une question, sa bonne réponse, deux pièges
 * crédibles. Une énigme juste reçoit le poinçon du serveur et part à l'étal ; une énigme fausse revient à l'établi.
 * Puis le marché ouvre : on joue les énigmes des autres, sans savoir de qui elles sont. Réussir rapporte, et rapporte
 * aussi à l'auteur. Les plus jouées deviennent des bijoux, gardés en vitrine pour les prochaines parties du niveau.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { faitsNotion, lit, mains, podium, stockDe, type Main } from "./etabli";
import type { Fait, Stock } from "./matiere";

export const MarcheRules = z.object({ makes: z.int().min(1).max(5).default(3), shortMakes: z.int().min(1).max(4).default(2), visits: z.int().min(2).max(8).default(4), shortVisits: z.int().min(2).max(6).default(3), solve: z.int().min(0).max(20).default(3), royalty: z.int().min(0).max(20).default(2), stamp: z.int().min(0).max(20).default(3), jewel: z.int().min(0).max(30).default(4) });
type R = z.infer<typeof MarcheRules>;
/** Une énigme à l'étal. `by` : siège de l'auteur, ou null (vitrine, ou maison). Ne part jamais au navigateur avant la fin. */
type Enigme = { fait: Fait; opts: string[]; good: number; by: number | null; origine: "eleve" | "vitrine" | "maison"; joue: number[]; reussi: number[]; bijou: boolean };
type Atelier = { f: number; opts: string[]; good: number }[];
export type MarcheState = { r: R; variant: string; base: Difficulty; stock: Stock; /** Ce que chaque siège a sur son établi, à chaque manche de création. */ ateliers: Atelier[][]; etal: Enigme[]; round: number; makes: number; visits: number; seats: (Main & { points: number; faites: number })[]; over: boolean };
export type MarcheChoice = { fait: number; bonne: number; pieges: [number, number] } | { etal: number; rep: number };
export type MarcheView = { round: number; rounds: number; phase: "atelier" | "marche"; atelier: { ask: string; left: string; opts: string[]; subject: string; notion: string }[]; etal: { ask: string; left: string; opts: string[]; subject: string; origine: Enigme["origine"]; mienne: boolean; joue: number; /** Ce que j'y ai fait. */ moi: "reussie" | "ratee" | null; bijou: boolean; good: number | null }[]; points: number[]; faites: number; visites: number };
const libres = (s: MarcheState, i: number) => s.etal.flatMap((e, k) => (e.by === i || e.joue.includes(i) ? [] : [k]));

export const marche: Engine<MarcheState, MarcheChoice, MarcheView, R> = {
  rules: MarcheRules, variants: ["classique", "jour-de-marche"], seats: { min: 3, max: 16, fill: 5 }, teams: 0,
  stock: (o) => ({ notions: Math.min(8, 3 + Math.ceil(o.seats / 2)), faits: 4, methodes: 0, pieges: 2 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), seats = mains(o), jour = o.variant === "jour-de-marche" ? 1 : 0, makes = Math.max(1, (o.short ? o.rules.shortMakes : o.rules.makes) - jour), visits = (o.short ? o.rules.shortVisits : o.rules.visits) + jour, ids = r.shuffle(stock.faits.map((_, i) => i).filter((i) => stock.faits[i]!.wrong.length >= 2)), N = stock.notions.length;
    const atelier = (i: number, t: number): Atelier => [0, 1].map((k) => { const f = ids[(i * 2 * makes + t * 2 + k) % ids.length]!, x = stock.faits[f]!, far = stock.faits[r.pick(faitsNotion(stock, (x.n + 1 + r.int(0, Math.max(0, N - 2))) % N))]!.right, extra = far !== x.right && !x.wrong.includes(far) ? [far] : [], opts = r.shuffle([x.right, ...x.wrong.slice(0, 3), ...extra]); return { f, opts, good: opts.indexOf(x.right) }; });
    const enigme = (fait: Fait, origine: Enigme["origine"]): Enigme => { const opts = r.shuffle([fait.right, ...fait.wrong.slice(0, 2)]); return { fait, opts, good: opts.indexOf(fait.right), by: null, origine, joue: [], reussi: [], bijou: false }; };
    // l'étal n'est jamais vide : trois énigmes de la vitrine du niveau, ou de la maison
    const old = (o.vitrine ?? []).filter((f) => f.wrong.length >= 2).slice(0, 3).map((f) => enigme(f, "vitrine")), used = seats.length * makes * 2, maison = Array.from({ length: Math.max(0, 3 - old.length) }, (_, k) => enigme(stock.faits[ids[(used + k) % ids.length]!]!, "maison"));
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, ateliers: seats.map((_, i) => Array.from({ length: makes }, (_, t) => atelier(i, t))), etal: [...old, ...maison], round: 1, makes, visits, seats: seats.map((m) => ({ ...m, points: 0, faites: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.makes + s.visits }),
  active: (s, i) => s.round <= s.makes || libres(s, i).length > 0,
  check(s, i, raw) {
    if (s.round > s.makes) { const etal = asIndex(field(raw, "etal"), s.etal.length), e = s.etal[etal]!; if (e.by === i) throw new RuleError("ton-enigme"); if (e.joue.includes(i)) throw new RuleError("deja-jouee"); return { etal, rep: asIndex(field(raw, "rep"), e.opts.length) }; }
    const a = s.ateliers[i]![s.round - 1]!, fait = asIndex(field(raw, "fait"), a.length), n = a[fait]!.opts.length, bonne = asIndex(field(raw, "bonne"), n), p = field(raw, "pieges"); if (!Array.isArray(p) || p.length !== 2) throw new RuleError("cases-vides");
    const pieges = p.map((x: unknown) => asIndex(x, n)) as [number, number]; if (new Set([bonne, ...pieges]).size !== 3) throw new RuleError("deux-fois"); return { fait, bonne, pieges };
  },
  // à l'étal, l'énigme de l'autre EST la question ; à l'établi, une question du cours donne le droit de poinçonner
  demand: (s, i, c) => ("fait" in c ? { topic: s.stock.notions[s.stock.faits[s.ateliers[i]![s.round - 1]![c.fait]!.f]!.n]!.topic, difficulty: s.base } : null),
  bot(s, i, r) {
    const me = s.seats[i]!; if (s.round > s.makes) { const free = libres(s, i), etal = r.pick(free), e = s.etal[etal]!; return { etal, rep: r.next() < 0.35 + 0.6 * me.skill ? e.good : (e.good + r.int(1, e.opts.length - 1)) % e.opts.length }; }
    const fait = r.int(0, 1), a = s.ateliers[i]![s.round - 1]![fait]!, f = s.stock.faits[a.f]!, near = a.opts.flatMap((x, k) => (f.wrong.includes(x) ? [k] : [])), ids = r.shuffle(a.opts.map((_, k) => k)); return lit(me, r) ? { fait, bonne: a.good, pieges: [near[0]!, near[1]!] } : { fait, bonne: ids[0]!, pieges: [ids[1]!, ids[2]!] };
  },
  camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue;
      if ("etal" in c) {
        const e = s.etal[c.etal]!, ok = c.rep === e.good; e.joue.push(m.seat); if (!ok) { ev.push({ k: "enigme-ratee", s: m.seat, to: [m.seat] }); continue; }
        e.reussi.push(m.seat); me.points += s.r.solve; ev.push({ k: "enigme-reussie", s: m.seat, t: c.etal }); if (e.by !== null) { s.seats[e.by]!.points += s.r.royalty; ev.push({ k: "droit-d-auteur", s: e.by, n: s.r.royalty, to: [e.by] }); } continue;
      }
      if (!hit(m)) { ev.push({ k: "poincon-rate", s: m.seat, to: [m.seat] }); continue; }
      const a = prev.ateliers[m.seat]![prev.round - 1]![c.fait]!, f = s.stock.faits[a.f]!, right = a.opts[c.bonne]!, pieges = c.pieges.map((x) => a.opts[x]!);
      // un piège venu d'une autre leçon ne trompe personne : il rend l'énigme bancale
      if (right !== f.right || !pieges.every((x) => f.wrong.includes(x))) { ev.push({ k: "rendue", s: m.seat, x: right !== f.right ? "reponse" : "piege", to: [m.seat] }); continue; }
      const opts = r.shuffle([right, ...pieges]); me.faites++; me.points += s.r.stamp; s.etal.push({ fait: { ...f, wrong: pieges }, opts, good: opts.indexOf(right), by: m.seat, origine: "eleve", joue: [], reussi: [], bijou: false }); ev.push({ k: "a-l-etal", s: m.seat });
    }
    if (s.round === s.makes) { s.etal = r.shuffle(s.etal); ev.push({ k: "marche-ouvert", n: s.etal.length }); }
    if (s.round < s.makes + s.visits && (s.round < s.makes || s.seats.some((_, i) => libres(s, i).length))) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; for (const e of s.etal.filter((x) => x.by !== null && x.reussi.length > 0).sort((a, b) => b.joue.length - a.joue.length || b.reussi.length - a.reussi.length).slice(0, 3)) { e.bijou = true; s.seats[e.by!]!.points += s.r.jewel; ev.push({ k: "bijou", s: e.by!, t: s.etal.indexOf(e), n: e.joue.length }); }
    return { state: s, events: ev, outcome: podium(s.seats.map((x) => x.points), "marche-gagne", "marche-vide", (i, k) => 1 + Number(s.etal.some((e) => e.by === i && e.bijou)) + Number(k === 1 && s.seats[i]!.faites > 0)) };
  },
  view(s, seat) {
    const make = s.round <= s.makes && !s.over, a = make && seat !== null ? s.ateliers[seat]![s.round - 1]! : [];
    return {
      round: s.round, rounds: s.makes + s.visits, phase: make ? "atelier" : "marche", points: s.seats.map((x) => x.points), faites: seat === null ? 0 : s.seats[seat]!.faites, visites: seat === null ? 0 : s.etal.filter((e) => e.joue.includes(seat)).length,
      atelier: a.map((x) => { const f = s.stock.faits[x.f]!, n = s.stock.notions[f.n]!; return { ask: f.ask, left: f.left, opts: [...x.opts], subject: n.subject, notion: n.label }; }),
      etal: make ? [] : s.etal.map((e) => ({ ask: e.fait.ask, left: e.fait.left, opts: [...e.opts], subject: e.origine === "vitrine" ? "" : s.stock.notions[e.fait.n]?.subject ?? "", origine: e.origine, mienne: seat !== null && e.by === seat, joue: e.joue.length, moi: seat !== null && e.joue.includes(seat) ? (e.reussi.includes(seat) ? "reussie" : "ratee") : null, bijou: e.bijou, good: s.over || (seat !== null && e.joue.includes(seat)) ? e.good : null })),
    };
  },
  /** Les bijoux faits par de vrais élèves, à proposer aux prochaines parties du même niveau. */
  vitrine: (s) => s.etal.filter((e) => e.bijou && e.by !== null && !s.seats[e.by]!.bot).map((e) => e.fait),
};
