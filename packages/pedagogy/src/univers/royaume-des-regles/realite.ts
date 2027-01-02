/**
 * La Réalité inversée. Une loi ou une date a changé. Tout le reste en découle, mais pas n'importe comment.
 *
 * Deux équipes explorent le même monde. Six suites sont proposées : certaines découlent vraiment du
 * changement, d'autres non. On en choisit une et on dit si elle est vraie LÀ-BAS. Une déduction juste
 * stabilise un morceau du monde pour son équipe ; une déduction fausse le laisse dans la brume.
 */
import { RuleError, sum, type Topic } from "../moteur";
import { bilan, facile, mode, nombre, oui, range, z, type Base } from "./commun";

const Rules = z.object({ mondes: z.int().min(1).max(5).default(3), shortMondes: z.int().min(1).max(3).default(2), escales: z.int().min(2).max(5).default(3), morceau: z.int().min(1).max(20).default(3), entier: z.int().min(0).max(30).default(5) });
type R = z.infer<typeof Rules>;
/** Les mondes : matières où ils ont leur place, et ce qui y est vrai (1) ou non (0). Les phrases suivent cet ordre, dans l'interface. */
const PH = ["PHYSICS", "PCT", "SCIENCES", "INTEGRATED_SCIENCE"], CH = ["CHEMISTRY", "PCT", "SCIENCES", "INTEGRATED_SCIENCE"], VIE = ["SVTEEHB", "BIOLOGY", "HUMAN_BIOLOGY", "SCIENCES", "INTEGRATED_SCIENCE"], GEO = ["GEOGRAPHY", "HISTOIRE_GEOGRAPHIE", "GEOLOGY"], HIST = ["HISTORY", "HISTOIRE_GEOGRAPHIE"], FR = ["LANGUE_FRANCAISE", "FRENCH", "LITTERATURE", "LITERATURE_ENGLISH", "ENGLISH_LANGUAGE"], INFO = ["COMPUTER_SCIENCE", "ICT", "PROGRAMMING"], MA = ["MATH", "ADD_MATH", "PURE_MATH", "PURE_MATH_MECH", "PURE_MATH_STAT", "FURTHER_MATH"];
export const MONDES: readonly { s: readonly string[]; v: string }[] = [
  { s: PH, v: "110010" }, { s: PH, v: "101100" }, { s: PH, v: "100101" }, { s: [...GEO, ...PH], v: "101010" }, { s: GEO, v: "011010" }, { s: HIST, v: "110010" }, { s: HIST, v: "101100" }, { s: HIST, v: "110001" },
  { s: MA, v: "101010" }, { s: MA, v: "110010" }, { s: MA, v: "110100" }, { s: CH, v: "110100" }, { s: CH, v: "110010" }, { s: VIE, v: "101001" }, { s: VIE, v: "110100" }, { s: FR, v: "101010" },
  { s: ["ANGLAIS", "ENGLISH_LANGUAGE", "LITERATURE_ENGLISH"], v: "110100" }, { s: ["ECONOMICS", "COMMERCE", "ACCOUNTING"], v: "101010" }, { s: ["ECM", "CITIZENSHIP"], v: "110010" }, { s: ["PHILOSOPHY", "LOGIC", "ECM"], v: "110100" }, { s: INFO, v: "110010" }, { s: PH, v: "110100" }, { s: FR, v: "011010" }, { s: GEO, v: "110100" },
];
export const SUITES = 6;
export const vraie = (m: number, k: number) => MONDES[m]!.v[k] === "1";
type Prise = { par: number; juste: boolean };
export type RealiteState = Base & { r: R; escales: number; mondes: number[]; ordre: number[][]; topics: Topic[]; team: number[]; prises: [Record<number, Prise>, Record<number, Prise>]; total: [number, number]; pts: number[]; bilans: { m: number; k: number; juste: boolean }[] };
export type RealiteChoice = { suite: number; vrai: boolean };
export type RealiteView = { monde: number; escale: number; escales: number; numero: number; mondes: number; mine: 0 | 1 | null; suites: { k: number; /** Vérité, connue de l'équipe qui s'y est frottée. */ vrai: boolean | null; prises: (Prise | null)[] }[]; total: [number, number]; pts: number[]; corrige: { m: number; suites: { k: number; vrai: boolean }[] } | null };
const n = (s: RealiteState) => Math.floor((s.round - 1) / s.escales);
/** Un sujet de la partie qui va avec ce monde ; à défaut, n'importe lequel. */
const topicDe = (s: RealiteState, m: number) => s.topics.find((t) => MONDES[m]!.s.includes(t.subject))?.id ?? null;

export const realite = mode<RealiteState, RealiteChoice, RealiteView, R>({
  camp: "table", rules: Rules, variants: ["classique", "brume"], seats: { min: 2, max: 30, fill: 4 }, teams: 2,
  setup(o, r, b) {
    const k = o.short ? o.rules.shortMondes : o.rules.mondes, subjects = new Set(o.topics.map((t) => t.subject)), all = r.shuffle(range(MONDES.length)), fit = all.filter((m) => MONDES[m]!.s.some((x) => subjects.has(x))), mondes = [...fit, ...all.filter((m) => !fit.includes(m))].slice(0, k);
    return { ...b, r: o.rules, escales: o.rules.escales, rounds: k * o.rules.escales, mondes, ordre: mondes.map(() => r.shuffle(range(SUITES))), topics: r.shuffle(o.topics), team: o.seats.map((x) => x.team), prises: [{}, {}], total: [0, 0], pts: o.seats.map(() => 0), bilans: [] };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  active: (s, i) => Object.keys(s.prises[s.team[i]! as 0 | 1]).length < SUITES,
  check(s, i, raw) { const suite = nombre(raw, "suite", 0, SUITES - 1); if (s.prises[s.team[i]! as 0 | 1][suite]) throw new RuleError("deja-pris"); return { suite, vrai: oui(raw, "vrai") }; },
  demand: (s) => ({ topic: topicDe(s, s.mondes[n(s)]!), difficulty: s.base }),
  bot(s, i, r) { const t = s.team[i]! as 0 | 1, suite = r.pick(range(SUITES).filter((k) => !s.prises[t][k])), v = vraie(s.mondes[n(s)]!, suite); return { suite, vrai: facile(0.42 + s.ia[i]! * 0.5, r) ? v : !v }; },
  play(s, coups, _r, ev, last) {
    const m = s.mondes[n(s)]!, fin = s.round % s.escales === 0;
    for (const { seat, c } of coups) {
      const t = s.team[seat]! as 0 | 1, juste = c.vrai === vraie(m, c.suite), eux = s.team.flatMap((x, k) => (x === t || s.variant !== "brume" ? [k] : [])); if (s.prises[t][c.suite]?.juste) continue;
      // deux équipiers sur la même suite : il suffit que l'un ait raison
      s.prises[t][c.suite] = { par: seat, juste }; if (juste) { s.total[t] += s.r.morceau; s.pts[seat]! += s.r.morceau; } ev.push({ k: juste ? "suite-juste" : "suite-fausse", s: seat, t: c.suite, n: Number(vraie(m, c.suite)), to: eux });
    }
    if (fin) {
      for (const t of [0, 1] as const) if (sum(Object.values(s.prises[t]).map((x) => Number(x.juste))) === SUITES) { s.total[t] += s.r.entier; ev.push({ k: "monde-entier", t, n: s.r.entier }); }
      s.bilans = range(SUITES).map((k) => ({ m, k, juste: vraie(m, k) })); ev.push({ k: "monde-quitte", t: m }); s.prises = [{}, {}];
    }
    if (!last) return null; const [a, b] = s.total, win = a === b ? null : a > b ? 0 : 1;
    return bilan(s, { reason: win === null ? "egalite" : `equipe-${win}`, won: (i) => s.team[i] === win, scores: s.pts });
  },
  view(s, i) {
    const k = Math.min(n(s), s.mondes.length - 1), m = s.mondes[k]!, t = i === null ? null : (s.team[i]! as 0 | 1), ouvert = s.over, voit = (x: 0 | 1) => t === null || x === t || s.variant !== "brume" || ouvert;
    return {
      monde: m, escale: ((s.round - 1) % s.escales) + 1, escales: s.escales, numero: k + 1, mondes: s.mondes.length, mine: t, suites: s.ordre[k]!.map((x) => ({ k: x, vrai: ouvert || (t !== null && s.prises[t][x]) ? vraie(m, x) : null, prises: ([0, 1] as const).map((y) => (voit(y) ? s.prises[y][x] ?? null : null)) })),
      total: [...s.total], pts: [...s.pts], corrige: s.bilans.length ? { m: s.bilans[0]!.m, suites: s.bilans.map((x) => ({ k: x.k, vrai: x.juste })) } : null,
    };
  },
});
