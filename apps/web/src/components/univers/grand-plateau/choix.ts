import { plateau as P } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/** Le choix en cours. Il peut être incomplet : un piton sans pierres données, une pièce qui ne tient pas encore. */
export type Draft = Record<string, unknown> | null;
export const num = (x: unknown): number | null => (typeof x === "number" ? x : null);
export type Regle = { mode: string; w: P.Base; /** Le championnat autour, s'il y en a un. */ cup: P.ChampionView | null };
/** La règle qu'on joue maintenant : celle du mode, ou celle de l'étape au championnat. */
export function regle(v: Pick<MatchView, "mode" | "world">): Regle | null {
  if (!v.world) return null; if (v.mode !== "le-grand-maitre-du-territoire") return { mode: v.mode, w: v.world as P.Base, cup: null };
  const cup = v.world as P.ChampionView; return { mode: cup.sub.mode, w: cup.sub.world as P.Base, cup };
}
/** Nom d'une case : la lettre de sa place dans la rangée, puis le numéro de la rangée. */
export function nomCase(c: P.Carte, i: number): string {
  const xy = P.centres(c), y = xy[i]?.y; if (y === undefined) return "?"; const rows = [...new Set(xy.map((p) => p.y))].sort((a, b) => a - b), row = xy.flatMap((p, k) => (p.y === y ? [k] : []));
  return `${"ABCDEFGHIJKLMNOPQRSTUVWXYZ"[row.indexOf(i)] ?? "?"}${rows.indexOf(y) + 1}`;
}
/** Une pièce tient si toutes ses cases existent et sont libres. */
export const tient = (w: P.Base, at: number, size: number, turn: number) => !!P.piece(w.carte, at, size, turn)?.every((x) => w.own[x] === P.LIBRE);
/** Les pierres qu'on peut donner : les siennes, hors des pitons. */
export const donnables = (w: P.SacrificeView) => w.own.flatMap((o, i) => (o === w.mine && !w.peaks.some((p) => p.at === i) ? [i] : []));
/** Les pierres les plus éloignées du piton, autant qu'il en faut. */
export function donnees(w: P.SacrificeView, at: number): number[] {
  const xy = P.centres(w.carte), d = (i: number) => Math.hypot(xy[i]!.x - xy[at]!.x, xy[i]!.y - xy[at]!.y); return donnables(w).sort((a, b) => d(b) - d(a) || a - b).slice(0, w.peaks.find((p) => p.at === at)?.cost ?? 0).sort((a, b) => a - b);
}
export const reliable = (w: P.DuelView, i: number) => w.own[i] === P.LIBRE && w.value[i] !== null && w.value[i]! <= w.link;

/** Point de départ d'une manche. */
export function fresh(v: Pick<MatchView, "mode" | "world">): Draft {
  switch (regle(v)?.mode) { case "le-plateau-mysterieux": return { sonde: false }; case "la-conquete-chronometree": case "le-territoire-partage": return { size: 1, turn: 0 }; case "le-duel-des-strateges": return { act: "poser" }; default: return null; }
}
/** Une pièce posée là : dans le sens voulu, sinon dans le premier où elle tient. */
function place(w: P.Base, at: number, size: number, turn: number): Draft { const ok = [0, 1, 2, 3].map((k) => (turn + k) % 4).find((k) => tient(w, at, size, k)); return { at, size, turn: ok ?? turn }; }
/** Ce que la scène ou le panneau a touché, ajouté au choix en cours. */
export function merge(v: Pick<MatchView, "mode" | "world">, old: Draft, touch: unknown): Draft {
  const r = regle(v), c = touch as Record<string, unknown>; if (!r) return old; const { mode, w } = r, at = num(c.at);
  switch (mode) {
    case "le-sacrifice-strategique": {
      const s = w as P.SacrificeView, g = num(c.give), had = (old?.give as number[] | undefined) ?? [];
      if (g !== null) return { ...old, give: had.includes(g) ? had.filter((x) => x !== g) : [...had, g].sort((a, b) => a - b) };
      if (at === null) return { ...old, ...c }; return s.peaks.some((p) => p.at === at) ? { at, give: old?.at === at ? had : [] } : { at };
    }
    case "le-plateau-mysterieux": return { sonde: false, ...old, ...c };
    case "la-conquete-chronometree": case "le-territoire-partage": { const size = num(c.size) ?? num(old?.size) ?? 1, turn = num(c.turn) ?? num(old?.turn) ?? 0, spot = at ?? num(old?.at); if (spot === null) return { size, turn }; return c.exact ? { at: spot, size, turn } : place(w, spot, size, turn); }
    case "le-duel-des-strateges": {
      const d = w as P.DuelView, cell = num(c.cell), act = (c.act ?? old?.act ?? "poser") as P.Geste, first = num(old?.at);
      if (cell === null) return act === "relier" ? { act, ...(first !== null && reliable(d, first) ? { at: first } : {}) } : { act, ...(first !== null ? { at: first } : {}) };
      if (act !== "relier") return { act, at: cell }; if (!reliable(d, cell)) return old;
      if (first !== null && old?.to === undefined && first !== cell && P.voisines(w.carte)[first]!.includes(cell)) return { act, at: first, to: cell }; return first === cell && old?.to === undefined ? { act } : { act, at: cell };
    }
    case "la-guerre-des-frontieres": { const n = { ...old, ...c }; if (n.hand === null || n.hand === undefined) delete n.hand; return n; }
    default: return { ...old, ...c };
  }
}
/** Le choix peut-il partir ? Le serveur revérifie tout. */
export function complete(v: Pick<MatchView, "mode" | "world">, d: Draft): boolean {
  const r = regle(v), at = num(d?.at); if (!r || !d || at === null) return false; const { mode, w } = r;
  switch (mode) {
    case "le-sacrifice-strategique": { const s = w as P.SacrificeView, p = s.peaks.find((x) => x.at === at), n = (d.give as number[] | undefined)?.length ?? 0; return w.open.includes(at) && (!p || (n >= p.cost && n <= p.cost + s.over)); }
    case "le-plateau-mysterieux": return w.open.includes(at) && !(d.sonde && (w as P.MysterieuxView).known.includes(at));
    case "la-conquete-chronometree": return tient(w, at, num(d.size) ?? 1, num(d.turn) ?? 0);
    case "le-territoire-partage": { const cells = tient(w, at, num(d.size) ?? 1, num(d.turn) ?? 0) ? P.piece(w.carte, at, num(d.size) ?? 1, num(d.turn) ?? 0)! : null, near = P.autour(w.carte); return !!cells && (!w.open.length || cells.some((x) => near[x]!.some((j) => w.own[j] === w.mine))); }
    case "le-duel-des-strateges": return d.act === "relier" ? num(d.to) !== null : d.act !== "contrer" || (w as P.DuelView).ready;
    default: return w.open.includes(at);
  }
}
/** Ce qui part au serveur. */
export const outgoing = (d: Draft): Draft => d;
