/**
 * Le Grand tournoi des jeux. Cinq épreuves, tirées dans tout P2, jouées à la suite par les mêmes joueurs.
 *
 * Ce mode n'a pas de règle de duel à lui : il ouvre de vrais modes, avec leur moteur, en version très courte.
 * À la fin de chacun, la place vaut des couronnes. Personne n'est éliminé : on gagne en étant bon partout.
 * Un nouvel univers s'ajoute en une ligne dans `EPREUVES`.
 */
import { Rng } from "../../rng";
import { arenaSeed } from "../../tournament";
import { camps } from "../camps";
import { cible } from "../cible";
import { classes } from "../classes";
import { RuleError, clone, field, hit, ranked, type Engine, type Ev, type Fact, type Setup, type Topic } from "../moteur";
import { bilan, premier, range, z, type Base } from "./commun";
import { cachee } from "./cachee";
import { createur } from "./createur";
import { handicap } from "./handicap";
import { incomplete } from "./incomplete";
import { inconnu } from "./inconnu";
import { inverse } from "./inverse";
import { maitre } from "./maitre";
import { marcheRegles } from "./marche";
import { pari } from "./pari";
import { realite } from "./realite";
import { verite } from "./verite";

const R7 = "royaume-des-regles", CF = "classe-furtive", as = (e: unknown) => e as Engine;
/** `regles` : la version courte de l'épreuve. Seuls des modes ouverts à toute une table, et sans matériel particulier. */
export const EPREUVES: Readonly<Record<string, { e: Engine; regles: object }>> = {
  [`${CF}/la-cible`]: { e: as(cible), regles: { shortRounds: 4 } }, [`${CF}/classe-contre-classe`]: { e: as(classes), regles: { shortRounds: 4 } }, [`${CF}/les-deux-camps`]: { e: as(camps), regles: { shortRounds: 3 } },
  [`${R7}/le-jeu-inconnu`]: { e: as(inconnu), regles: { shortRounds: 6 } }, [`${R7}/la-regle-cachee`]: { e: as(cachee), regles: { shortRounds: 5 } }, [`${R7}/le-pari-intellectuel`]: { e: as(pari), regles: { shortDonnes: 1 } }, [`${R7}/le-createur-de-jeu`]: { e: as(createur), regles: { shortCycles: 1 } },
  [`${R7}/le-jeu-inverse`]: { e: as(inverse), regles: { shortRounds: 4, shortHaut: 12 } }, [`${R7}/la-partie-a-handicap`]: { e: as(handicap), regles: { shortRounds: 4, shortPiste: 10 } }, [`${R7}/le-marche-des-regles`]: { e: as(marcheRegles), regles: { shortManches: 2 } }, [`${R7}/la-double-verite`]: { e: as(verite), regles: { shortRounds: 4, shortSalles: 2 } },
  [`${R7}/le-jeu-a-information-incomplete`]: { e: as(incomplete), regles: { shortRounds: 5, shortAvis: 1 } }, [`${R7}/le-defi-du-maitre-du-jeu`]: { e: as(maitre), regles: { shortManches: 2 } }, [`${R7}/la-realite-inversee`]: { e: as(realite), regles: { shortMondes: 1 } },
};
export const NB_EPREUVES = 5;
const Rules = z.object({ premier: z.int().min(1).max(20).default(6), pas: z.int().min(0).max(6).default(2), bonus: z.int().min(0).max(10).default(2) });
type R = z.infer<typeof Rules>;
export type TournoiState = Base & { r: R; seed: number; week: number; tirage: string[]; k: number; sub: unknown; team: number[]; topics: Topic[]; facts: Fact[]; pts: number[]; places: number[][]; bots: boolean[]; /** L'épreuve qui vient de finir, telle qu'elle était à la fin. */ close?: { k: number; sub: unknown } | null };
export type TournoiView = { k: number; /** null : pas encore dévoilée. */ tirage: (string | null)[]; jeu: string; manche: { round: number; rounds: number }; monde: unknown; teams: 0 | 2; team: number[]; pts: number[]; places: number[][]; /** Juste après la fin d'une épreuve, son dernier état : de quoi la montrer jusqu'au bout. Jamais un choix, jamais un secret de la suivante. */ close?: unknown };
const jeu = (s: TournoiState) => EPREUVES[s.tirage[s.k]!]!.e;
/** Affirmations dont chaque épreuve a besoin au plus. */
const FAITS = 8;
function ouvrir(s: TournoiState): void {
  const x = EPREUVES[s.tirage[s.k]!]!, r = new Rng(arenaSeed(s.seed, "epreuve", s.k));
  // les équipes d'une épreuve à deux camps changent à chaque fois
  const order = r.shuffle(range(s.pts.length)); s.team = range(s.pts.length).map((i) => (x.e.teams ? order.indexOf(i) % 2 : 0));
  s.sub = x.e.setup({ seed: arenaSeed(s.seed, "jeu", s.k), seats: s.ia.map((skill, i) => ({ bot: s.bots[i]!, skill, team: s.team[i]! })), topics: s.topics, rules: x.e.rules.parse(x.regles), difficulty: s.base, variant: x.e.variants[0]!, short: true, week: s.week, facts: s.facts.slice(s.k % 2 ? FAITS : 0) } as Setup<unknown>);
}
export const tournoi: Engine<TournoiState, unknown, TournoiView, R> = {
  rules: Rules, variants: ["classique", "surprise"], seats: { min: 4, max: 12, fill: 4 }, teams: 0,
  facts: () => 2 * FAITS, sansFaits: true,
  setup(o) {
    const r = new Rng(o.seed), facts = o.facts ?? [], ok = Object.keys(EPREUVES).filter((k) => !EPREUVES[k]!.e.facts || facts.length >= 2 * FAITS);
    // toujours au moins une épreuve venue d'un autre univers
    const loin = r.shuffle(ok.filter((k) => !k.startsWith(R7))), pres = r.shuffle(ok.filter((k) => k.startsWith(R7))), n = r.int(1, 2), tirage = r.shuffle([...loin.slice(0, n), ...pres.slice(0, NB_EPREUVES - Math.min(n, loin.length))]);
    const zero = () => o.seats.map(() => 0), s: TournoiState = { variant: o.variant, base: o.difficulty, round: 1, rounds: NB_EPREUVES, ia: o.seats.map((x) => x.skill), bien: zero(), tours: zero(), over: false, sans: [], bots: o.seats.map((x) => x.bot), r: o.rules, seed: o.seed, week: o.week, tirage, k: 0, sub: null, team: zero(), topics: o.topics, facts, pts: zero(), places: [] };
    ouvrir(s); return s;
  },
  clock: (s) => ({ round: s.k + 1, rounds: NB_EPREUVES }),
  active: (s, i) => jeu(s).active(s.sub, i),
  check(s, i, raw) {
    if (typeof raw !== "object" || raw === null || (s.tirage[s.k] === `${CF}/classe-contre-classe` && !["attaque", "protege"].includes(String(field(raw, "act"))))) throw new RuleError("invalide");
    return jeu(s).check(s.sub, i, raw);
  },
  demand: (s, i, c) => jeu(s).demand(s.sub, i, c),
  bot: (s, i, r) => jeu(s).bot(s.sub, i, r),
  camp(s, i) { const e = jeu(s); return e.camp ? e.camp(s.sub, i) : e.teams ? s.team[i]! : 0; },
  shares: (s, a, b) => jeu(s).shares?.(s.sub, a, b) ?? false,
  resolve(prev, moves, r) {
    const s = clone(prev), e = jeu(s); s.close = null;
    for (const m of moves) if (m.choice !== null && e.demand(prev.sub, m.seat, m.choice)) { if (hit(m)) s.bien[m.seat]!++; }
    s.tours.forEach((_, i) => { if (e.active(prev.sub, i)) s.tours[i]!++; });
    const out = e.resolve(s.sub, moves, r), ev: Ev[] = [...out.events]; s.sub = out.state; if (!out.outcome) return { state: s, events: ev, outcome: null };
    const rang = out.outcome.results.map((x) => x.rank), places = s.pts.map((_, i) => rang[out.outcome!.results.findIndex((x) => x.seat === i)]!); s.places.push(places);
    ev.push({ k: "epreuve-finie", x: s.tirage[s.k]!, n: s.k + 1 });
    // sans aucune réussite dans l'épreuve, pas de couronne ; gagner l'épreuve en donne un peu plus
    for (const x of out.outcome.results) { const n = x.score > 0 ? Math.max(1, s.r.premier - s.r.pas * (x.rank - 1)) + (x.won ? s.r.bonus : 0) : 0; s.pts[x.seat]! += n; ev.push({ k: "couronnes", s: x.seat, n }); }
    if (s.k + 1 >= NB_EPREUVES || s.k + 1 >= s.tirage.length) { s.over = true; return { state: s, events: ev, outcome: bilan(s, { reason: "tournoi-clos", won: premier(s.pts), scores: s.pts, rangs: ranked(s.pts) }) }; }
    s.close = { k: s.k, sub: s.sub }; s.k++; s.round = s.k + 1; ouvrir(s); ev.push({ k: "epreuve-ouvre", x: s.tirage[s.k]!, n: s.k + 1 });
    return { state: s, events: ev, outcome: null };
  },
  view: (s, i) => ({ k: s.k, tirage: s.tirage.map((x, k) => (s.variant === "surprise" && k > s.k && !s.over ? null : x)), jeu: s.tirage[s.k]!, manche: jeu(s).clock(s.sub), monde: jeu(s).view(s.sub, i), teams: jeu(s).teams, team: [...s.team], pts: [...s.pts], places: clone(s.places), ...(s.close ? { close: EPREUVES[s.tirage[s.close.k]!]!.e.view(s.close.sub, i) } : {}) }),
};
