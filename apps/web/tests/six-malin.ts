import { six } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/** Ce que ferait une personne attentive devant l'écran : elle ne lit que la vue du joueur. */
export function malin(v: MatchView): unknown {
  const n = v.turn, camp = (v.seats[v.me!]!.team === 1 ? 1 : 0) as 0 | 1, max = <T,>(l: readonly T[], f: (x: T, i: number) => number) => l.map((x, i) => [f(x, i), i] as const).sort((a, b) => b[0] - a[0])[0]![1];
  switch (v.mode as six.SixMode) {
    case "les-six-roles": return (v.world as six.RolesView).phase === "postes" ? { poste: 5 } : { ose: false };
    case "la-passe-decisive": { const w = v.world as six.PasseView; return w.phase === "coeur" ? { coeur: 1 } : { sujet: Math.max(0, w.menu.findIndex((x) => x.coeur)), hauteur: w.rythme ? 2 : 1 }; }
    case "la-combinaison": { const w = v.world as six.CombinaisonView; return { geste: [[1, 2, 4], [0, 2, 4], [1, 3, 4], [0, 1, 4], [2, 3, 4]][Math.floor(w.jouees[camp].length / 2) % 5]![w.chaine.length]! }; }
    case "le-match-multidisciplinaire": { const w = v.world as six.MatieresView, l = w.orphelines[(1 - camp) as 0 | 1]; return w.phase === "matiere" ? { matiere: 0 } : n % 4 === 3 ? { garde: true } : { vise: l[0] ?? n % w.zones.length }; }
    case "le-remplacement": { const w = v.world as six.RemplacementView, m = max(w.banc, (j, i) => j.souffle + (i === w.court ? 0.5 : 0)); return { joue: w.reste > 0 && (w.fort || w.banc[w.court]!.souffle <= 1) ? m : w.court }; }
    case "le-service-decisif": { const w = v.world as six.ServiceView, t = w.face[0]?.traces[0]?.zone; return { zone: (n * 5) % 6, risque: n % 3 === 0 ? 2 : 1, garde: t ?? n % 6 }; }
    case "le-blocage": { const w = v.world as six.BlocageView, l = (x: six.BlocageView["main"]) => Math.max(0, x.findIndex((k) => !k.repos)); return { carte: l(w.main), bloc: l(w.sienne) }; }
    case "la-reception": { const b = (v.world as six.ReceptionView).balles.filter((x) => x.cote === camp).sort((x, y) => x.haut - y.haut)[0]; return b && b.haut <= 1 ? { sauve: b.id } : { attaque: true }; }
    case "la-synchronisation": return { vague: 1 };
    case "le-passe-aveugle": {
      const w = v.world as six.AveugleView; if (w.phase === "signes") return { signes: w.permis.slice(0, 1) };
      const l = w.recus ? six.restent(w.devant!.reponses, w.recus) : []; return { frappe: Math.max(0, l.indexOf(true)) };
    }
    case "le-coach": {
      const w = v.world as six.CoachView; if (w.role !== "coach") { const c = v.picks.find((p) => p.seat === w.coachs[camp])?.choice as { couloir?: number } | undefined; return { couloir: c?.couloir ?? n % 3 }; }
      // les deux notes croisées ne laissent qu'un couloir
      const non = new Set(w.notes.map((x) => (x.k === "pas" ? x.a : x.b))), c = [0, 1, 2].find((k) => !non.has(k))!, mes = v.seats.filter((s) => s.team === camp && !s.me); return { couloir: c, confiance: (mes[max(mes, (s) => w.joueurs[s.i]!.bien)] ?? v.seats[v.me!]!).i };
    }
    case "la-rotation": return { geste: (v.world as six.RondeView).filet ? (n % 3 === 2 ? "bloc" : "frappe") : n % 2 ? "relance" : "appui" };
    case "la-remontee": { const w = v.world as six.RemonteeView; return w.cible - w.eux <= 1 && !w.mort ? { geste: "temps-mort" } : { geste: w.faut > 2 && n % 3 === 0 ? "defense" : "attaque" }; }
    case "le-match-de-rivalite": { const w = v.world as six.RivaliteView; return { jeu: max(w.vaut[camp], (x, i) => x * 10 - i) }; }
    case "le-championnat-national": { const w = v.world as six.ChampionnatView; return { zone: max(w.zones, (z) => z.vaut), elan: w.elans > 0 && w.coup >= w.coups - 1 }; }
  }
}
