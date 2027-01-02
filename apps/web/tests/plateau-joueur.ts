/** Une personne devant le plateau : elle joue avec ce que sa vue lui montre, en touchant l'écran comme le fait la vraie page. */
import { plateau as P } from "@p2/pedagogy/client";
import { complete, donnees, fresh, merge, regle, type Draft } from "../src/components/univers/grand-plateau/choix";

type View = Parameters<typeof merge>[0];
const sum = (a: number[]) => a.reduce((n, x) => n + x, 0);
/** Les gestes d'une manche, dans l'ordre. */
export function touches(v: View): unknown[] {
  const r = regle(v)!, w = r.w, me = w.mine!, c = w.carte, near = P.voisines(c), xy = P.centres(c), d = (a: number, b: number) => Math.hypot(xy[a]!.x - xy[b]!.x, xy[a]!.y - xy[b]!.y);
  const n = (at: number, f: (o: number) => boolean) => near[at]!.filter((j) => f(w.own[j]!)).length, free = (at: number) => n(at, (o) => o === P.LIBRE), foe = (at: number) => n(at, (o) => o >= 0 && o !== me), ours = (at: number) => n(at, (o) => o === me);
  const best = (f: (at: number) => number, from = w.open) => [...from].sort((a, b) => f(b) - f(a) || a - b)[0]!, to = (goals: number[], at: number) => (goals.length ? -Math.min(...goals.map((g) => d(at, g))) : 0), clear = (at: number) => { const own = [...w.own]; own[at] = me; return sum(P.clairieres(c, own).map((x) => (x === me ? 1 : x >= 0 ? -1 : 0))); };
  const shape = (score: (cells: number[]) => number, sizes: number[], from: number[]) => { const all = from.flatMap((at) => sizes.flatMap((size) => [0, 1, 2, 3].flatMap((turn) => { const draft = { at, size, turn }; return complete(v, draft) ? [{ draft, s: score(P.piece(c, at, size, turn)!) }] : []; }))).sort((a, b) => b.s - a.s)[0]; return all ? [{ size: all.draft.size }, { turn: all.draft.turn }, { ...all.draft, exact: true }] : [{ at: w.own.indexOf(P.LIBRE) }]; };
  switch (r.mode) {
    case "la-conquete": return [{ at: best((at) => clear(at) + (w as P.ConqueteView).value[at]! + 0.1 * free(at)) }];
    case "le-defi-du-maitre": { const m = w as P.MaitreView; return [{ at: best((at) => clear(at) + (m.eyes.includes(at) ? 1.5 : 0) + 0.3 * foe(at)) }]; }
    case "l-encerclement": { const a = (w as P.EncerclementView).alert, k = a.filter((g) => w.open.includes(g.last)).sort((x, y) => Number(y.own !== me) - Number(x.own !== me) || y.cells.length - x.cells.length)[0]; return [{ at: k ? k.last : best((at) => foe(at) + 0.4 * free(at) + 0.2 * ours(at)) }]; }
    case "le-territoire-conteste": { const s = w as P.ContesteView; return [{ at: best((at) => (s.top.includes(at) ? 5 : to(s.top, at)) + (w.own[at] === P.LIBRE ? 1 : w.own[at] === me ? -s.grip[at]! : 2 - s.grip[at]!)) }]; }
    case "le-sacrifice-strategique": { const s = w as P.SacrificeView, peak = s.peaks.filter((p) => w.open.includes(p.at)).sort((a, b) => b.value - a.value)[0]; return peak ? [{ at: peak.at }, ...donnees(s, peak.at).map((give) => ({ give }))] : [{ at: best((at) => to(s.peaks.filter((p) => w.own[p.at] !== me).map((p) => p.at), at)) }]; }
    case "le-plateau-mysterieux": { const s = w as P.MysterieuxView; return [{ sonde: true }, { sonde: false }, { at: best((at) => (s.gem[at] ? 9 : s.known.includes(at) ? -2 : sum(near[at]!.map((j) => (s.count[j] ?? 0)))) + 0.1 * free(at)) }]; }
    case "la-conquete-chronometree": return shape((x) => x.length, [3], w.open);
    case "le-duel-des-strateges": {
      const s = w as P.DuelView, top = best((at) => s.value[at] ?? 2), pair = w.open.flatMap((a) => near[a]!.filter((b) => b > a && [a, b].every((x) => w.own[x] === P.LIBRE && s.value[x] !== null && s.value[x]! <= s.link)).map((b) => ({ a, b, s: s.value[a]! + s.value[b]! }))).sort((x, y) => y.s - x.s)[0];
      return pair && pair.s > (s.value[top] ?? 2) ? [{ act: "relier" }, { cell: pair.a }, { cell: pair.b }] : s.ready && w.round % 3 === 2 ? [{ act: "contrer" }, { cell: top }] : [{ cell: top }];
    }
    case "la-grande-carte": { const s = w as P.CarteView, goals = s.city.filter((x) => w.own[x] !== me); return [{ at: best((at) => (s.city.includes(at) ? 4 : 0.5 * to(goals, at)) + (w.own[at] === P.LIBRE ? 1 : 0.5)) }]; }
    case "les-zones-speciales": { const z = (w as P.ZonesView).zones.filter((x) => w.own[x.at] === P.LIBRE).map((x) => x.at); return [{ at: best((at) => (z.includes(at) ? 9 : to(z, at)) + 0.1 * free(at)) }]; }
    case "la-reconstruction": return [{ at: best((at) => ((w as P.ReconstructionView).keys.includes(at) ? 1 : 0)) }];
    case "le-territoire-partage": { const s = w as P.PartageView, home = s.home[me]!, bag = s.bag[me]!; return shape((x) => x.length + (s.joined[me] ? 0 : Math.max(...x.map((i) => -Math.abs(d(i, home[0]) - d(i, home[1]))))), [1, ...(bag[0] ? [2] : []), ...(bag[1] ? [3] : [])], w.own.map((_, i) => i)); }
    case "la-guerre-des-frontieres": { const s = w as P.FrontieresView, other = [0, 1, 2, 3].find((x) => x !== me && w.scores[x] !== undefined && !s.pacts.some((p) => p.a === x || p.b === x)); return [{ at: best((at) => (w.own[at] === P.LIBRE ? 2 : w.own[at] === me ? 0 : s.guard[at] ? 0.5 : 2.5) + 0.2 * free(at)) }, ...(other !== undefined ? [{ hand: other }] : [])]; }
    case "le-plateau-vivant": { const s = w as P.VivantView, mine = s.chain[me] ?? []; return [{ at: best((at) => near[at]!.filter((j) => mine.includes(j)).length * 2 + ours(at) + 0.2 * free(at)) }]; }
    default: throw new Error(r.mode);
  }
}
export const joue = (v: View): Draft => touches(v).reduce<Draft>((d, t) => merge(v, d, t), fresh(v));
