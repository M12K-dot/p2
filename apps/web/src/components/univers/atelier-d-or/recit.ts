import type { AtelierModel } from "@p2/game/src/atelier-d-or/types";
import { RATES } from "@p2/game/src/atelier-d-or/rates";
import type { A } from "@/i18n/atelier";
import type { MatchView } from "@/server/univers/service";
import { CLE, monde } from "./choix";

type Ev = MatchView["log"][number]["events"][number];
export const sceneSeats = (v: MatchView): AtelierModel["seats"] => v.seats.map(({ i, short, look, me, ready }) => ({ i, short, look, me, ready }));
const court = (x: string) => (x.length > 60 ? `${x.slice(0, 58).trimEnd()}…` : x);

/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour qui ne la voit pas. `v` est la partie après la manche. */
export function narrate(v: MatchView, events: Ev[], t: A): string[] {
  const e = t.ev, a = t.act, k = CLE[v.mode], line = (x: Ev): string | null => {
    const s = x.s === undefined ? "" : v.seats[x.s]?.short ?? "", o = x.o === undefined ? "" : v.seats[x.o]?.short ?? "", n = x.n ?? 0, p = x.t ?? 0;
    switch (x.k) {
      case "retenue": case "soudure-ratee": case "fixation-ratee": case "note-perdue": case "pose-ratee": case "au-vote": case "duel-nul": case "bon-oeil": case "montage-rate": case "geste-rate": case "mal-regle": case "commande-perdue": case "travail-rate": case "couvercle-colle": case "feu-eteint": case "idee-perdue": case "citation-refusee": case "on-te-cite": case "poincon-rate": case "enigme-ratee": case "carreau-casse": case "expose-rate": case "argument-creux": case "presentation-ratee": case "voix-perdue": case "piece-ratee": case "titre-garde": return e[x.k];
      case "forme": return e.forme(s, t.formes[["expose", "schema", "probleme"][p]!]![0]); case "soude": return e.soude(s, p + 1, n > 0); case "sonne": return e.sonne(n); case "poincon": return e.poincon(s, n);
      case "ne-tient-pas": return e["ne-tient-pas"](x.x ?? "felee"); case "fixe": return e.fixe(s, monde(v, "panier").panier[n]!.notion); case "panier-servi": return e["panier-servi"](n); case "panier-incomplet": return e["panier-incomplet"](n);
      case "oeil-d-or": return e["oeil-d-or"](s, n); case "note": return e.note(s, n); case "verdict-maitres": { const [j, y, z] = [...(x.x ?? "000")].map(Number) as [number, number, number]; return e["verdict-maitres"](j, y, z); }
      case "pose": return e.pose(n); case "poses": return e.poses(n); case "duel-gagne": return e["duel-gagne"](s, n);
      case "ote": case "casse": { const c = monde(v, "commande").etagere[p]!.carte; return e[x.k](court([c.left, c.right].filter(Boolean).join(", "))); } case "monte": return e.monte(s, n); case "livree": return e.livree(s);
      case "tache": return e.tache(s, t.postes[n]!); case "sable-vide": return e["sable-vide"](n); case "poste-fini": return e["poste-fini"](t.postes[p]!, n); case "fournee": return e.fournee(n); case "fournee-perdue": return e["fournee-perdue"](n);
      case "validee": return e.validee(s); case "renvoyee": return e.renvoyee(s); case "renvoyee-a-tort": return e["renvoyee-a-tort"](s); case "commande-prete": return e["commande-prete"](n); case "distribue": return e.distribue(s, n); case "livre": return e.livre(s);
      case "goute": return e.goute(s, p + 1); case "nomme": return e.nomme(s, n); case "pas-ca": return e["pas-ca"](monde(v, "mystere").noms[p]!, n); case "cloche-levee": return e["cloche-levee"](monde(v, "mystere").noms[p]!);
      case "recette-trouvee": return e["recette-trouvee"](s); case "mijote": return x.s === v.me ? null : e.mijote(s); case "gout": return e.gout(n, p);
      case "pas-mieux": return e["pas-mieux"](x.x ?? "faux"); case "innove": return e.innove(s, monde(v, "innovation").mur[p]!.notion); case "cite": return x.s === v.me ? null : e.cite(s); case "oeuvre-d-or": return e["oeuvre-d-or"](monde(v, "innovation").mur[p]!.notion);
      case "enigme-reussie": return e["enigme-reussie"](s, p + 1); case "droit-d-auteur": return e["droit-d-auteur"](n); case "rendue": return e.rendue(x.x ?? "piege"); case "a-l-etal": return e["a-l-etal"](s); case "marche-ouvert": return e["marche-ouvert"](n); case "bijou": return e.bijou(s, n);
      case "carreau": return e.carreau(s, n); case "vitrail-parfait": return e["vitrail-parfait"](s); case "consigne-change": return e["consigne-change"](t.consigne[x.x!]!(n));
      case "stand": { const c = monde(v, "specialites").champs[p]!; return e.stand(s, c.label || (v.subjects[c.subject] ?? c.subject)); } case "expose": return n ? e.expose(s, n) : null; case "curieux": return e.curieux(s); case "defi": return e.defi(s, o, n); case "defi-tenu": return e["defi-tenu"](s, o);
      case "presente": return e.presente(s); case "tour-gagne": return e["tour-gagne"](s, o); case "tour-nul": return e["tour-nul"](s, o); case "palier": return e.palier(s, t.mots[`palier-${Math.min(4, n)}`]!);
      case "acte": return e.acte(a.sides[p]!, n); case "qualif": return e.qualif(s, n); case "fin-d-acte": return x.n === undefined ? e["acte-cache"] : e["fin-d-acte"](n, p); case "en-scene": return e["en-scene"](s, o); case "titre": return e.titre(s);
      default: return null;
    }
  };
  // son propre raté d'abord, seul, comme dans la scène
  const first = (x: Ev) => (RATES.has(x.k) && x.s === v.me ? 2 : x.k === "retenue" ? 1 : 0), all = [...events].sort((x, y) => first(y) - first(x)).map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l);
  if (all.length <= 8) return all.map((r) => r.l);
  // à beaucoup, on garde ce qui change la partie, et ce que l'élève a fait lui-même
  const menu = new Set(["forme", "soude", "note", "monte", "livre", "tache", "goute", "mijote", "innove", "cite", "enigme-reussie", "a-l-etal", "carreau", "stand", "expose", "curieux", "presente", "qualif", ...(k === "grand" ? ["acte"] : [])]);
  return all.filter((r) => !menu.has(r.x.k) || r.x.s === v.me || r.x.o === v.me).slice(0, 10).map((r) => r.l);
}
/** Une ou deux précisions dans l'en-tête, selon le mode. */
export function hud(v: MatchView, t: A): string[] {
  const h = t.hud; if (!v.world) return [];
  switch (CLE[v.mode]) {
    case "defi": return [h.par(monde(v, "defi").par)]; case "duel": { const w = monde(v, "duel"); return [h.duel(w.duel, w.duels)]; } case "mystere": { const w = monde(v, "mystere"); return [h.product(w.produit, w.produits)]; }
    case "pression": return [t.postes[monde(v, "pression").poste]!.toLowerCase()]; case "championnat": { const w = monde(v, "championnat"); return [h.tour(w.tour, w.tours)]; } case "grand": { const w = monde(v, "grand"); return [(w.phase === "qualif" ? t.act.trial : t.act.acte(w.acte, w.actes)).toLowerCase()]; }
    default: return [];
  }
}
