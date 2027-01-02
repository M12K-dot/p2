/**
 * Double ou Rien. Ce qui est au coffre est à soi. Ce qui est sur la table peut disparaître.
 *
 * Avant chaque épreuve : tout garder et repartir de zéro, mettre la moitié à l'abri, ou tout engager.
 * Plus on engage, plus une réussite multiplie. On peut aussi s'arrêter, et une prime récompense celui qui
 * sait partir. Rien d'autre que l'épreuve ne décide.
 */
import { drawTopics, hit, type Topic } from "../moteur";
import { ose, trait } from "./adversaires";
import { bilan, mode, nombre, parmi, sujet, z, type Base, type Sujet } from "./commun";
import { DOUBLE_GESTES } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(8).default(5), gain1: z.int().min(1).max(60).default(8), gain2: z.int().min(1).max(80).default(13), gain3: z.int().min(1).max(120).default(20),
  mult1: z.number().min(1).max(3).default(1.2), mult2: z.number().min(1).max(4).default(1.4), mult3: z.number().min(1).max(5).default(1.7), plafond: z.int().min(50).max(2000).default(400), calme: z.int().min(0).max(30).default(6), filet: z.int().min(0).max(3).default(1),
});
type R = z.infer<typeof Rules>;
type G = (typeof DOUBLE_GESTES)[number];
type Main = { coffre: number; table: number; serie: number; parti: number | null; filet: number };
type S = Base & { r: R; mains: Main[]; sujets: Topic[][] };
export type DoubleChoice = { geste: "arreter" } | { geste: "engager" | "moitie" | "garder"; niveau: 1 | 2 | 3; filet?: true };
export type DoubleView = { round: number; rounds: number; epreuves: (Sujet & { gain: number; mult: number })[]; calme: number; moi: Main | null; joueurs: { coffre: number; table: number; serie: number; parti: number | null }[] };
const G3 = (r: R) => [r.gain1, r.gain2, r.gain3], M3 = (r: R) => [r.mult1, r.mult2, r.mult3];

export const double = mode<S, DoubleChoice, DoubleView, R>({
  rules: Rules, variants: ["classique", "sans-filet"], seats: { min: 1, max: 20, fill: 4 }, tunable: ["rounds", "shortRounds", "calme", "filet", "niveau"],
  setup(o, r, base) { const rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { ...base, rounds, r: o.rules, mains: o.seats.map(() => ({ coffre: 0, table: 0, serie: 0, parti: null, filet: o.variant === "sans-filet" ? 0 : o.rules.filet })), sujets: Array.from({ length: rounds }, () => drawTopics(o.topics, 3, r)) }; },
  active: (s, i) => s.mains[i]!.parti === null,
  check(s, i, raw) {
    const geste = parmi(raw, "geste", DOUBLE_GESTES); if (geste === "arreter") return { geste };
    const niveau = nombre(raw, "niveau", 1, 3) as 1 | 2 | 3, wants = typeof raw === "object" && raw !== null && (raw as { filet?: unknown }).filet === true;
    return { geste, niveau, ...(wants && s.mains[i]!.filet > 0 && geste !== "garder" ? { filet: true as const } : {}) };
  },
  demand: (s, _i, c) => (c.geste === "arreter" ? null : { topic: s.sujets[s.round - 1]![c.niveau - 1]!.id, difficulty: c.niveau }),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, left = v.rounds - v.round, a = t.esprit.a, best = Math.max(...v.joueurs.filter((_, i) => i !== t.me).map((j) => j.coffre + j.table), 0), behind = me.coffre + me.table < best;
    if (left > 0 && me.coffre + me.table > best * 1.5 && me.table > 30 && a < 0.6 && k.audace < 0.4) return { geste: "arreter" };
    const niveau = ose(t.esprit, k, v.epreuves.map((e) => e.gain + me.table * (e.mult - 1)), [me.table + 2, me.table + 2, me.table + 2]), p = a - 0.05 * (niveau - 1), e = v.epreuves[niveau - 1]!;
    const all = p * (me.table + e.gain) * e.mult, safe = me.table + p * e.gain, lean = (k.audace - 0.5) * 0.5 + (behind ? 0.12 : -0.05);
    const geste: G = me.table < 6 ? "engager" : all * (1 + lean) > safe * 1.12 ? "engager" : all * (1 + lean) > safe * 0.95 ? "moitie" : "garder";
    return { geste: geste as "engager", niveau, ...(me.filet > 0 && geste !== "garder" && me.table > 40 ? { filet: true as const } : {}) };
  },
  resolve(s, moves, _r, ev) {
    for (const m of moves) {
      const h = s.mains[m.seat]!, c = m.choice; if (!c) continue;
      const bank = (n: number) => { const k = Math.min(n, h.table); h.table -= k; h.coffre += k; if (k) ev.push({ k: "securise", s: m.seat, n: k }); };
      if (c.geste === "arreter") { bank(h.table); const n = s.r.calme * (s.rounds - s.round + 1); h.coffre += n; h.parti = s.round; ev.push({ k: "arrete", s: m.seat, n }); continue; }
      if (c.geste === "garder") bank(h.table); if (c.geste === "moitie") bank(Math.ceil(h.table / 2));
      if (c.filet) h.filet--;
      if (hit(m)) { const was = h.table; h.table = Math.min(s.r.plafond, Math.round((h.table + G3(s.r)[c.niveau - 1]! * m.strength) * (h.table > 0 ? 1 + (M3(s.r)[c.niveau - 1]! - 1) * m.strength : 1))); h.serie++; ev.push({ k: "monte", s: m.seat, n: h.table - was, t: h.serie }); }
      else { const lost = c.filet ? Math.floor(h.table / 2) : h.table; h.table -= lost; h.serie = 0; ev.push({ k: c.filet ? "filet" : lost ? "s-ecroule" : "echoue", s: m.seat, n: lost }); }
    }
    if (s.round >= s.rounds || s.mains.every((h) => h.parti !== null)) { for (const h of s.mains) { h.coffre += h.table; h.table = 0; } return bilan(s, { reason: "coffres-fermes", scores: s.mains.map((h) => h.coffre) }); }
    s.round++; return null;
  },
  view: (s, i) => ({ round: s.round, rounds: s.rounds, calme: s.r.calme, epreuves: s.sujets[s.round - 1]!.map((t, k) => ({ ...sujet(t), gain: G3(s.r)[k]!, mult: M3(s.r)[k]! })), moi: i === null ? null : { ...s.mains[i]! }, joueurs: s.mains.map(({ coffre, table, serie, parti }) => ({ coffre, table, serie, parti })) }),
});
