import type { MatchView } from "@/server/univers/service";
import type { AveugleView, CoachView, PasseView, ReceptionView, RemplacementView, RolesView } from "./vues";

/** Un choix en train de se faire. `undefined` dans une case : il reste à décider. */
export type Choix = Record<string, unknown> | null;
/** Le choix de départ d'un échange : ce qui va de soi, le reste à décider. */
export function neuf(v: MatchView): Choix {
  if (!v.world || v.me === null) return null;
  switch (v.mode) {
    case "la-passe-decisive": { const w = v.world as PasseView; return w.phase === "coeur" ? null : { sujet: undefined, hauteur: w.mini }; }
    case "le-remplacement": return { joue: (v.world as RemplacementView).court };
    case "le-service-decisif": return { zone: undefined, risque: 0, garde: undefined };
    case "le-blocage": return { carte: undefined, bloc: undefined };
    case "le-passe-aveugle": return (v.world as AveugleView).phase === "signes" ? { signes: [] } : null;
    case "le-coach": return (v.world as CoachView).role === "coach" ? { couloir: undefined, confiance: undefined } : null;
    // aucun ballon ne tombe de mon côté : il ne reste qu'à attaquer
    case "la-reception": return (v.world as ReceptionView).balles.some((b) => b.cote === v.seats[v.me!]!.team) ? null : { attaque: true };
    case "le-championnat-national": return { zone: undefined, elan: false };
    default: return null;
  }
}
/** Tout est-il décidé ? Le serveur le revérifie de toute façon. */
export function complet(v: MatchView, c: Choix): boolean {
  if (!c || Object.values(c).some((x) => x === undefined)) return false;
  if (v.mode === "le-passe-aveugle" && "signes" in c) return Array.isArray(c.signes) && c.signes.length > 0;
  if (v.mode === "les-six-roles") return (v.world as RolesView).phase === "postes" ? "poste" in c : "ose" in c;
  return true;
}
