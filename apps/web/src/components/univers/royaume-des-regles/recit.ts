import type { royaume } from "@p2/pedagogy/client";
import type { RegleModel } from "@p2/game/src/royaume-des-regles/types";
import type { RoyaumeTexte } from "@/i18n/royaume";
import type { universFr } from "@/i18n/univers";
import type { MatchView } from "@/server/univers/service";
import { narrate as narrateFurtif } from "../furtif/narration";
import { TOURNOI, epreuveDe } from "./choix";

export type F = (typeof universFr)["f"];
type Ev = MatchView["log"][number]["events"][number];
export const sceneSeats = (v: MatchView): RegleModel["seats"] => v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready }));
export const nomDuJeu = (r: RoyaumeTexte, code: string) => r.jeux[code.split("/")[1]!] ?? "";
export const carteDite = (r: RoyaumeTexte, x: { c: number; f: number; n: number }) => r.carte(r.couleurs[x.c]!, r.figures[x.f]!, x.n);
export const loiDite = (r: RoyaumeTexte, l: royaume.Loi, ou: boolean) => r.loi([l.c === null ? "" : r.si.c(r.couleurs[l.c]!), l.f === null ? "" : r.si.f(r.figures[l.f]!), l.n === null ? "" : r.si.n(r.nombres[l.n]!)].filter(Boolean), ou);
export const butDit = (r: RoyaumeTexte, b: royaume.But) => `${r.buts[b.forme]}${b.meme ? r.meme : ""}`;
/** Les buts dans l'ordre du moteur : chaque forme, puis la même avec quatre pièces pareilles. */
const butNo = (r: RoyaumeTexte, n: number) => butDit(r, { forme: Object.keys(r.buts)[n >> 1]!, meme: n % 2 === 1 });
export const pas = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/** Une phrase par événement. `v` : la vue du jeu où il s'est passé. */
function phrase(v: MatchView, x: Ev, events: Ev[], r: RoyaumeTexte): string | null {
  const e = r.ev, who = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? ""), a = who(x.s), o = who(x.o), n = x.n ?? 0, t = x.t ?? 0;
  switch (x.k) {
    case "rate": return x.s === v.me ? e.rateMoi : e.rate(a); case "retenue": return e.retenue;
    case "pose": return e.pose(a, r.laPiece[["cloche", "plume", "cle"].indexOf(x.x ?? "")]!, n); case "but-trouve": return e["but-trouve"](a); case "but-dit": return e["but-dit"](butNo(r, n));
    case "porte": return (n ? e.porteOui : e.porteNon)(a, carteDite(r, { c: Math.floor(t / 100), f: Math.floor(t / 10) % 10, n: t % 10 })); case "presente": return e.presente(a); case "loi-dite": return e["loi-dite"](a); case "loi-fausse": return e["loi-fausse"](a); case "loi-revelee": return e["loi-revelee"];
    case "clause": case "rature": return e[x.k](a, r.clauses[x.x ?? ""]![0]); case "signe": return e.signe; case "marque": return e.marque(a, n);
    case "annonce": return e.annonce(a, n, t); case "reussi": return e.reussi(a, n); case "tenu": return e.tenu(a, n); case "depasse": return e.depasse(a, n); case "manque": return e.manque(a);
    case "publie": return x.n === undefined ? e["publie-cache"](a) : e.publie(a, r.act.levels[n - 1]!, pas(r.pieges[x.x ?? ""]![0])); case "rien-publie": return e["rien-publie"]; case "defi-royal": return e["defi-royal"](a, n); case "defi-reussi": return x.o === undefined ? e["defi-cache"](a, n) : e["defi-reussi"](a, o, n, x.x ?? ""); case "auteur": case "defi-prefere": case "defi-aime": return e[x.k](a, n);
    case "descend": case "glisse": return e[x.k](a, n); case "au-sol": return e["au-sol"](a);
    case "avance": return e.avance(a, n, x.x ? pas(r.charges[x.x]![0]) : undefined); case "panache": return e.panache(a, n); case "arrive": return e.arrive(a);
    case "aide": return e.aide(a, o); case "pour-soi": return e["pour-soi"](a); case "lanterne": return e.lanterne(r.maisons[t]!, n); case "allie-trouve": return e["allie-trouve"](a, n); case "allie-rate": return e["allie-rate"](a); case "masques": return e.masques;
    case "vendu": return e.vendu(a, r.etals[x.x ?? ""]![0], n, x.o ?? 1); case "offert": return e.offert(r.etals[x.x ?? ""]![0]); case "redevance": return e.redevance(a, o, n); case "gagne": return e.gagne(a, n);
    case "voix": return e.voix(a, pas(r.act.door[t]!), n); case "portes-closes": return e["portes-closes"]; case "bonne-porte": return e["bonne-porte"](n); case "mauvaise-porte": return e["mauvaise-porte"];
    case "donnee": return x.s === v.me ? e.donnee(a, pas(r.dossiers[(v.world as royaume.IncompleteView).dossier]!.d[t]![0])) : e.donneeAutre(a); case "avis-juste": return e["avis-juste"](a, n); case "avis-faux": return e["avis-faux"](a);
    case "loi-inchangee": return e["loi-inchangee"](a); case "loi-changee": return e["loi-changee"](a, r.articles[["valeur", "matiere", "secours", "indices", "accord"][t]!]![0], r.articles[["valeur", "matiere", "secours", "indices", "accord"][t]!]![1][n]!); case "arbitre-annonce": return e["arbitre-annonce"](a, n); case "arbitre-juste": case "arbitre-presque": return e[x.k](a, n, t); case "arbitre-rate": return e["arbitre-rate"](a, t);
    case "suite-juste": case "suite-fausse": { const m = events.find((y) => y.k === "monde-quitte")?.t ?? (v.world as royaume.RealiteView).monde; return e[x.k](a, r.mondes[m]!.s[t]!); } case "monde-entier": return e["monde-entier"](r.camps[t]!, n); case "monde-quitte": return e["monde-quitte"](r.mondes[t]!.t);
    case "seme": return e.seme(a, n); case "prend": return e.prend(a, n); case "plateau-fini": return e["plateau-fini"];
    case "epreuve-finie": return e["epreuve-finie"](nomDuJeu(r, x.x ?? "")); case "couronnes": return e.couronnes(a, n); case "epreuve-ouvre": return e["epreuve-ouvre"](nomDuJeu(r, x.x ?? ""));
    default: return null;
  }
}
/** Ce qu'on tait d'abord dans une grande table : les coups des autres qui ne changent rien au sien. */
const MENUS = new Set(["rate", "presente", "pose", "annonce", "reussi", "publie", "defi-royal", "defi-reussi", "auteur", "defi-aime", "glisse", "avance", "panache", "aide", "pour-soi", "redevance", "gagne", "voix", "donnee", "suite-fausse", "marque", "tenu", "depasse", "manque", "allie-rate", "couronnes", "avis-faux"]);
const TOURNOI_EV = new Set(["epreuve-finie", "couronnes", "epreuve-ouvre"]);
function manche(v: MatchView, events: Ev[], r: RoyaumeTexte, f: F): string[] {
  if (v.universe === "classe-furtive") return narrateFurtif(v, events, f);
  // son propre raté d'abord, puis ceux des autres, comme dans la scène
  const first = (x: Ev) => (x.k === "rate" ? (x.s === v.me ? 2 : 1) : 0), all = [...events].sort((x, z) => first(z) - first(x)).map((x) => ({ x, l: phrase(v, x, events, r) })).filter((q): q is { x: Ev; l: string } => !!q.l);
  return (all.length <= 9 ? all : all.filter((q) => !MENUS.has(q.x.k) || q.x.s === v.me || q.x.o === v.me).slice(0, 12)).map((q) => q.l);
}
/**
 * Raconte des manches en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas.
 * `avant` : la vue d'avant ces manches. Au Grand tournoi, la fin d'une épreuve se lit avec les mots de cette épreuve.
 */
export function narrate(v: MatchView, rounds: Ev[][], r: RoyaumeTexte, f: F, avant: MatchView = v): string[] {
  if (v.mode !== TOURNOI) return rounds.flatMap((ev) => manche(v, ev, r, f));
  const out: string[] = []; let ici = avant.world ? epreuveDe(avant) : epreuveDe(v), sur = true;
  for (const ev of rounds) {
    const fin = ev.find((x) => x.k === "epreuve-finie"); if (fin && fin.x !== `${ici.universe}/${ici.mode}`) sur = false;
    if (sur) out.push(...manche(ici, ev.filter((x) => !TOURNOI_EV.has(x.k)), r, f));
    out.push(...ev.filter((x) => TOURNOI_EV.has(x.k)).map((x) => phrase(v, x, ev, r)).filter((x): x is string => !!x)); if (fin) { ici = epreuveDe(v); sur = true; }
  }
  return out;
}
/** Où en est la partie, en quelques mots, dans l'en-tête. */
export function hud(vue: MatchView, r: RoyaumeTexte): string[] {
  const v = epreuveDe(vue), a = r.act, me = v.me, pts = (n: number) => a.gain(n), tour = vue.mode === TOURNOI ? [`${a.game((vue.world as royaume.TournoiView).k + 1)}${r.colon}${nomDuJeu(r, (vue.world as royaume.TournoiView).jeu)}`] : [];
  const ici = (): string[] => {
    switch (v.mode) {
      case "le-jeu-inconnu": { const w = v.world as royaume.InconnuView; return me === null ? [] : [w.lanternes === null ? a.foggy : a.lit(w.lanternes)]; }
      case "la-regle-cachee": { const w = v.world as royaume.CacheeView; return w.mine === null ? [] : [r.camps[w.mine]!]; }
      case "le-contrat": { const w = v.world as royaume.ContratView; return [a.act(w.acte, w.actes), ...(w.phase === "duel" ? [a.duel(w.duel, w.duels)] : [])]; }
      case "le-pari-intellectuel": { const w = v.world as royaume.PariView; return [a.deal(w.donne, w.donnes), ...(me === null ? [] : [pts(w.joueurs[me]!.pts)])]; }
      case "le-createur-de-jeu": return me === null ? [] : [pts((v.world as royaume.CreateurView).pts[me]!)];
      case "le-jeu-inverse": return me === null ? [] : [a.height((v.world as royaume.InverseView).h[me]!)];
      case "la-partie-a-handicap": { const w = v.world as royaume.HandicapView; return me === null ? [] : [a.at(w.coureurs[me]!.at, w.piste), a.panache(w.coureurs[me]!.panache)]; }
      case "le-jeu-des-alliances": { const w = v.world as royaume.AlliancesView; return w.mine === null ? [] : [r.maisons[w.mine]!]; }
      case "le-marche-des-regles": return me === null ? [] : [a.price((v.world as royaume.MarcheView).ecus[me]!)];
      case "la-double-verite": { const w = v.world as royaume.VeriteView; return [a.room(w.ouvertes, w.but)]; }
      case "le-jeu-a-information-incomplete": { const w = v.world as royaume.IncompleteView; return me === null ? [] : [a.advice(w.avis, w.avisMax)]; }
      case "le-defi-du-maitre-du-jeu": return me === null ? [] : [pts((v.world as royaume.MaitreView).pts[me]!)];
      case "la-realite-inversee": { const w = v.world as royaume.RealiteView; return [a.world(w.numero, w.mondes), `${w.total[0]} - ${w.total[1]}`]; }
      case "le-jeu-sans-hasard": { const w = v.world as royaume.HasardView; return [a.taken(w.pris[w.mine], w.pris[1 - w.mine]!)]; }
      default: return [];
    }
  };
  return [...tour, ...ici()];
}
