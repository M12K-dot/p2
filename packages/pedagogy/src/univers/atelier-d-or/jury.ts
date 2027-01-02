/**
 * Le Jury. Une œuvre anonyme est posée sur le plateau : trois affirmations et une méthode en quatre étapes.
 * On la note sur trois critères, de 0 à 3 : la JUSTESSE (affirmations vraies), le SUJET (affirmations qui parlent
 * du thème), l'ORDRE (étapes bien enchaînées). Une bonne réponse fait entendre la note ; plus elle est proche de
 * celle des maîtres, plus elle rapporte. Les œuvres viennent de l'atelier, jamais d'un élève.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clamp, clone, field, hit, sum, type Engine, type Ev } from "../moteur";
import { carte, faitsNotion, juste, lit, mains, piece, seuil, stockDe, type Carte, type Main, type Piece } from "./etabli";
import type { Stock } from "./matiere";

export const JuryRules = z.object({ rounds: z.int().min(3).max(8).default(5), shortRounds: z.int().min(3).max(6).default(4), note: z.int().min(1).max(10).default(1), exact: z.int().min(0).max(10).default(3), par: z.number().min(1).max(12).default(4.6) });
type R = z.infer<typeof JuryRules>;
type Oeuvre = { n: number; /** Sa méthode, dans la réserve. */ m: number; dits: Piece[]; ordre: number[]; vrai: [number, number, number] };
export type Notes = [number, number, number];
export type JuryState = { r: R; variant: string; base: Difficulty; stock: Stock; round: number; rounds: number; oeuvres: Oeuvre[]; seats: (Main & { points: number; notes: (Notes | null)[] })[]; over: boolean };
export type JuryChoice = { notes: Notes };
type OeuvreView = { notion: string; subject: string; dits: Carte[]; ask: string; etapes: string[] };
export type JuryView = { round: number; rounds: number; oeuvre: OeuvreView; /** La dernière œuvre jugée, avec les notes des maîtres. */ corrige: (OeuvreView & { vrai: Notes; moi: Notes | null; fausses: number[]; horsSujet: number[] }) | null; points: number[]; par: number };
const etapes = (s: JuryState, o: Oeuvre) => s.stock.methodes[o.m]!;
const vue = (s: JuryState, o: Oeuvre): OeuvreView => { const m = etapes(s, o), n = s.stock.notions[o.n]!; return { notion: n.label, subject: n.subject, dits: o.dits.map((p) => ({ ...carte(s.stock, p), notion: "", subject: "" })), ask: m.ask, etapes: o.ordre.map((i) => m.steps[i]!) }; };
/** Une méthode par notion d'abord, puis les secondes : deux œuvres de suite ne parlent pas de la même leçon. */
const ordreDe = (s: Stock) => { const seen = new Map<number, number>(); return s.methodes.map((m, i) => { const k = seen.get(m.n) ?? 0; seen.set(m.n, k + 1); return { i, k }; }).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.i); };
/** Étapes qui suivent bien une étape d'avant. */
export const enchaine = (o: readonly number[]) => o.slice(1).filter((x, i) => x > o[i]!).length;
const ecart = (a: Notes, b: Notes) => sum(a.map((x, i) => Math.abs(x - b[i]!)));

export const jury: Engine<JuryState, JuryChoice, JuryView, R> = {
  rules: JuryRules, variants: ["classique", "a-l-aveugle"], seats: { min: 1, max: 30, fill: 5 }, teams: 0,
  stock: (o) => { const n = o.short ? o.rules.shortRounds : o.rules.rounds; return { notions: n + 2, faits: 3, methodes: n }; },
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), ordre = ordreDe(stock), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const oeuvres = Array.from({ length: rounds }, (_, k): Oeuvre => {
      const im = ordre[k % ordre.length]!, m = stock.methodes[im]!, n = m.n, mine = r.shuffle(faitsNotion(stock, n)), out = r.shuffle(stock.faits.map((_, i) => i).filter((i) => stock.faits[i]!.n !== n)), sujet = r.pick([1, 2, 2, 3, 3]), vrais = r.pick([0, 1, 1, 2, 2, 3]);
      const ok = r.shuffle([0, 1, 2].map((i) => i < vrais)), dits = r.shuffle([...mine.slice(0, sujet), ...out.slice(0, 3 - Math.min(sujet, mine.length))].slice(0, 3)).map((f, i) => piece(stock, f, ok[i]!, r));
      const keep = r.shuffle(m.steps.map((_, i) => i)).slice(0, 4).sort((a, b) => a - b), goal = r.pick([1, 1, 2, 2, 3, 3]); let suite = keep; for (let t = 0; t < 60 && enchaine(suite) !== goal; t++) suite = r.shuffle(keep);
      return { n, m: im, dits, ordre: goal === 3 ? keep : suite, vrai: [dits.filter(juste).length, dits.filter((p) => stock.faits[p.f]!.n === n).length, enchaine(goal === 3 ? keep : suite)] };
    });
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, round: 1, rounds, oeuvres, seats: mains(o).map((m) => ({ ...m, points: 0, notes: oeuvres.map(() => null) })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(_s, _i, raw) { const x = field(raw, "notes"); return { notes: [0, 1, 2].map((i) => asIndex(Array.isArray(x) ? x[i] : undefined, 4)) as Notes }; },
  demand: (s) => ({ topic: s.stock.notions[s.oeuvres[s.round - 1]!.n]!.topic, difficulty: s.base }),
  bot: (s, i, r) => ({ notes: s.oeuvres[s.round - 1]!.vrai.map((v) => (lit(s.seats[i]!, r) ? v : clamp(v + r.pick([-1, 1, 1, -2]), 0, 3))) as Notes }),
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], o = s.oeuvres[s.round - 1]!;
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "note-perdue", s: m.seat, to: [m.seat] }); continue; }
      const d = ecart(c.notes, o.vrai), pts = Math.max(0, 9 - 2 * d) * s.r.note + (d === 0 ? s.r.exact : 0); me.notes[s.round - 1] = c.notes; me.points += pts;
      ev.push({ k: d === 0 ? "oeil-d-or" : "note", s: m.seat, n: pts, ...(s.variant === "a-l-aveugle" ? { to: [m.seat] } : {}) });
    }
    ev.push({ k: "verdict-maitres", x: o.vrai.join("") });
    if (s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; const pts = s.seats.map((x) => x.points), par = Math.round(s.r.par * s.rounds);
    return { state: s, events: ev, outcome: seuil(pts, pts.map((p) => p >= par), "bon-jury", "jury-a-l-ecole", (i) => 1 + Number(pts[i]! >= par * 1.3) + Number(pts[i]! >= par * 1.65)) };
  },
  view(s, seat) {
    const last = s.over ? s.round - 1 : s.round - 2, p = last >= 0 ? s.oeuvres[last]! : null;
    return {
      round: s.round, rounds: s.rounds, oeuvre: vue(s, s.oeuvres[s.round - 1]!), points: s.seats.map((x, i) => (s.variant === "a-l-aveugle" && !s.over && i !== seat ? 0 : x.points)), par: Math.round(s.r.par * s.rounds),
      corrige: p && { ...vue(s, p), vrai: [...p.vrai], moi: seat === null ? null : s.seats[seat]!.notes[last] ?? null, fausses: p.dits.flatMap((d, i) => (juste(d) ? [] : [i])), horsSujet: p.dits.flatMap((d, i) => (s.stock.faits[d.f]!.n === p.n ? [] : [i])) },
    };
  },
};
