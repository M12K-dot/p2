/**
 * Le Service décisif. Un ballon en main, six zones en face, et une question pour que le bras suive.
 *
 * Chacun choisit sa zone, donc son sujet, et son risque : le flottant marque un point et passe toujours, le coupé
 * en marque deux mais se fait prendre dans sa zone, le canon en marque quatre mais toute sa colonne peut
 * l'arrêter. En même temps, on se place pour garder une zone de son propre terrain. Une garde n'arrête un
 * ballon que si son joueur a réussi, et elle rapporte un point. On sert trois contre trois, toujours aux mêmes :
 * leurs derniers services se lisent.
 */
import type { Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, part, rangDans, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";
import { SERVICES, VAUT_SERVICE, ZONES, arrete } from "./listes";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(6), garde: z.int().min(0).max(4).default(1) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; pool: Topic[]; zones: Topic[]; score: Score; traces: { zone: number; risque: number }[][]; aces: number[]; arrets: number[] };
export type ServiceChoice = { zone: number; risque: number; garde: number };
export type ServiceView = { round: number; rounds: number; score: Score; zones: Sujet[]; vaut: readonly number[]; garde: number; /** Ceux qui servent sur moi, et où ils ont servi, du plus récent au plus ancien. */ face: { seat: number; traces: { zone: number; risque: number }[] }[]; miens: number[]; joueurs: { aces: number; arrets: number }[] };
const ligne = (s: S, i: number) => Math.floor(rangDans(s, i) / 3);
/** Les adversaires de la même ligne ; une ligne incomplète en face sert quand même. */
const opposes = (s: S, i: number) => { const l = suite(s.equipe.length).filter((k) => s.equipe[k] !== s.equipe[i]), ici = l.filter((k) => ligne(s, k) === ligne(s, i)); return ici.length ? ici : l.slice(0, 3); };

export const service = jeu<S, ServiceChoice, ServiceView, R>({
  rules: Rules, variants: ["classique", "sans-traces"], seats: { min: 2, max: 24, fill: 6 }, teams: 2,
  setup(o, r, b) { const pool = tire(o.topics, Math.max(ZONES, o.topics.length), r); return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pool, zones: pool.slice(0, ZONES), score: [0, 0], traces: o.seats.map(() => []), aces: o.seats.map(() => 0), arrets: o.seats.map(() => 0) }; },
  check: (_s, _i, raw) => ({ zone: entier(raw, "zone", 0, ZONES - 1), risque: entier(raw, "risque", 0, SERVICES.length - 1), garde: entier(raw, "garde", 0, ZONES - 1) }),
  demand: (s, _i, c) => ({ topic: s.zones[c.zone]!.id, difficulty: cran(s.base, c.risque) }),
  bot(s, i, r) { const x = r.next(), vus = opposes(s, i).flatMap((k) => s.traces[k]!.slice(-2)); return { zone: r.int(0, ZONES - 1), risque: x < 0.3 ? 0 : x < 0.78 ? 1 : 2, garde: vus.length && r.next() < 0.55 ? r.pick(vus).zone : r.int(0, ZONES - 1) }; },
  joue(s, coups, _r, ev) {
    const bons = coups.filter((c) => c.ok), libres = new Set(bons.map((c) => c.s));
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s });
    for (const c of bons) {
      const t = s.equipe[c.s]! as 0 | 1, g = bons.find((d) => libres.has(d.s) && opposes(s, c.s).includes(d.s) && arrete(c.c.risque, c.c.zone, d.c.garde)); s.traces[c.s]!.push({ zone: c.c.zone, risque: c.c.risque });
      if (g) { libres.delete(g.s); s.score[1 - t]! += s.r.garde; s.arrets[g.s]!++; s.apport[g.s]! += 10 * s.r.garde; s.apport[c.s]! += part(1, c); ev.push({ k: "arret", s: g.s, o: c.s, t: c.c.zone, n: s.r.garde }); }
      else { const n = VAUT_SERVICE[c.c.risque]!; s.score[t] += n; s.aces[c.s]!++; s.apport[c.s]! += part(n, c); ev.push({ k: SERVICES[c.c.risque]!, s: c.s, t: c.c.zone, n }); }
    }
  },
  suite(s, r) { if (s.round % 3 === 1) s.zones = tire(s.pool, ZONES, r); },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.arrets[i]! >= 2 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, score: [...s.score], zones: s.zones.map(sujet), vaut: VAUT_SERVICE, garde: s.r.garde, face: i === null || s.variant === "sans-traces" ? (i === null ? [] : opposes(s, i).map((seat) => ({ seat, traces: [] }))) : opposes(s, i).map((seat) => ({ seat, traces: s.traces[seat]!.slice(-3).reverse() })), miens: i === null ? [] : suite(s.equipe.length).filter((k) => s.equipe[k] === s.equipe[i] && ligne(s, k) === ligne(s, i)), joueurs: s.aces.map((aces, k) => ({ aces, arrets: s.arrets[k]! })) }),
});
