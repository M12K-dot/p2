/**
 * La Règle cachée. Une porte laisse passer certaines cartes, et ne dit pas pourquoi.
 *
 * Deux équipes. Présenter une carte à la porte dit à toute son équipe si elle passe. Énoncer la loi peut
 * faire gagner tout de suite ; se tromper apprend aux deux équipes que ce n'est pas elle. La première
 * équipe qui l'énonce gagne. La loi a deux conditions, une seule en partie courte.
 */
import { RuleError, clone, drawTopics, field, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, mode, nombre, range, sujet, z, type Base, type Sujet } from "./commun";
import { COULEURS, FIGURES, NOMBRES, conditions, lois, memeLoi, passe, type Carte, type Loi } from "./listes";

const Rules = z.object({ rounds: z.int().min(4).max(18).default(12), shortRounds: z.int().min(3).max(12).default(8), carte: z.int().min(1).max(20).default(3), enonce: z.int().min(5).max(80).default(25), equipe: z.int().min(0).max(60).default(15) });
type R = z.infer<typeof Rules>;
type Essai = Carte & { ok: boolean; s: number };
export type CacheeState = Base & { r: R; loi: Loi; k: number; team: number[]; topics: Topic[]; mains: Carte[][]; vus: [Essai[], Essai[]]; faux: (Loi & { s: number })[]; pts: number[]; gagne: 0 | 1 | null };
export type CacheeChoice = { carte: number } | { dire: Loi };
export type CacheeView = { conditions: number; ou: boolean; mine: 0 | 1 | null; main: Carte[]; sujets: Sujet[]; vus: Essai[]; autres: number; faux: (Loi & { s: number })[]; loi: Loi | null; gagne: 0 | 1 | null; restantes: number };
const MAIN = 5;
const tire = (r: Rng): Carte => ({ c: r.int(0, COULEURS - 1), f: r.int(0, FIGURES - 1), n: r.int(1, 4) });
/** Les lois que ce camp ne peut pas encore écarter. */
export const plausibles = (s: CacheeState, t: 0 | 1) => lois(s.k).filter((l) => s.vus[t].every((e) => passe(l, e, s.variant === "ou") === e.ok) && !s.faux.some((f) => memeLoi(f, l)));
/** Une main variée : la porte doit pouvoir répondre oui et non. */
function main(loi: Loi, ou: boolean, r: Rng): Carte[] { for (;;) { const m = range(MAIN).map(() => tire(r)); const n = m.filter((x) => passe(loi, x, ou)).length; if (n > 0 && n < MAIN) return m; } }

export const cachee = mode<CacheeState, CacheeChoice, CacheeView, R>({
  rules: Rules, variants: ["classique", "ou"], seats: { min: 2, max: 24, fill: 4 }, teams: 2, camp: "table",
  setup(o, r, b) {
    // « ou » demande au moins deux conditions : avec une seule, il ne changerait rien
    const k = o.short && o.variant !== "ou" ? 1 : 2, loi = r.pick(lois(k));
    return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, loi, k, team: o.seats.map((x) => x.team), topics: drawTopics(o.topics, FIGURES + 1, r), mains: o.seats.map(() => main(loi, o.variant === "ou", r)), vus: [[], []], faux: [], pts: o.seats.map(() => 0), gagne: null };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  check(s, _i, raw) {
    const d = field(raw, "dire"); if (d === undefined) return { carte: nombre(raw, "carte", 0, MAIN - 1) };
    const un = (k: string, n: number) => (field(d, k) === null ? null : nombre(d, k, 0, n - 1)), loi = { c: un("c", COULEURS), f: un("f", FIGURES), n: un("n", NOMBRES.length) };
    if (conditions(loi) !== s.k) throw new RuleError("loi-incomplete"); if (s.faux.some((f) => memeLoi(f, loi))) throw new RuleError("loi-ecartee"); return { dire: loi };
  },
  demand: (s, i, c) => ("carte" in c ? { topic: s.topics[s.mains[i]![c.carte]!.f]!.id, difficulty: s.base } : { topic: s.topics[FIGURES]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const t = s.team[i]! as 0 | 1, left = plausibles(s, t), ou = s.variant === "ou";
    if (left.length === 1 || (left.length <= 3 && r.next() < 0.4) || s.round >= s.rounds) return { dire: r.pick(left.length ? left : lois(s.k)) };
    if (r.next() > s.ia[i]!) return { carte: r.int(0, MAIN - 1) };
    const split = s.mains[i]!.map((x, k) => ({ k, v: Math.abs(left.filter((l) => passe(l, x, ou)).length - left.length / 2) + r.next() * 0.5 })); return { carte: split.sort((a, b) => a.v - b.v)[0]!.k };
  },
  play(s, coups, r, ev, last) {
    const ou = s.variant === "ou", bons: number[] = [];
    for (const { seat, c } of coups) {
      const t = s.team[seat]! as 0 | 1;
      if ("carte" in c) {
        const x = s.mains[seat]![c.carte]!, ok = passe(s.loi, x, ou); s.vus[t].push({ ...x, ok, s: seat }); s.pts[seat]! += s.r.carte; s.mains[seat]![c.carte] = tire(r);
        const nous = s.team.flatMap((y, k) => (y === t ? [k] : [])); ev.push({ k: "porte", s: seat, t: x.c * 100 + x.f * 10 + x.n, n: Number(ok), to: nous }, { k: "presente", s: seat, to: s.team.flatMap((y, k) => (y === t ? [] : [k])) });
      } else if (memeLoi(c.dire, s.loi)) { bons.push(seat); s.pts[seat]! += s.r.enonce; ev.push({ k: "loi-dite", s: seat }); }
      else { if (!s.faux.some((f) => memeLoi(f, c.dire))) s.faux.push({ ...c.dire, s: seat }); ev.push({ k: "loi-fausse", s: seat, x: JSON.stringify(c.dire) }); }
      if (!s.mains[seat]!.some((x) => passe(s.loi, x, ou)) || s.mains[seat]!.every((x) => passe(s.loi, x, ou))) s.mains[seat] = main(s.loi, ou, r);
    }
    if (!bons.length && !last) return null;
    const camps = [0, 1].map((t) => bons.filter((i) => s.team[i] === t).length), rang = (t: number) => coups.filter((x) => s.team[x.seat] === t).length;
    // les deux équipes l'énoncent à la même manche : celle qui a le mieux répondu ce tour-ci ; sinon, égalité
    s.gagne = !bons.length ? null : camps[0] && camps[1] ? (rang(0) === rang(1) ? null : rang(0) > rang(1) ? 0 : 1) : camps[0] ? 0 : 1;
    const draw = bons.length > 0 && s.gagne === null, won = (i: number) => (draw ? true : s.team[i] === s.gagne); ev.push({ k: "loi-revelee" });
    return bilan(s, { reason: draw ? "loi-ensemble" : s.gagne === null ? "loi-gardee" : "loi-trouvee", won, scores: s.pts.map((p, i) => p + (won(i) && bons.length ? s.r.equipe : 0)) });
  },
  view(s, i) {
    const t = i === null ? null : (s.team[i]! as 0 | 1);
    return { conditions: s.k, ou: s.variant === "ou", mine: t, main: i === null ? [] : clone(s.mains[i]!), sujets: s.topics.map(sujet), vus: t === null ? clone([...s.vus[0], ...s.vus[1]]) : clone(s.vus[t]), autres: t === null ? 0 : s.vus[1 - t]!.length, faux: clone(s.faux), loi: s.over ? { ...s.loi } : null, gagne: s.gagne, restantes: t === null ? 0 : plausibles(s, t).length };
  },
});
