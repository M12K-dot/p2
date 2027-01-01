import { cites as C } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/**
 * Les choix d'une manche, mode par mode, sans un mot : des champs, et pour chacun les valeurs possibles.
 * La scène et le panneau touchent les mêmes champs. Le serveur revérifie tout.
 */
export type Val = number | string;
export type Draft = Record<string, Val>;
export type Option = { val: Val; ok: boolean; /** Rang de la matière de la question dans `sujets` ; null : pas de question. */ sujet: number | null };
export type Champ = { cle: string; options: Option[]; /** Se touche aussi sur la scène. */ scene: boolean };
type V = Pick<MatchView, "mode" | "world">;
const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => i + from), num = (x: Val | undefined): number | null => (typeof x === "number" ? x : null);
const opts = (vals: readonly Val[], ok: (x: never) => boolean = () => true, sujet: (x: never, i: number) => number | null = () => null): Option[] => vals.map((val, i) => ({ val, ok: ok(val as never), sujet: sujet(val as never, i) }));
const champ = (cle: string, options: Option[], scene = true): Champ => ({ cle, options, scene });

/** Ce qu'il reste à choisir, selon ce qui l'est déjà. */
export function champs(v: V, d: Draft = {}): Champ[] {
  if (!v.world) return []; const self = (x: number) => x;
  switch (v.mode) {
    case "la-guilde": { const w = v.world as C.GuildeView; return w.spec === null ? [champ("spec", opts(w.offre)), champ("motif", opts(w.motifs))] : [champ("v", opts(w.table.map((_, i) => i), undefined, self))]; }
    case "la-conquete-des-territoires": { const w = v.world as C.ConqueteView, at = num(d.at); return [champ("at", opts(range(16), (x: number) => w.open.includes(x), self)), champ("force", opts([1, 2, 3], undefined, () => at), false)]; }
    case "la-diplomatie": {
      const w = v.world as C.DiplomatieView, a = num(d.a), me = w.mine, lie = (c: number) => w.traites.find((t) => (t.a === me && t.b === c) || (t.b === me && t.a === c)), n = w.traites.filter((t) => t.a === me || t.b === me).length;
      const act = champ("act", opts(["proposer", "rompre", "recevoir"], (x: string) => (a === null ? true : x === "recevoir" || (x === "proposer" ? !lie(a) && n < w.ties : !!lie(a) && lie(a)!.rompu === null)), () => a), false);
      return [champ("a", opts(range(6), (c: number) => c !== me, self)), ...(a === null ? [] : [act]), ...(a !== null && d.act === "proposer" ? [champ("genre", opts([0, 1, 2], undefined, () => a), false)] : [])];
    }
    case "le-gouvernement": { const w = v.world as C.GouvernementView; return w.candidats.length ? [champ("figure", opts(w.candidats))] : [champ("loi", opts(w.projets, undefined, (_: number, i) => i))]; }
    case "l-economie-du-monde": {
      const w = v.world as C.EconomieView, st = w.mine === null ? [0, 0, 0, 0] : w.stock[w.mine]!, can = (c: C.Commande) => c.besoin.every((x, b) => st[b]! >= x), act = d.act, swap = range(4).some((a) => st[a]! >= w.swap && range(4).some((b) => b !== a && w.halle[b]! >= w.swap));
      const first = champ("act", opts(["produire", "echanger", "livrer"], (x: string) => (x === "produire" ? st.some((n) => n < w.store) : x === "livrer" ? w.commandes.some(can) : swap)), false);
      if (act === "produire") return [first, champ("bien", opts(range(4), (b: number) => st[b]! < w.store, self))]; if (act === "livrer") return [first, champ("c", opts(range(w.commandes.length), (c: number) => can(w.commandes[c]!), (c: number) => 4 + c))];
      return act === "echanger" ? [first, champ("donne", opts(range(4), (b: number) => st[b]! >= w.swap, () => 7)), champ("prend", opts(range(4), (b: number) => w.halle[b]! >= w.swap && b !== d.donne, () => 7))] : [first];
    }
    case "les-guerres-de-guildes": return [champ("pont", opts([0, 1, 2], undefined, self)), champ("troupe", opts([0, 1, 2], undefined, () => num(d.pont)), false)];
    case "les-missions-collectives": { const w = v.world as C.MissionsView; return [champ("t", opts([0, 1, 2], (t: number) => w.open.includes(t), self))]; }
    case "la-construction-de-ville": { const w = v.world as C.ConstructionView, p = num(d.plan); return [champ("plan", opts([0, 1, 2], (x: number) => w.open[x]!.length > 0, self), false), champ("at", opts(range(C.PARCELLES), (x: number) => (p === null ? w.open.some((o) => o.includes(x)) : w.open[p]!.includes(x)), () => p))]; }
    case "le-conseil-des-guildes": { const e = num(d.e); return [champ("e", opts([0, 1, 2, 3], undefined, self), false), champ("a", opts(range(6), undefined, () => e)), champ("force", opts([1, 2], undefined, () => e), false)]; }
    case "le-marche-mondial": { const w = v.world as C.MarcheView, here = w.mine === null ? 0 : w.port[w.mine]!, b = num(d.bien), to = num(d.vers); return [champ("vers", opts(range(C.PORTS), (p: number) => w.open.includes(p), self)), champ("bien", opts(range(4), (x: number) => w.stock[here]![x]! >= 1, () => to), false), champ("lots", opts(range(w.hold, 1), (n: number) => b === null || w.stock[here]![b]! >= n, () => to), false)]; }
    case "la-grande-menace": {
      const w = v.world as C.MenaceView, act = d.act, first = champ("act", opts(["paravent", "harpon", "rallumer"], (x: string) => x === "harpon" || w.brume.some((b) => (x === "rallumer" ? b : !b)), (x: string) => (x === "harpon" ? C.PLACES : num(d.at))), false);
      return act === "harpon" ? [first] : [first, champ("at", opts(range(C.PLACES), (i: number) => act === undefined || w.brume[i] === (act === "rallumer"), self))];
    }
    case "les-classes-de-personnages": { const w = v.world as C.MetiersView; if (w.round === 1) return [champ("metier", opts(range(C.METIERS)))]; return [...(w.evolue ? [champ("branche", opts([0, 1]), false)] : []), champ("o", opts(range(w.obstacles.length), undefined, self))]; }
    case "les-saisons-du-monde": { const w = v.world as C.SaisonsView; return [champ("t", opts([0, 1, 2, 3], (t: number) => w.open.includes(t), self))]; }
    case "la-revolution": { const w = v.world as C.RevolutionView; if (w.vote) return [champ("nouvelle", opts(w.vote))]; const q = num(d.q); return [champ("q", opts(range(C.QUARTIERS), (x: number) => w.open.includes(x), self)), champ("arg", opts(range(C.ARGUMENTS), (a: number) => !(w.gene === 2 && w.dernier === a), () => q), false), champ("force", opts([1, 2], undefined, () => q), false)]; }
    case "le-monde-vivant": { const w = v.world as C.VivantView, p = num(d.p); return [champ("p", opts([0, 1, 2, 3], (x: number) => w.open[x]!.length > 0, self), false), champ("at", opts(range(C.L5 * C.H4), (x: number) => (p === null ? w.open.some((o) => o.includes(x)) : w.open[p]!.includes(x)), () => p))]; }
    default: return [];
  }
}
const permis = (c: Champ | undefined, x: Val | undefined) => x !== undefined && !!c?.options.some((o) => o.ok && o.val === x);
/** Ajoute ce qu'on vient de toucher. Ce qui ne va plus avec disparaît ; ce qui n'a qu'une valeur possible se remplit. */
export function merge(v: V, old: Draft, touch: Draft): Draft {
  let d: Draft = { ...old, ...touch };
  // toucher une île choisit aussi le geste qui lui va
  if (v.mode === "la-grande-menace" && typeof touch.at === "number") { const dark = (v.world as C.MenaceView).brume[touch.at]; d.act = dark ? "rallumer" : "paravent"; }
  for (let pass = 0; pass < 3; pass++) {
    const list = champs(v, d), keep: Draft = {};
    for (const c of list) { const x = d[c.cle]; if (permis(c, x)) keep[c.cle] = x!; else if (x !== undefined && c.cle in touch) { /* le dernier geste gagne : on lâche ce qui l'empêche */ for (const other of list) if (other.cle !== c.cle && !(other.cle in touch)) { const { [other.cle]: _out, ...rest } = d; if (permis(champs(v, rest).find((y) => y.cle === c.cle), x)) { d = rest; keep[c.cle] = x; delete keep[other.cle]; break; } } } }
    for (const c of champs(v, keep)) { const ok = c.options.filter((o) => o.ok); if (keep[c.cle] === undefined && ok.length === 1 && c.cle !== "at") keep[c.cle] = ok[0]!.val; }
    if (JSON.stringify(keep) === JSON.stringify(d)) break; d = keep;
  }
  return d;
}
/** Point de départ : l'élan, le pas et la charge ont une valeur simple, le reste attend un geste. */
export const fresh = (v: V): Draft => merge(v, {}, Object.fromEntries(champs(v).flatMap((c) => (c.cle === "force" || c.cle === "lots" ? [[c.cle, 1]] : []))));
/** Le choix peut partir quand chaque champ a une valeur permise. */
export const complete = (v: V, d: Draft): boolean => { const list = champs(v, d); return list.length > 0 && list.every((c) => permis(c, d[c.cle])); };
/** Ce qui part au serveur : rien de plus que les champs du mode. */
export function outgoing(v: V, d: Draft): Draft { return Object.fromEntries(champs(v, d).flatMap((c) => (d[c.cle] === undefined ? [] : [[c.cle, d[c.cle]!]]))); }
/** La matière de la question que ce choix demandera. null : pas encore assez choisi, ou pas de question. */
export function sujetDe(v: V, d: Draft): C.Sujet | null { for (const c of [...champs(v, d)].reverse()) { const o = c.options.find((x) => x.val === d[c.cle]); if (o && o.sujet !== null) return (v.world as { sujets: C.Sujet[] }).sujets[o.sujet] ?? null; } return null; }
