import type { Rng } from "../../rng";
import { bilan, entier, hasard, jeu, justesDe, manches, paie, piocher, refDe, reg, retenir, z, type Socle } from "./commun";
import type { Defi } from "./defis";
import { familles, heurte, plat, type Famille } from "./paquet";

const Rules = z.object({ ...manches(6, 4), duo: reg(1, 20, 1), trio: reg(1, 20, 1), whole: reg(0, 20, 2), wholeTrio: reg(0, 20, 4) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; score: number[] }; type C = { table: number };
type Fil = { tete: string; ctx: string | null; cartes: string[]; f: number };
export type CorrespondanceView = { score: number[]; tables: { subject: string; tetes: string[]; cartes: number; points: number; tout: number }[] };

/** Trois notions et leurs cartes. Un même exercice d'abord : il garantit que chaque carte n'a qu'une tête. */
function trios(s: S, r: Rng): Fil[] | null {
  const toutes = familles(s.paquet.feuilles), par = new Map<number, Famille[]>(); for (const x of toutes) par.set(x.f, [...(par.get(x.f) ?? []), x]);
  const fil = (x: Famille, n: number): Fil => ({ tete: x.tete, ctx: x.ask || null, cartes: r.shuffle(x.membres).sort((a, b) => Number(a.length > 60) - Number(b.length > 60)).slice(0, n), f: x.f });
  const groupes = [...par.values()].filter((l) => l.length >= 2), neufs = groupes.filter((l) => !s.deja.includes(plat(l[0]!.tete))), maths = toutes.filter((x) => par.get(x.f)!.length === 1);
  const l = groupes.length && (!maths.length || r.next() < groupes.length / (groupes.length + maths.length / 3)) ? r.pick(neufs.length ? neufs : groupes) : null;
  if (l) return l.length >= 3 ? r.shuffle(l).slice(0, 3).map((x) => fil(x, 2)) : l.map((x) => fil(x, 3));
  const out: Fil[] = [], vus = new Set<string>();
  for (const x of r.shuffle(maths)) { const c = refDe(s, x.f).chapterId, y = fil(x, 2), a = (t: string) => { const [lu = "", carte = ""] = t.split(" → "); return { lu, carte, ctx: null }; }; if (out.length < 3 && !vus.has(c) && !out.some((o) => o.cartes.some((u) => y.cartes.some((v) => heurte(a(u), a(v)))))) { vus.add(c); out.push(y); } }
  return out.length >= 2 ? out : null;
}
function fils(s: S, table: number): Fil[] {
  const r = hasard(s, "fils", table); if (table === 1) { const t = trios(s, r); if (t) return t; }
  return piocher(s, r, 4, 4, { max: 80 }).map((x) => ({ tete: x.lu, ctx: x.ctx, cartes: [x.carte], f: x.f }));
}

/** Le Jeu de correspondance : relier la notion, son exemple et sa formule, d'un fil tendu. */
export const correspondance = jeu<S, C, CorrespondanceView, R>({
  rules: Rules, variants: ["toile", "seche"], seats: { min: 1, max: 40, fill: 6 },
  cartes: ({ rules, short }) => ({ paires: 12 + 4 * (short ? rules.shortRounds : rules.rounds), familles: 8 }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, score: o.seats.map(() => 0) }),
  check: (_s, _i, raw) => ({ table: entier(raw, "table", 0, 1) }),
  dur: (c) => c.table,
  defi(s, _i, c): Defi {
    const l = fils(s, c.table), cartes = hasard(s, "melange", c.table).shuffle(l.flatMap((x, k) => x.cartes.map((t) => ({ t, k }))));
    return { forme: "relier", ref: refDe(s, l[0]!.f), n: cartes.length, ask: l.every((x) => x.ctx === l[0]!.ctx) ? l[0]!.ctx : null, regard: null, table: cartes.map((x) => x.t), lectures: l.map((x) => ({ lu: x.tete, ctx: x.ctx })), attendu: cartes.map((x) => x.k), correction: l.map((x) => `${x.tete} → ${x.cartes.join(", ")}`), retenir: retenir(s, l[0]!.f) };
  },
  bot: (s, i, r) => ({ table: r.next() < s.skill[i]! - 0.1 ? 1 : 0 }),
  joue(s, coups, _r, ev) {
    for (const c of coups) if (c.ok) {
      const j = justesDe(c), tout = j === c.justes.length;
      // variante « sèche » : seuls les plateaux reliés en entier comptent
      if (s.variant === "seche" && !tout) { ev.push({ k: "presque", s: c.s }); continue; }
      const n = paie(j * (c.c.table ? s.rules.trio : s.rules.duo) + (tout ? (c.c.table ? s.rules.wholeTrio : s.rules.whole) : 0) + (s.variant === "seche" ? 2 : 0), c); s.score[c.s]! += n; ev.push({ k: tout ? "toile" : "fils", s: c.s, n, t: j });
    }
  },
  bilan: (s) => bilan(s, { reason: "total", scores: s.score }),
  view: (s) => ({ score: s.score, tables: [0, 1].map((t) => { const l = fils(s, t), trio = l.some((x) => x.cartes.length > 1); return { subject: refDe(s, l[0]!.f).subject, tetes: l.map((x) => x.tete), cartes: l.reduce((n, x) => n + x.cartes.length, 0), points: trio ? s.rules.trio : s.rules.duo, tout: trio ? s.rules.wholeTrio : s.rules.whole }; }) }),
});
