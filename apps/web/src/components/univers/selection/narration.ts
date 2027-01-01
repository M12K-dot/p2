import type { CentView, CinqView, ClassementView, ContratView, DernierView, DeuxView, DoubleView, EgosView, EveilView, GenieView, LigueView, PacteView, PremiereView, PuitsView, RevancheView, RoiView, TroisView, VolView } from "@p2/pedagogy/client";
import type { SelText } from "@/i18n/univers-selection";
import type { MatchView } from "@/server/univers/service";

type Ev = MatchView["log"][number]["events"][number];
/** Le camp, la matière ou l'équipe dont parle un fait. */
function about(v: MatchView, x: Ev, t: SelText): string {
  if (x.x && v.subjects[x.x]) return v.subjects[x.x]!;
  if (x.x && t.talents[x.x]) return t.talents[x.x]![0];
  if (x.x && v.mode === "dernier-ego") return t.words[`h-${x.x}`] ?? "";
  if (x.x && v.mode === "ligue-des-academies") return x.x.split("/").map((k) => t.words[k] ?? k).join("/");
  if (x.t === undefined) return "";
  return v.teams ? t.lobby.team[x.t] ?? "" : t.squad(x.t);
}
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], t: SelText): string[] {
  const say = t.ev[v.mode] ?? {}, name = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? ""), mine = (x: Ev) => v.me !== null && (x.s === v.me || x.o === v.me);
  const all = events.flatMap((x) => { if (x.k === "retenue") return v.me === null ? [] : [{ x: { ...x, s: v.me }, l: t.held }]; const f = say[x.k] ?? (x.k === "loupe" ? t.loupe : undefined); return f ? [{ x, l: f({ a: name(x.s), me: x.s !== undefined && x.s === v.me, b: name(x.o), bme: x.o !== undefined && x.o === v.me, n: x.n ?? 0, t: x.t ?? 0, c: about(v, x, t) }) }] : []; });
  if (all.length <= 9) return all.map((r) => r.l);
  // à beaucoup, on garde ce qui touche le joueur, puis ce qui change la partie
  const big = new Set(["sorti", "salle", "gong", "niveau", "duel-gagne", "recrute", "finale", "brise", "passe", "attrape", "sacre", "eclat", "englouti", "sommet", "trahit", "journee", "match", "rompu", "victoire", "nul", "signe", "saison", "coup-d-envoi", "couloir-elite", "couloir-reste", "rafle-elite", "rafle-reste", "couronne", "personne", "manche", "perce", "brisee", "cicatrise", "retour"]);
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
    case "roi-contre-tous": { const w = v.world as RoiView; return me === null ? [h.shards(w.shards)] : w.role === "roi" ? [h.shards(w.shards), h.reign(w.players[me]!.reign)] : [h.line(w.queue.indexOf(me) + 1), h.shards(w.shards)]; }
    case "zone-des-repeches": { const w = v.world as PuitsView; return [...(me === null ? [] : [h.hold(w.players[me]!.at, w.height)]), h.doors(w.left)]; }
    case "test-d-eveil": { const m = (v.world as EveilView).mine; return m ? [h.step(m.at, (v.world as EveilView).goal), h.breaths(m.hearts)] : []; }
    case "vol-de-talent": { const w = v.world as VolView; return [h.match(w.match, w.matches), ...(me === null ? [] : [h.wins(w.players[me]!.wins, w.need)])]; }
    case "double-elimination": { const w = v.world as DoubleView; return !w.mine ? [] : [w.mine.losses ? h.downT : h.up, ...(w.rest ? [h.rest] : w.score ? [h.score(w.score[0], w.score[1])] : [])]; }
    case "alliance-temporaire": { const w = v.world as PacteView; return [h.match(w.cycle, w.cycles), ...(me === null ? [] : [h.fire(w.players[me]!.score)])]; }
    case "ligue-des-academies": { const w = v.world as LigueView; return w.phase === "choix" ? [] : [h.day(w.day, w.days), ...(w.club === null ? [] : [`${t.words[["harmattan", "monolithe", "maree", "foudre"][w.club]!]} ${h.place(w.table.indexOf(w.club) + 1)}`])]; }
    case "contrat-des-academies": { const w = v.world as ContratView; return me === null ? [] : [w.phase === "vente" ? h.coins(w.purse) : h.fire(w.clubs[me]!.points)]; }
    case "match-des-5-meilleurs": { const w = v.world as CinqView; return w.phase === "course" ? (me === null ? [] : [h.race(w.players[me]!.heat), h.rank(w.order.indexOf(me) + 1)]) : [w.top === false ? h.score(w.score[1], w.score[0]) : h.score(w.score[0], w.score[1])]; }
    case "dernier-ego": { const w = v.world as DernierView; return [t.words[`h-${w.heat}`]!.toLowerCase(), ...(me === null ? [] : [h.crowns(w.players[me]!.crowns)])]; }
    case "defi-du-genie": { const w = v.world as GenieView; return [h.heart(w.hp), ...(w.tries === null ? [] : [h.tries(w.tries)])]; }
    case "revanche": { const w = v.world as RevancheView, sum = (i: number) => w.players[i]!.first + w.players[i]!.back; return [w.leg === 1 ? h.leg1 : h.leg2, ...(me === null || w.rival === null ? [] : [h.score(sum(me), sum(w.rival))])]; }
    default: return [];
  }
}
