/**
 * Les Zones spéciales. Des cases à pouvoir, sur un plateau où l'on avance de proche en proche.
 *
 * Source : une pierre de plus coule à côté. Pont : à ta prochaine manche, tu poses où tu veux.
 * Phare : un point par pierre à toi autour, à la fin. Forge : cette pierre en vaut quatre.
 * Éboulis : deux pierres adverses qui la touchent roulent hors du plateau. Miroir : ta pierre se
 * pose aussi en face. Un pouvoir demande une question plus difficile et ne joue qu'une fois.
 * « Éveil » : d'autres zones s'allument en cours de partie.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, sum, type Engine, type Ev } from "../moteur";
import { COULEURS, abords, arbitre, ask, bilan, caseOf, choisir, coeur, coins, cote, credite, flou, libres, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { envie } from "./conquete";
import { LIBRE, POUVOIRS, autour, carre, type Pouvoir } from "./plan";

export const ZonesRules = z.object({ ...rounds(8, 6), /** Valeur d'une pierre sur une forge. */ forge: z.int().min(2).max(8).default(4), /** Pierres qu'un éboulis fait rouler. */ slide: z.int().min(1).max(4).default(2) });
type R = z.infer<typeof ZonesRules>;
export type ZonesState = Coeur & { r: R; zones: { at: number; p: Pouvoir }[]; /** Joueurs qui ont un pont ouvert. */ bridge: boolean[] };
export type ZonesChoice = { at: number };
export type ZonesView = Base & { zones: { at: number; p: Pouvoir }[]; bridge: boolean; forge: number };

const power = (s: ZonesState, at: number) => s.zones.find((x) => x.at === at)?.p ?? null;
const totals = (s: ZonesState) => Array.from({ length: nCouleurs(s) }, (_, c) => sum(s.own.map((o, i) => { if (o !== c) return 0; const p = power(s, i); return p === "forge" ? s.r.forge : p === "phare" ? 1 + autour(s.carte)[i]!.filter((j) => s.own[j] === c).length : 1; })));
const open = (s: ZonesState, seat: number) => (s.bridge[seat] ? libres(s.own) : abords(s, s.col[seat]!));
const light = (s: ZonesState, n: number, r: Rng) => { const near = autour(s.carte), free = r.shuffle(libres(s.own)).filter((i) => !power(s, i) && !near[i]!.some((j) => s.own[j]! >= 0)); for (const at of free) { if (n <= 0) break; if (near[at]!.some((j) => power(s, j))) continue; s.zones.push({ at, p: POUVOIRS[s.zones.length % POUVOIRS.length]! }); n--; } };

export const zones: Engine<ZonesState, ZonesChoice, ZonesView, R> = {
  rules: ZonesRules, variants: ["classique", "eveil"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, carte = carre(cote(o.seats.length * n * 0.8 + 4)), s: ZonesState = { ...coeur(o, r, carte, o.seats.map((_, i) => i % COULEURS)), r: o.rules, zones: [], bridge: o.seats.map(() => false) };
    coins(carte).slice(0, nCouleurs(s)).forEach((at, c) => { s.own[at] = c; });
    light(s, Math.round((s.own.length / 6) * (s.variant === "eveil" ? 0.5 : 1)), r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, i, raw) { const at = caseOf(s, raw); refuse(s.own[at] === LIBRE, "case-prise"); refuse(open(s, i).includes(at), "trop-loin-des-tiennes"); return { at }; },
  demand: (s, _i, c) => ask(s, c.at, power(s, c.at) ? 1 : 0),
  bot(s, i, r) {
    const flat = s.own.map(() => 1), c = s.col[i]!, near = autour(s.carte);
    return { at: choisir(r, open(s, i), (at) => { const p = power(s, at), foes = near[at]!.filter((j) => s.own[j]! >= 0 && s.own[j] !== c).length; return envie(s, flat, at, c) + (p === "forge" ? s.r.forge - 1 : p === "source" || p === "miroir" ? 1.2 : p === "phare" ? 1 + 0.6 * near[at]!.filter((j) => s.own[j] === c).length : p === "eboulis" ? 0.9 * Math.min(s.r.slide, foes) : p === "pont" ? 0.6 : 0) + 0.7 * near[at]!.filter((j) => s.own[j] === LIBRE && power(s, j)).length; }, flou(s, i, 4.4)) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], near = autour(s.carte); rates(s, moves, ev);
    for (const m of moves) if (m.choice && hit(m)) s.bridge[m.seat] = false;
    const put = arbitre(s, moves.filter((m) => m.choice && hit(m)).map((m) => ({ seat: m.seat, at: m.choice!.at, strength: m.strength })), ev);
    for (const p of put) { s.own[p.at] = p.col; credite(s, p.seats, 10); for (const i of p.seats) ev.push({ k: "pose", s: i, t: p.at }); }
    // toutes les pierres sont posées, puis les pouvoirs jouent, dans l'ordre des cases
    for (const p of put) {
      const z = power(s, p.at), who = p.seats[0]!; if (!z || s.own[p.at] !== p.col) continue;
      const add = (at: number) => { s.own[at] = p.col; credite(s, p.seats, 10); };
      if (z === "source") { const free = near[p.at]!.filter((j) => s.own[j] === LIBRE); if (free.length) { const at = r.pick(free); add(at); ev.push({ k: "source", s: who, o: p.at, t: at }); } }
      else if (z === "miroir") { const at = s.own.length - 1 - p.at; if (s.own[at] === LIBRE) { add(at); ev.push({ k: "miroir", s: who, o: p.at, t: at }); } }
      else if (z === "eboulis") { const foes = r.shuffle(near[p.at]!.filter((j) => s.own[j]! >= 0 && s.own[j] !== p.col)).slice(0, s.r.slide); for (const at of foes) s.own[at] = LIBRE; if (foes.length) { credite(s, p.seats, 5 * foes.length); ev.push({ k: "eboulis", s: who, o: p.at, n: foes.length, x: foes.join(",") }); } }
      else if (z === "pont") { for (const i of p.seats) { s.bridge[i] = true; ev.push({ k: "pont", s: i, t: p.at }); } }
      else ev.push({ k: z, s: who, t: p.at });
    }
    const done = s.round >= s.rounds || !s.own.includes(LIBRE); if (done) return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "zones" }) };
    if (s.variant === "eveil" && s.round % 2 === 1) { const n = s.zones.length; light(s, 2, r); if (s.zones.length > n) ev.push({ k: "eveil", x: s.zones.slice(n).map((x) => x.at).join(",") }); }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : open(s, i), totals(s)), zones: s.zones.map((x) => ({ ...x })), bridge: i !== null && s.bridge[i]!, forge: s.r.forge }),
};
