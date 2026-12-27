import type { CentView, ClassementView, DeuxView, EgosView, PremiereView, TroisView } from "@p2/pedagogy/client";
import type { SelText } from "@/i18n/univers-selection";
import type { MatchView } from "@/server/univers/service";

type Ev = MatchView["log"][number]["events"][number];
/** Le camp, la matière ou l'équipe dont parle un fait. */
function about(v: MatchView, x: Ev, t: SelText): string {
  if (x.x && v.subjects[x.x]) return v.subjects[x.x]!;
  if (x.t === undefined) return "";
  return v.teams ? t.lobby.team[x.t] ?? "" : t.squad(x.t);
}
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], t: SelText): string[] {
  const say = t.ev[v.mode] ?? {}, name = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? ""), mine = (x: Ev) => v.me !== null && (x.s === v.me || x.o === v.me);
  const all = events.flatMap((x) => { const f = say[x.k]; return f ? [{ x, l: f({ a: name(x.s), me: x.s !== undefined && x.s === v.me, b: name(x.o), bme: x.o !== undefined && x.o === v.me, n: x.n ?? 0, t: x.t ?? 0, c: about(v, x, t) }) }] : []; });
  if (all.length <= 9) return all.map((r) => r.l);
  // à beaucoup, on garde ce qui touche le joueur, puis ce qui change la partie
  const big = new Set(["sorti", "salle", "gong", "niveau", "duel-gagne", "recrute", "finale", "brise", "passe", "attrape"]);
  return all.filter((r) => mine(r.x) || big.has(r.x.k)).slice(0, 12).map((r) => r.l);
}

/** Une ligne d'état par mode, sous le nom de la partie. */
export function hud(v: MatchView, t: SelText): string[] {
  const h = t.hud, me = v.me;
  if (!v.world) return [];
  switch (v.mode) {
    case "premiere-selection": { const w = v.world as PremiereView; return [w.left === null ? h.gongMute : h.gong(w.left), ...(me === null ? [] : [h.ego(w.players[me]!.ego)])]; }
    case "selection-des-100": { const w = v.world as CentView, p = me === null ? null : w.players[me]!; return p ? [h.down(p.down), ...(p.level > 1 ? [h.level(p.level)] : [])] : []; }
    case "match-3-contre-3": { const w = v.world as TroisView; return [h.goals(w.goals[0], w.goals[1])]; }
    case "duel-2-contre-2": { const w = v.world as DeuxView, k = me === null ? 0 : w.squads.findIndex((q) => q.includes(me)); return k < 0 ? [h.bench] : [h.score(w.score[k] ?? 0, w.score[k ^ 1] ?? 0)]; }
    case "duel-des-egos": { const w = v.world as EgosView, k = me ?? 0, p = w.players[k]!; return [h.score(p.ego, w.players[p.rival]!.ego)]; }
    case "classement-des-egos": { const w = v.world as ClassementView; return [...(w.mine === null ? [] : [h.rank(w.mine + 1)]), h.cut(w.cut)]; }
    default: return [];
  }
}
