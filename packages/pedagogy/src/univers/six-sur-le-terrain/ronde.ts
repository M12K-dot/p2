/**
 * La Rotation. Six places en rond, un sujet par place, et tout le monde tourne quand on gagne le point.
 *
 * Devant, au filet, on frappe ou on bloque ; derrière, on relance ou on appuie. Une frappe pousse de deux, une
 * relance d'un. Un appui pousse de deux, mais seulement si un équipier frappe et réussit. Un bloc retire deux à la
 * poussée d'en face. L'équipe qui pousse le plus gagne le point, et toute son équipe avance d'une place : nouveau
 * poste, nouveau sujet. À poussées égales, le point suivant vaut un de plus.
 */
import { RuleError, type Topic } from "../moteur";
import { bilanMatch, cran, jeu, parmi, part, rangDans, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";
import { auFilet } from "./listes";

const Rules = z.object({ rounds: z.int().min(6).max(20).default(12), shortRounds: z.int().min(5).max(12).default(8), frappe: z.int().min(1).max(5).default(2), relance: z.int().min(1).max(4).default(1), appui: z.int().min(1).max(5).default(2), bloc: z.int().min(0).max(5).default(2), enjeu: z.int().min(1).max(6).default(3) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; places: Topic[]; tours: [number, number]; score: Score; enjeu: number; gestes: string[][] };
const GESTES = ["frappe", "bloc", "relance", "appui"] as const;
type Geste = (typeof GESTES)[number];
export type RondeChoice = { geste: Geste };
export type RondeView = { round: number; rounds: number; score: Score; places: Sujet[]; place: number[]; mienne: number | null; filet: boolean; tours: [number, number]; enjeu: number; force: { frappe: number; relance: number; appui: number; bloc: number } };
const place = (s: S, i: number) => (rangDans(s, i) + s.tours[s.equipe[i]! as 0 | 1]) % 6;

export const ronde = jeu<S, RondeChoice, RondeView, R>({
  rules: Rules, variants: ["classique", "a-contresens"], seats: { min: 2, max: 24, fill: 12 }, teams: 2, room: (n) => (n <= 12 ? 12 : 24),
  setup(o, r, b) { return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, places: tire(o.topics, 6, r), tours: [0, 0], score: [0, 0], enjeu: 1, gestes: o.seats.map(() => []) }; },
  check(s, i, raw) { const geste = parmi(raw, "geste", GESTES), devant = geste === "frappe" || geste === "bloc"; if (devant !== auFilet(place(s, i))) throw new RuleError(devant ? "pas-au-filet" : "au-filet"); return { geste }; },
  demand: (s, i) => ({ topic: s.places[place(s, i)]!.id, difficulty: cran(s.base) }),
  bot: (s, i, r) => ({ geste: auFilet(place(s, i)) ? (r.next() < 0.68 ? "frappe" : "bloc") : r.next() < 0.5 ? "relance" : "appui" }),
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  joue(s, coups, _r, ev) {
    const pousse = [0, 0], retire = [0, 0];
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s }); else s.apport[c.s]! += part(1, c);
    for (const t of [0, 1] as const) {
      const l = coups.filter((c) => c.ok && s.equipe[c.s] === t), tape = l.some((c) => c.c.geste === "frappe");
      for (const c of l) { const g = c.c.geste; if (!s.gestes[c.s]!.includes(g)) s.gestes[c.s]!.push(g); if (g === "bloc") { retire[1 - t]! += s.r.bloc; ev.push({ k: "bloc", s: c.s, t, n: s.r.bloc }); } else { const n = g === "frappe" ? s.r.frappe : g === "relance" ? s.r.relance : tape ? s.r.appui : 0; pousse[t]! += n; ev.push({ k: n ? g : "appui-seul", s: c.s, t, n }); } }
    }
    const f = [0, 1].map((t) => Math.max(0, pousse[t]! - retire[t]!)) as Score;
    ev.push({ k: "poussee", n: f[0], o: f[1] });
    if (f[0] === f[1]) { if (f[0] > 0) { s.enjeu = Math.min(s.r.enjeu, s.enjeu + 1); ev.push({ k: "egalite", n: s.enjeu }); } return; }
    const t = f[0] > f[1] ? 0 : 1; s.score[t] += s.enjeu; for (const c of coups) if (c.ok && s.equipe[c.s] === t) s.apport[c.s]! += 10; ev.push({ k: "point", t, n: s.enjeu }); s.enjeu = 1;
    s.tours[t] = (s.tours[t] + (s.variant === "a-contresens" && s.round % 2 === 0 ? 5 : 1)) % 6; ev.push({ k: "tourne", t });
  },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.gestes[i]!.length >= 4 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, score: [...s.score], places: s.places.map(sujet), place: suite(s.equipe.length).map((k) => place(s, k)), mienne: i === null ? null : place(s, i), filet: i !== null && auFilet(place(s, i)), tours: [...s.tours], enjeu: s.enjeu, force: { frappe: s.r.frappe, relance: s.r.relance, appui: s.r.appui, bloc: s.r.bloc } }),
});
