/** Un élève qui choisit vite et sans risque, mode par mode, d'après ce que l'écran lui montre. */
import type { MatchView } from "@/server/univers/service";
import type { cartes } from "@p2/pedagogy";

export function malin(v: MatchView): unknown {
  const w = v.world as never;
  switch (v.mode as cartes.CarteMode) {
    case "la-carte-manquante": return { taille: 2 };
    case "la-memoire-eclair": return { regard: v.variant === "fixe" || (w as cartes.EclairView).sable >= 7 ? 1 : 0 };
    case "le-signal": return { lampe: v.round % 2 };
    case "le-duel-de-reflexes": return { garde: v.round % 3 };
    case "le-jeu-de-correspondance": return { table: 1 };
    case "la-carte-interdite": return { n: 4 };
    case "la-serie-incomplete": { const s = w as cartes.SerieView; return { mur: Math.max(0, s.murs.findIndex((x) => x < s.but)) }; }
    case "le-memo-collectif": return { secteur: (v.me! + v.round) % (w as cartes.CollectifView).secteurs };
    case "la-reconnaissance-sonore": return { n: 3 };
    case "le-classement-eclair": return { pile: 1 };
    case "la-bataille-des-cartes": { const b = w as cartes.BatailleView, c = b.etendards[(1 - b.monCamp) as 0 | 1]; return { carte: 0, cible: c.findIndex((x) => x > 0) }; }
    case "la-carte-surprise": return { dos: v.round % 3 };
    case "le-tournoi-de-memoire": return { bref: true };
    case "le-champion-contre-tous": return (w as cartes.ChampionView).champion === v.me ? { theme: 0 } : { coup: "fort" };
    case "le-grand-karuta": { const k = w as cartes.KarutaView; return { natte: k.restent.indexOf(Math.max(...k.restent)) }; }
  }
}
