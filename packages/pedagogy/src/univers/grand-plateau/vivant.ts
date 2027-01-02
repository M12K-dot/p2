/**
 * Le Plateau vivant. La carte se modifie entre les tours.
 *
 * Le plateau est un mécanisme de dalles. Après chaque manche, une ligne ou une colonne glisse
 * d'une case, ou un carré tourne d'un quart de tour, avec les pierres dessus. Le mouvement est
 * annoncé avant de jouer : on pose pour la carte d'après. Aucune pierre ne se perd ; ce qui compte
 * est ta plus longue chaîne, qui vaut double. « Deux rouages » : deux mouvements par manche.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, type Engine, type Ev } from "../moteur";
import { COULEURS, arbitre, ask, bilan, caseOf, choisir, coeur, coins, cote, credite, flou, libres, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, bouge, carre, groupes, type Mouvement } from "./plan";

export const VivantRules = z.object({ ...rounds(8, 6), /** Ce que vaut une pierre de ta plus longue chaîne, en plus d'elle-même. */ chain: z.int().min(0).max(4).default(1) });
type R = z.infer<typeof VivantRules>;
export type VivantState = Coeur & { r: R; next: Mouvement[] };
export type VivantChoice = { at: number };
export type VivantView = Base & { next: Mouvement[]; /** La plus longue chaîne de chaque couleur. */ chain: number[][] };

const chains = (s: Pick<VivantState, "carte" | "own" | "col">) => { const g = groupes(s.carte, s.own); return Array.from({ length: nCouleurs(s) }, (_, c) => g.filter((x) => x.own === c).sort((a, b) => b.cells.length - a.cells.length || a.cells[0]! - b.cells[0]!)[0]?.cells ?? []); };
const totals = (s: VivantState) => chains(s).map((g, c) => s.own.filter((o) => o === c).length + s.r.chain * g.length);
export const after = (s: Pick<VivantState, "carte" | "own" | "next">) => s.next.reduce((own, m) => { const to = bouge(s.carte, m), out = [...own]; own.forEach((o, i) => { out[to[i]!] = o; }); return out; }, s.own);
/** Un mouvement qui déplace au moins une pierre, pour qu'il se passe toujours quelque chose. */
function announce(s: VivantState, r: Rng): Mouvement[] {
  const w = s.carte.w, one = (): Mouvement => { const d = r.pick([1, -1] as const), k = r.int(0, 2); if (k === 0) return { k: "ligne", i: r.int(0, w - 1), d }; if (k === 1) return { k: "colonne", i: r.int(0, w - 1), d }; const n = r.pick([2, 3]); return { k: "tour", x: r.int(0, w - n), y: r.int(0, w - n), n, d }; };
  return Array.from({ length: s.variant === "rouages" ? 2 : 1 }, () => { let m = one(); for (let k = 0; k < 12 && !bouge(s.carte, m).some((to, i) => to !== i && s.own[i]! >= 0); k++) m = one(); return m; });
}

export const vivant: Engine<VivantState, VivantChoice, VivantView, R> = {
  rules: VivantRules, variants: ["classique", "rouages"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, carte = carre(cote(o.seats.length * n * 0.75, 6, 12, 1.45)), s: VivantState = { ...coeur(o, r, carte, o.seats.map((_, i) => i % COULEURS)), r: o.rules, next: [] };
    coins(carte).slice(0, nCouleurs(s)).forEach((at, c) => { s.own[at] = c; }); s.next = announce(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, _i, raw) { const at = caseOf(s, raw); refuse(s.own[at] === LIBRE, "case-prise"); return { at }; },
  demand: (s, _i, c) => ask(s, c.at),
  bot(s, i, r) {
    const c = s.col[i]!, had = Math.max(0, ...groupes(s.carte, after(s)).filter((g) => g.own === c).map((g) => g.cells.length));
    return { at: choisir(r, libres(s.own), (at) => { const own = [...s.own]; own[at] = c; const g = groupes(s.carte, after({ ...s, own })); return 1.2 * (Math.max(...g.filter((x) => x.own === c).map((x) => x.cells.length)) - had) + 0.3 * g.filter((x) => x.own === c && x.cells.length > 1).length; }, flou(s, i, 2.6)) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = []; rates(s, moves, ev);
    for (const p of arbitre(s, moves.filter((m) => m.choice && hit(m)).map((m) => ({ seat: m.seat, at: m.choice!.at, strength: m.strength })), ev)) { s.own[p.at] = p.col; credite(s, p.seats, 10); for (const i of p.seats) ev.push({ k: "pose", s: i, t: p.at }); }
    // le mécanisme ne s'arme qu'avec une bonne réponse : si tout le monde rate, rien ne bouge, et le même mouvement reste annoncé
    if (!moves.some((m) => m.choice && hit(m))) { ev.push({ k: "grippe" }); if (s.round >= s.rounds) return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "chaine", marge: 5 }) }; s.round++; return { state: s, events: ev, outcome: null }; }
    const was = chains(s).map((g) => g.length); s.own = after(s);
    s.next.forEach((m, i) => ev.push({ k: m.k === "tour" ? "tourne" : "glisse", t: i, n: m.k === "tour" ? m.n : m.i + 1, x: m.k }));
    chains(s).forEach((g, c) => { if (g.length > was[c]!) ev.push({ k: "chaine", o: c, n: g.length }); else if (g.length < was[c]!) ev.push({ k: "chaine-rompue", o: c, n: g.length }); });
    const done = s.round >= s.rounds || !s.own.includes(LIBRE); if (done) return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "chaine", marge: 5 }) };
    s.next = announce(s, r); s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : libres(s.own), totals(s)), next: s.next.map((m) => ({ ...m })), chain: chains(s) }),
};
