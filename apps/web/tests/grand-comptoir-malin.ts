import { comptoir } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/** Ce que ferait une personne attentive devant l'écran : elle ne lit que la vue du joueur. */
export function malin(v: MatchView): unknown {
  const n = v.turn;
  switch (v.mode as comptoir.ComptoirMode) {
    case "le-capital-initial": { const w = v.world as comptoir.CapitalView, e = w.etals.map((x, i) => [x.taux, i] as const).sort((a, b) => b[0] - a[0])[0]![1]; return { etal: n % 3 === 1 ? (e + 1) % 4 : e, place: [50, 25, 10].find((p) => p <= w.bourse) ?? 10 }; }
    case "la-vente-aux-encheres": { const w = v.world as comptoir.VenteView; return w.phase === "enchere" ? { mise: Math.min(w.bourse, Math.round((w.valeurs[w.lot.de - 1]! + w.valeurs[w.lot.a - 1]!) / 2 * 0.7)) } : w.gagne ? { ouvre: true, porteur: false } : { petite: n % 2 }; }
    case "la-dette": { const w = v.world as comptoir.DetteView; return w.dette && (w.permis < 1 || w.dette > 40 || w.ou >= w.travees) ? { rembourse: true } : { pas: Math.min(w.permis, 2) || 1 }; }
    case "l-investissement-risque": return { bateau: n % 2 };
    case "le-marche-fluctuant": { const w = v.world as comptoir.MarcheView; return { t: w.etals.map((x, i) => [x.prix, i] as const).sort((a, b) => b[0] - a[0])[0]![1], garde: false }; }
    case "le-travail-force": { const w = v.world as comptoir.TravailView; return { tache: n % 4, pour: w.dehors ? "corde" : w.round <= 2 && w.outils < w.outilsMax ? "outil" : "ardoise" }; }
    case "la-banque": { const w = v.world as comptoir.BanqueView; if (w.phase === "guichet") return w.banquier ? { taux: 1, plafond: 2 } : { prepare: n % 3 }; if (w.banquier) return { compte: n % 3 }; const o = w.offres.filter((x) => x.seat !== v.me).sort((a, b) => b.plafond - a.plafond || a.taux - b.taux)[0]; return o ? { banque: o.seat, somme: o.plafond } : { banque: null, somme: 0 }; }
    case "le-jeu-des-allumettes": { const r = (v.world as comptoir.AllumettesView).mienne!.rangs, x = r.reduce((a, b) => a ^ (b % 4), 0); for (let i = 0; i < r.length; i++) for (let p = 1; p <= Math.min(3, r[i]!); p++) if ((x ^ (r[i]! % 4) ^ ((r[i]! - p) % 4)) === 0) return { rang: i, prend: p }; return { rang: r.findIndex((k) => k > 0), prend: 1 }; }
    case "le-marche-noir": {
      const w = v.world as comptoir.NoirView, reste = w.rounds - w.round, k = w.billets.findIndex((b) => b.su === null); if (reste >= w.achatsMax - w.achats.length && k >= 0) return { verifie: k };
      const note = [0, 0, 0, 0, 0, 0]; for (const b of w.billets) { const p = b.su === null ? 1 : b.su ? 2 : -2; note[b.a]! += p; note[b.b]! -= p; }
      if (w.achats.length >= w.achatsMax) return k >= 0 ? { verifie: k } : { donne: 0, prend: 0 };
      return { achete: note.map((x, c) => [x, c] as const).filter(([, c]) => !w.achats.includes(c)).sort((a, b) => b[0] - a[0])[0]![1] };
    }
    case "la-course-au-million": { const w = v.world as comptoir.MillionView; return w.ou - w.sur >= 3 && w.ou < w.paliers.length - 1 ? { verrou: true } : { monte: 1 }; }
    case "la-double-ou-rien": { const w = v.world as comptoir.DoubleView; const s = w.main.findIndex((x) => !x.pris); return { sujet: s < 0 ? 0 : s, garde: s < 0 }; }
    case "le-contrat-dangereux": { const b = (v.world as comptoir.ContratView).bureau.map((c, i) => ({ i, p: c.clauses.findIndex((x) => comptoir.juste(x) !== x.dit), vaut: c.vaut })).sort((a, c) => c.vaut - a.vaut)[0]!; return { contrat: b.i, piege: b.p < 0 ? null : b.p }; }
    case "la-crise-economique": { const w = v.world as comptoir.CriseView; return { pilier: w.piliers.map((p, i) => [p.vie - p.coup, i] as const).sort((a, b) => a[0] - b[0])[0]![1] }; }
    case "le-dernier-solvable": { const w = v.world as comptoir.SolvableView; return w.dette ? { act: "rachat" } : { act: n % 2 ? "effort" : "tache" }; }
    case "le-grand-jeu-financier": { const w = v.world as comptoir.BourseView; if (w.fonde) return { fonde: 1 }; const bon = w.maisons.map((m, i) => [m.nouvelle, i] as const).sort((a, b) => b[0] - a[0])[0]![1], k = Math.min(w.lot, Math.floor(w.caisse / w.maisons[bon]!.cours)); return k > 0 && w.round < w.rounds - 1 ? { ordre: "achat", c: bon, n: k } : { ordre: "travail", c: w.maison ?? 0 }; }
  }
}
