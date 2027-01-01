/**
 * Le Jeu des alliances. On ne gagne qu'à plusieurs, sans savoir avec qui.
 *
 * Chacun appartient en secret à une maison, et ne connaît que la sienne. On aide un joueur : la lanterne de
 * SA maison monte, devant tout le monde. En suivant qui aide qui et quelle lanterne bouge, on devine les
 * siens. À la fin, chacun nomme ses alliés. La maison la mieux éclairée gagne tout entière.
 */
import { RuleError, clone, drawTopics, field, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, mode, nombre, oui, range, sujet, z, type Base, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(3).max(14).default(9), shortRounds: z.int().min(2).max(10).default(6), aide: z.int().min(1).max(10).default(2), soi: z.int().min(0).max(8).default(1), allie: z.int().min(0).max(20).default(4) });
type R = z.infer<typeof Rules>;
/** Une manche passée : qui a aidé qui (soi-même : pour sa maison), et de combien chaque lanterne a monté. */
type Page = { aides: [number, number][]; hausses: number[] };
export type AlliancesState = Base & { r: R; maison: number[]; total: number[]; topics: Topic[]; pages: Page[]; nommes: (number[] | null)[] };
export type AlliancesChoice = { aide: number } | { soi: true } | { allies: number[] };
export type AlliancesView = { finale: boolean; mine: number | null; allies: number; total: number[]; sujets: Sujet[]; pages: Page[]; /** Variante « carnet » : maisons encore possibles de chacun. */ pistes: number[][] | null; maison: number[] | null; nommes: (number[] | null)[] | null; /** De combien monte une lanterne : une aide, pour soi, un allié bien nommé. */ hausses: [number, number, number] };
const taille = (n: number) => (n <= 7 ? 2 : n <= 12 ? 3 : 4);
const hausses = (s: AlliancesState, m: readonly number[], aides: Page["aides"]) => { const h = s.total.map(() => 0); for (const [a, b] of aides) h[m[b]!]! += a === b ? s.r.soi : s.r.aide; return h; };
const colle = (s: AlliancesState, m: readonly number[]) => s.pages.every((p) => { const h = hausses(s, m, p.aides); return h.every((x, k) => x === p.hausses[k]); });
/** Des répartitions des maisons compatibles avec ce que `i` a vu. Toutes si la table est petite, sinon un échantillon. */
export function mondes(s: AlliancesState, i: number, r: Rng): number[][] {
  const n = s.maison.length, places = s.total.map((_, k) => s.maison.filter((x) => x === k).length - Number(s.maison[i] === k)), autres = range(n).filter((x) => x !== i), out: number[][] = [];
  if (n <= 8) { const m = [...s.maison], go = (k: number) => { if (k === autres.length) { if (colle(s, m)) out.push([...m]); return; } for (const [h, left] of places.entries()) if (left) { places[h]!--; m[autres[k]!] = h; go(k + 1); places[h]!++; } }; go(0); return out; }
  const bag = places.flatMap((x, k) => Array<number>(x).fill(k)); for (let t = 0; t < 300 && out.length < 40; t++) { const b = r.shuffle(bag), m = [...s.maison]; autres.forEach((x, k) => { m[x] = b[k]!; }); if (colle(s, m)) out.push(m); }
  return out;
}
const finale = (s: AlliancesState) => s.round >= s.rounds;
const nAllies = (s: AlliancesState, i: number) => s.maison.filter((x) => x === s.maison[i]).length - 1;

export const alliances = mode<AlliancesState, AlliancesChoice, AlliancesView, R>({
  // toute la table attend une bonne réponse d'élève : sans cela, un guerrier immobile trahirait sa maison
  camp: "table", rules: Rules, variants: ["classique", "carnet"], seats: { min: 4, max: 24, fill: 6 },
  setup(o, r, b) {
    const n = o.seats.length, k = Math.max(2, Math.floor(n / taille(n))), who = r.shuffle(range(n)), maison = Array<number>(n).fill(0); who.forEach((x, j) => { maison[x] = j % k; });
    return { ...b, r: o.rules, rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) + 1, maison, total: range(k).map(() => 0), topics: drawTopics(o.topics, 3, r), pages: [], nommes: o.seats.map(() => null) };
  },
  quiz: (s) => !finale(s),
  check(s, i, raw) {
    if (finale(s)) { const a = field(raw, "allies"), n = nAllies(s, i); if (!Array.isArray(a) || a.length !== n || new Set(a).size !== n) throw new RuleError("compte-allies"); return { allies: a.map((x) => { const v = nombre({ x }, "x", 0, s.maison.length - 1); if (v === i) throw new RuleError("soi-meme"); return v; }).sort((x, y) => x - y) }; }
    if (field(raw, "soi") !== undefined) { if (!oui(raw, "soi")) throw new RuleError("invalide"); return { soi: true }; }
    const aide = nombre(raw, "aide", 0, s.maison.length - 1); if (aide === i) throw new RuleError("soi-meme"); return { aide };
  },
  demand: (s, i, c) => ("allies" in c ? null : { topic: s.topics[(s.round + i) % 3]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const w = mondes(s, i, r), pals = range(s.maison.length).filter((x) => x !== i).map((x) => ({ x, p: w.length ? w.filter((m) => m[x] === m[i]).length / w.length : 0, z: r.next() })), sorted = pals.sort((a, b) => b.p - a.p || b.z - a.z);
    if (finale(s)) { const pick = r.next() < 0.3 + s.ia[i]! * 0.7 ? sorted : [...pals].sort((a, b) => a.z - b.z); return { allies: pick.slice(0, nAllies(s, i)).map((x) => x.x).sort((a, b) => a - b) }; }
    if (r.next() < 0.12) return { soi: true }; return { aide: (r.next() < 0.3 + s.ia[i]! * 0.7 ? sorted[0]! : r.pick(sorted)).x };
  },
  play(s, coups, _r, ev, last) {
    if (last) {
      for (const { seat, c } of coups) { const a = (c as { allies: number[] }).allies, ok = a.filter((x) => s.maison[x] === s.maison[seat]).length; s.nommes[seat] = a; s.total[s.maison[seat]!]! += ok * s.r.allie; ev.push({ k: ok ? "allie-trouve" : "allie-rate", s: seat, n: ok, t: s.maison[seat]! }); }
      // sans une seule aide réussie, aucune maison ne gagne
      const top = Math.max(...s.total), win = s.pages.length ? s.total.flatMap((x, k) => (x === top && x > 0 ? [k] : [])) : []; ev.push({ k: "masques" });
      return bilan(s, { reason: win.length ? `maison-${win.length > 1 ? "egalite" : win[0]}` : "maison-aucune", won: (i) => win.includes(s.maison[i]!), scores: s.maison.map((m, i) => s.total[m]! + (s.nommes[i] ?? []).filter((x) => s.maison[x] === m).length) });
    }
    const aides = coups.map(({ seat, c }): [number, number] => ["aide" in c ? seat : seat, "aide" in c ? c.aide : seat]).sort((a, b) => a[0] - b[0]), h = hausses(s, s.maison, aides);
    for (const [a, b] of aides) ev.push(a === b ? { k: "pour-soi", s: a } : { k: "aide", s: a, o: b }); h.forEach((x, k) => { s.total[k]! += x; if (x) ev.push({ k: "lanterne", t: k, n: x }); });
    if (aides.length) s.pages.push({ aides, hausses: h }); return null;
  },
  view(s, i) {
    const w = i !== null && s.variant === "carnet" && s.maison.length <= 8 && !s.over ? mondes(s, i, null as never) : null;
    return { finale: finale(s), mine: i === null ? null : s.maison[i]!, allies: i === null ? 0 : nAllies(s, i), total: [...s.total], sujets: i === null ? [] : [sujet(s.topics[(s.round + i) % 3]!)], pages: clone(s.pages), pistes: w && range(s.maison.length).map((x) => [...new Set(w.map((m) => m[x]!))].sort()), maison: s.over ? [...s.maison] : null, nommes: s.over ? clone(s.nommes) : null, hausses: [s.r.aide, s.r.soi, s.r.allie] };
  },
});
