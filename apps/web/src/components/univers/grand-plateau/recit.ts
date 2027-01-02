import { plateau as P } from "@p2/pedagogy/client";
import type { PlateauModel, PlateauWords } from "@p2/game/src/grand-plateau/types";
import type { plateauFr } from "@/i18n/plateau";
import type { MatchView } from "@/server/univers/service";
import { nomCase, regle } from "./choix";

export type T = typeof plateauFr;
type Ev = MatchView["log"][number]["events"][number];
export const wordsFor = (p: T): PlateauWords => ({ ...p.words, you: p.play.you, stones: p.stones, lang: p.colon === ": " ? "en" : "fr" });
export const sceneSeats = (v: MatchView): PlateauModel["seats"] => v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready }));
/** Modes où l'on joue en camp, à deux ou tous ensemble. */
export const EQUIPE = new Set(["l-encerclement", "le-territoire-conteste", "la-grande-carte", "le-territoire-partage", "la-reconstruction"]);
/** Couleur d'un siège, celle que montre la scène. Au duel, chacun est noir ou blanc selon son côté de la table. */
export function couleur(v: Pick<MatchView, "mode" | "world">, seat: number): number | undefined {
  const r = regle(v); if (!r || r.mode === "la-reconstruction") return undefined; if (r.mode === "le-duel-des-strateges") { const t = (r.w as P.DuelView).tables.find((x) => x.a === seat || x.b === seat); return t ? Number(t.b === seat) : undefined; } return r.w.cols[seat];
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Ce qui change peu la partie : on l'abrège quand il y a beaucoup de monde. */
const MINOR = new Set(["rate", "pose", "renfort", "chantier", "bloc", "cale", "pousse", "devance", "sable", "sonde-autre", "litige", "meneur", "garde", "main", "etape", "province", "borne-tient", "contre-vide", "mise-battue", "mise-perdue"]);
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour qui ne la voit pas. */
export function narrate(v: MatchView, events: Ev[], p: T): string[] {
  const e = p.ev, r = regle(v); if (!r) return []; const n = (x: Ev) => x.n ?? 0, me = v.me;
  // au changement d'étape, la vue montre déjà le plateau suivant : les cases d'une étape finie se disent sans leur nom
  const carte = r.w.carte, here = v.log.findIndex((l) => l.events === events), moved = [events, ...(here < 0 ? [] : v.log.slice(here).map((l) => l.events))].some((l) => l.some((x) => x.k === "etape-suivante")), k = (x: number | undefined) => (x === undefined || moved ? "·" : nomCase(carte, x)), who = (i?: number): string | null => (i === undefined || i === me ? null : v.seats[i]?.short ?? "?");
  const mine = r.w.mine, camp = (c: number) => (c === mine ? p.myCamp : p.camps[c % 4]!), Camp = (c?: number) => cap(camp(c ?? 0)), actor = (x: Ev) => x.s !== undefined;
  const line = (x: Ev): string | null => {
    const a = who(x.s), K = k(x.t);
    switch (x.k) {
      case "retenue": case "sommet-nul": case "sommet-bouge": case "eveil": case "grippe": case "maitre-hesite": case "entraine": return e[x.k];
      case "meneur": return e.meneur(Camp(x.o)); case "rate": return e.rate(a); case "litige": return e.litige(K);
      case "pose": case "devance": case "lien": case "renfort": case "garde": case "borne": case "cale": case "pousse": return actor(x) ? e[x.k](a, K) : null;
      case "clairiere": case "capture": case "sommet": case "sommet-pris": case "coupee": case "chaine": case "chaine-rompue": case "rejoints": return e[x.k](Camp(x.o), n(x));
      case "bascule": return e.bascule(K, camp(x.o ?? 0)); case "sacrifice": return e.sacrifice(a, n(x), K); case "hauteur-reprise": return e["hauteur-reprise"](Camp(x.o), K); case "mise-egale": return e["mise-egale"](K);
      case "mise-perdue": case "mise-battue": case "sonde-autre": case "sablier-vide": case "contre-vide": case "pont": case "phare": case "forge": case "bloc": case "cle": case "sac-vide": case "devine": return e[x.k](a);
      case "gemme": return e.gemme(a, K, n(x)); case "sonde": return e.sonde(K, n(x) > 0); case "sable": return x.s === me ? e.sable(a, n(x)) : null; case "chantier": case "contre": return e[x.k](a, n(x));
      case "province": case "ville": return e[x.k](Camp(x.o), K); case "source": case "miroir": case "maitre-pose": case "borne-tient": return e[x.k](K); case "eboulis": case "maree": case "maitre-capture": case "grade-monte": case "grade-baisse": case "tourne": return e[x.k](n(x));
      case "main-dans-la-main": return x.o === me ? e["main-dans-la-main"](null, who(x.s), n(x)) : e["main-dans-la-main"](a, who(x.o), n(x)); case "main": return e.main(a, camp(x.o ?? 0));
      case "traite": return e.traite(camp(x.o ?? 0), camp(x.t ?? 0), n(x)); case "caravane": return e.caravane(camp(x.o ?? 0), x.t === undefined ? null : camp(x.t), n(x)); case "traite-fini": return e["traite-fini"](camp(x.o ?? 0), camp(x.t ?? 0));
      case "glisse": return e.glisse(x.x ?? "ligne", n(x)); case "etape": return e.etape(Camp(x.o), x.t ?? 0, n(x)); case "etape-suivante": return e["etape-suivante"](p.names[x.x ?? ""] ?? "", n(x));
      default: return null;
    }
  };
  // son propre raté d'abord, comme dans la scène
  const first = (x: Ev) => Number(x.k === "retenue" || (x.k === "rate" && x.s === me)), named = new Set(["pose", "renfort", "litige", "devance", "province", "garde", "borne", "borne-tient"]);
  const all = [...events].sort((x, y) => first(y) - first(x)).filter((x) => !(moved && named.has(x.k))).map((x) => ({ x, l: line(x) })).filter((q): q is { x: Ev; l: string } => !!q.l);
  return (all.length <= 9 ? all : all.filter((q) => !MINOR.has(q.x.k) || q.x.s === me || q.x.o === mine).slice(0, 12)).map((q) => q.l);
}
/** Une ligne d'état dans l'en-tête. */
export function hud(v: MatchView, p: T): string[] {
  const r = regle(v); if (!r) return []; if (r.cup) return [p.act.leg(r.cup.leg + 1, r.cup.legs.length)];
  if (r.mode === "la-reconstruction") return [`${r.w.scores[0]} / ${(r.w as P.ReconstructionView).goal}`]; if (r.w.mine === null) return []; return [p.act.pts(r.w.scores[r.w.mine] ?? 0)];
}
