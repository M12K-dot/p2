import type { BanqueView, BourseView, CapitalView, DetteView, MillionView, SolvableView, TravailView, VenteView } from "./vues";
import type { MatchView } from "@/server/univers/service";

/** Un choix en train de se faire. `undefined` dans une case : il reste à décider. */
export type Choix = Record<string, unknown> | null;
/** Le choix de départ d'une manche : ce que la règle impose, ou rien. */
export function neuf(v: MatchView): Choix {
  if (!v.world || v.me === null) return null;
  switch (v.mode) {
    case "la-vente-aux-encheres": { const w = v.world as VenteView; return w.phase === "enchere" ? { mise: 0 } : w.gagne ? { ouvre: true, porteur: false } : null; }
    case "la-dette": { const w = v.world as DetteView; return w.permis <= 0 && w.dette > 0 ? { rembourse: true } : null; }
    case "la-banque": { const w = v.world as BanqueView; return w.banquier && w.phase === "guichet" ? { taux: 1, plafond: 2 } : null; }
    case "le-dernier-solvable": return (v.world as SolvableView).dette ? { act: "rachat" } : null;
    default: return null;
  }
}
/** Tout est-il décidé, et payable ? Le serveur le revérifie de toute façon. */
export function complet(v: MatchView, c: Choix): boolean {
  if (!c || Object.values(c).some((x) => x === undefined)) return false;
  switch (v.mode) {
    case "le-capital-initial": return Number(c.place) <= Math.max(10, (v.world as CapitalView).bourse);
    case "la-course-au-million": { const w = v.world as MillionView; return "verrou" in c ? w.ou > w.sur : w.ou + Number(c.monte) < w.paliers.length; }
    case "le-travail-force": return (v.world as TravailView).dehors === (c.pour === "corde");
    case "le-grand-jeu-financier": { const w = v.world as BourseView, m = w.maisons[Number(c.c)]; return "fonde" in c ? true : c.ordre === "travail" ? !!m : !!m && Number(c.n) >= 1 && (c.ordre === "achat" ? Number(c.n) * m.cours <= w.caisse : Number(c.n) <= m.parts); }
    default: return true;
  }
}
/** La scène a été touchée : elle rend un choix entier, qu'on garde tel quel. */
export const touche = (_v: MatchView, _c: Choix, geste: unknown): Choix => geste as Choix;
