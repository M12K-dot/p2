import type { EnergieView, ExpeditionView, InventionsView, LaboratoireView, RenaissanceView, RessourcesView } from "@p2/pedagogy/client";
import type { etincelleFr } from "@/i18n/etincelle";
import type { MatchView } from "@/server/univers/service";
import { MINOR_SUITE, hudSuite, lineSuite } from "./narration-suite";

export type T = typeof etincelleFr;
export type Ev = MatchView["log"][number]["events"][number];
/** 1,4 en français, 1.4 en anglais. */
export const dec = (t: T, n: number) => { const x = String(Math.round(n * 10) / 10); return t.colon.startsWith(":") ? x : x.replace(".", ","); };
/** L'énergie se compte en dizaines : 35 se lit mieux que 3,5. */
export const watt = (n: number) => Math.round(n * 10);

/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], t: T): string[] {
  const e = t.ev, name = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? "");
  const line = (x: Ev): string | null => {
    const a = name(x.s), n = x.n ?? 0, k = x.t ?? 0, o = x.o ?? 0;
    if (x.k === "retenue") return e.retenue;
    switch (v.mode) {
      case "la-renaissance": switch (x.k) {
        case "recolte": return e.recolte(a, t.matieres[k]!, n); case "recolte-rate": return e["recolte-rate"](a); case "souffle": return e.souffle(a); case "souffle-rate": return e["souffle-rate"](a); case "marteau": return e.marteau(a); case "marteau-rate": return e["marteau-rate"](a);
        case "ouvrage": return e.ouvrage(t.works[k]!); case "nuit": return e.nuit(dec(t, n)); case "braise": return n > 0 ? e.braise(dec(t, n)) : null; case "eteint": return e.eteint;
      } return null;
      case "le-laboratoire": { const g = (c: number) => t.gestes[(v.world as LaboratoireView).cards[c]?.key ?? ""] ?? ""; switch (x.k) {
        case "geste": return e.geste(a, n); case "geste-rate": return e["geste-rate"](a); case "deborde": return e.deborde(a); case "relation": return e.relation(g(o), low(g(k))); case "recule": return e.recule(a); case "reussite": return e.reussite(a); case "lecture": return e.lecture(a); case "lecture-ratee": return e["lecture-ratee"](a);
      } return null; }
      case "la-course-aux-ressources": { const w = v.world as RessourcesView, kind = t.kinds[w.hexes[k]?.kind ?? 0]!, mine = w.villages.findIndex((y) => y.members.includes(x.s ?? -1)); switch (x.k) {
        case "creuse": return e.creuse(a, kind, n); case "creuse-rate": return e["creuse-rate"](a); case "troc": return e.troc(a, t.kinds[o]!, t.kinds[k]!); case "troc-rate": return e["troc-rate"](a); case "fanion": return mine < 0 ? null : e.fanion(t.villages[mine]!); case "part": return e.part(t.villages[o]!, n); case "epuise": return e.epuise(kind); case "camp": return e.camp(t.villages[o]!);
      } return null; }
      case "la-grande-expedition": switch (x.k) {
        case "depart": return e.depart; case "attend": return e.attend(a); case "cueille": return e.cueille(a, n); case "cueille-rate": return e["cueille-rate"](a); case "egare": return e.egare(a); case "outil": return e.outil(a, t.act.one[k]!); case "sans-outil": return e["sans-outil"](a); case "avance": return e.avance(a, t.lieux[k]!, n); case "region": return e.region(a); case "nomme": return e.nomme(a, t.lieux[k]!); case "rentre": return e.rentre(a);
      } return null;
      case "la-crise-energetique": switch (x.k) {
        case "courant": return e.courant(a, t.sources[k]!, watt(n)); case "panne": return e.panne(a, t.sources[k]!); case "economie": return e.economie(a, t.quartiers[k]!); case "economie-ratee": return e["economie-ratee"](a, t.quartiers[k]!); case "fumee": return e.fumee(n); case "etouffe": return e.etouffe; case "bilan": return e.bilanVille(watt(n), watt(Number(x.x ?? 0))); case "rallume": return e.rallume(t.quartiers[k]!); case "eteint": return e["eteint-quartier"](t.quartiers[k]!, n); case "tout-allume": return e["tout-allume"];
      } return null;
      case "la-guerre-des-inventions": { const team = t.lobby.team[o]!; switch (x.k) {
        case "monte": return e.monte(a, t.mechs[k]!); case "arme": return e.arme(a, t.mechs[k]!); case "blinde": return e.blinde(a); case "grippe": return e.grippe(a); case "niveau": return e.niveau(team, t.mechs[k]!, n); case "muet": return e.muet(team); case "lance": return e.lance(team, t.mechs[k]!); case "domine": return e.domine(team, t.mechs[k]!); case "choc": return e.choc(team, n); case "duel": return e.duel;
      } return null; }
      default: return lineSuite(v, x, a, t);
    }
  };
  // l'équipe n'avance pas : d'abord sa propre réponse, puis pourquoi, puis le reste
  const held = events.find((x) => x.k === "retenue"), told = held ? [...events.filter((x) => x.s === v.me), held, ...events.filter((x) => x !== held && x.s !== v.me)] : events;
  // dans une grande classe, dix fois « X rapporte du bois » n'apprend rien : on garde ce qui change la partie, puis le joueur
  const all = told.map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l);
  if (all.length <= 9) return all.map((r) => r.l);
  return all.filter((r) => !MINOR.has(r.x.k) || r.x.s === v.me).slice(0, 12).map((r) => r.l);
}
const low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const MINOR = new Set(["recolte", "recolte-rate", "souffle", "souffle-rate", "marteau", "marteau-rate", "geste", "geste-rate", "deborde", "recule", "lecture", "lecture-ratee", "creuse", "creuse-rate", "troc", "troc-rate", "fanion", "attend", "cueille", "cueille-rate", "egare", "outil", "sans-outil", "avance", "courant", "panne", "economie", "economie-ratee", "monte", "arme", "blinde", ...MINOR_SUITE]);

/** L'état de la partie en deux ou trois mesures, sous le nom du mode. */
export function hud(v: MatchView, t: T): string[] {
  const h = t.hud, me = v.me;
  if (!v.world) return [];
  switch (v.mode) {
    case "la-renaissance": { const w = v.world as RenaissanceView; return [`${h.flame} ${dec(t, w.flame)}/${w.flameMax}`, ...(w.night ? [h.night] : w.nextNight ? [h.nextNight(w.nextNight)] : [])]; }
    case "le-laboratoire": { const w = v.world as LaboratoireView; return [t.exps[w.exp]!, ...(w.mine ? [h.steps(w.mine.placed.length), `${h.flasks} ${w.mine.flasks}/${w.flaskMax}`] : [])]; }
    case "la-course-aux-ressources": { const w = v.world as RessourcesView; return w.villages.map((x, i) => ({ x, i })).sort((a, b) => Number(b.i === w.mine) - Number(a.i === w.mine) || b.x.score - a.x.score).slice(0, 2).map(({ x, i }) => `${t.villages[i]} ${x.score}`); }
    case "la-grande-expedition": { const w = v.world as ExpeditionView; return w.packing ? [h.packing] : me === null || !w.mine ? [] : [`${h.food} ${w.mine.bag[0]}`, h.stage(w.walkers[me]!.at + 1, w.steps + 1)]; }
    case "la-crise-energetique": { const w = v.world as EnergieView; return [`${h.moral} ${w.moral}/${w.moralMax}`, h.need(watt(w.need)), h.stored(watt(w.stored))]; }
    case "la-guerre-des-inventions": { const w = v.world as InventionsView, mine = me === null ? 0 : v.seats[me]!.team; return [w.duel ? h.duel : h.shop, ...[mine, 1 - mine].map((k) => `${t.lobby.team[k]!.split(" ").at(t.colon.startsWith(":") ? 0 : -1)} ${w.machines[k]!.hull}`)]; }
    default: return hudSuite(v, t);
  }
}
