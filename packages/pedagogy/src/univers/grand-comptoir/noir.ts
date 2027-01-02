/**
 * Le Marché noir. Un marché de nuit, sans étiquettes. Six caisses, six valeurs, et des billets qui en parlent.
 *
 * Chaque billet dit qu'une caisse vaut plus qu'une autre. La plupart disent vrai, quelques-uns mentent, et rien
 * ne le montre. À chaque manche on fait vérifier un de ses billets, on en échange un contre un billet de la
 * table, dont on ne voit que les deux caisses, ou on achète une caisse. Un billet démasqué comme faux apprend
 * autant qu'un vrai. À l'aube, on ouvre ses trois caisses. Tout le monde peut acheter la même.
 */
import { RuleError, clamp, drawTopics, field, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, entier, jeu, rang, sujet, z, type Socle, type Sujet } from "./commun";
import { VALEURS } from "./listes";

const Rules = z.object({ rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(9).default(6), faux: z.int().min(0).max(60).default(25), fauxPlus: z.int().min(0).max(60).default(45), main: z.int().min(1).max(4).default(2), achats: z.int().min(1).max(4).default(3) });
type R = z.infer<typeof Rules>;
/** « `a` vaut plus que `b` ». `vrai` reste au serveur. */
type Billet = { a: number; b: number; vrai: boolean; topic: Topic };
type S = Socle & { r: R; valeurs: number[]; pool: Topic[]; mains: (Billet & { su: boolean })[][]; table: (Billet & { par: number | null })[]; achats: number[][] };
export type NoirChoice = { verifie: number } | { donne: number; prend: number } | { achete: number };
export type NoirView = {
  round: number; rounds: number; achatsMax: number; faux: number; /** `su` : null tant qu'on ne l'a pas fait vérifier. */ billets: (Sujet & { a: number; b: number; su: boolean | null })[];
  /** Un billet posé : les deux caisses dont il parle, pas ce qu'il en dit. */ table: (Sujet & { x: number; y: number; par: number | null })[]; achats: number[]; valeurs: number[] | null; joueurs: { achats: number; verifies: number }[];
};
function billet(s: Pick<S, "valeurs" | "pool" | "r" | "variant">, r: Rng): Billet {
  const a = r.int(0, 5), b = r.pick(rang(6).filter((x) => x !== a)), up = s.valeurs[a]! > s.valeurs[b]!, vrai = r.int(1, 100) > (s.variant === "faussaires" ? s.r.fauxPlus : s.r.faux);
  return { ...(up === vrai ? { a, b } : { a: b, b: a }), vrai, topic: r.pick(s.pool) };
}
/** Ce qu'une main laisse penser de chaque caisse. */
const estime = (m: S["mains"][number]) => { const e = rang(6).map(() => 0); for (const x of m) { const w = x.su ? (x.vrai ? 2 : -2) : 1; e[x.a]! += w; e[x.b]! -= w; } return e; };

export const noir = jeu<S, NoirChoice, NoirView, R>({
  rules: Rules, variants: ["classique", "faussaires"], seats: { min: 1, max: 40, fill: 5 },
  setup(o, r, b) {
    const s = { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, valeurs: r.shuffle(VALEURS), pool: drawTopics(o.topics, 8, r), mains: [] as S["mains"], table: [] as S["table"], achats: o.seats.map(() => [] as number[]) };
    s.mains = o.seats.map(() => rang(o.rules.main).map(() => ({ ...billet(s, r), su: false }))); s.table = rang(clamp(o.seats.length, 4, 6)).map(() => ({ ...billet(s, r), par: null })); return s;
  },
  check(s, i, raw) {
    const main = s.mains[i]!;
    if (field(raw, "achete") !== undefined) { const c = entier(raw, "achete", 0, 5); if (s.achats[i]!.includes(c)) throw new RuleError("deja-achetee"); if (s.achats[i]!.length >= s.r.achats) throw new RuleError("assez-de-caisses"); return { achete: c }; }
    if (field(raw, "verifie") !== undefined) { const k = entier(raw, "verifie", 0, main.length - 1); if (main[k]!.su) throw new RuleError("deja-verifie"); return { verifie: k }; }
    return { donne: entier(raw, "donne", 0, main.length - 1), prend: entier(raw, "prend", 0, s.table.length - 1) };
  },
  demand: (s, i, c) => ("achete" in c ? { topic: null, difficulty: s.base } : { topic: ("verifie" in c ? s.mains[i]![c.verifie]! : s.table[c.prend]!).topic.id, difficulty: s.base }),
  bot(s, i, r) {
    const m = s.mains[i]!, need = s.r.achats - s.achats[i]!.length, left = s.rounds - s.round + 1, e = estime(m), blind = m.map((_, k) => k).filter((k) => !m[k]!.su);
    if (need > 0 && (left <= need + 1 || r.next() < 0.12)) return { achete: rang(6).filter((c) => !s.achats[i]!.includes(c)).sort((a, b) => e[b]! - e[a]! || a - b)[0]! };
    if (blind.length && r.next() < 0.6) return { verifie: r.pick(blind) }; return { donne: r.int(0, m.length - 1), prend: r.int(0, s.table.length - 1) };
  },
  joue(s, coups, _r, ev) {
    const table = [...s.table], pris = new Set<number>(), pose: S["table"] = [];
    for (const c of coups) {
      const m = s.mains[c.s]!; if (!c.ok) { ev.push({ k: "lampe-soufflee", s: c.s }); continue; }
      if ("achete" in c.c) { s.achats[c.s]!.push(c.c.achete); ev.push({ k: "achete", s: c.s, t: c.c.achete }); continue; }
      if ("verifie" in c.c) { const b = m[c.c.verifie]!; b.su = true; ev.push({ k: b.vrai ? "billet-vrai" : "billet-faux", s: c.s, t: b.a, o: b.b, to: [c.s] }); ev.push({ k: "verifie", s: c.s }); continue; }
      const got = table[c.c.prend]!, { su: _su, ...mine } = m[c.c.donne]!; pose.push({ ...mine, par: c.s }); pris.add(c.c.prend); const { par, ...neuf } = got;
      m[c.c.donne] = { ...neuf, su: false }; ev.push({ k: "echange", s: c.s, t: got.a, n: got.b, ...(par === null ? {} : { o: par }), to: [c.s] }); ev.push({ k: "troque", s: c.s });
    }
    // un billet pris par plusieurs est recopié pour chacun ; les billets donnés prennent les places vides
    s.table = [...table.filter((_, k) => !pris.has(k)), ...pose].slice(-Math.max(6, table.length));
  },
  bilan: (s) => bilan(s, { reason: "aube", scores: s.achats.map((a) => a.reduce((n, c) => n + s.valeurs[c]!, 0)), exploit: (i) => [40, 60].every((v) => s.achats[i]!.some((c) => s.valeurs[c] === v)) }),
  view(s, i) {
    return { round: s.round, rounds: s.rounds, achatsMax: s.r.achats, faux: s.variant === "faussaires" ? s.r.fauxPlus : s.r.faux, billets: i === null ? [] : s.mains[i]!.map((b) => ({ ...sujet(b.topic), a: b.a, b: b.b, su: b.su ? b.vrai : null })), table: s.table.map((b) => ({ ...sujet(b.topic), x: Math.min(b.a, b.b), y: Math.max(b.a, b.b), par: b.par })), achats: i === null ? [] : [...s.achats[i]!], valeurs: s.fini ? [...s.valeurs] : null, joueurs: s.achats.map((a, k) => ({ achats: a.length, verifies: s.mains[k]!.filter((b) => b.su).length })) };
  },
});
