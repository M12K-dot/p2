import type { DitComptoir } from "@p2/game/src/comptoir-3d/types";
import { cn } from "@/lib/cn";
import type { VenteView } from "../vues";
import { nombre } from "../recit";
import type { Ecrit, ModeVolume } from "./modes";

/** Ce que vaut chaque tas, comme dans la scène : un essai compare les deux. */
export const PIECES = [5, 10, 20];
const monde = (e: Ecrit) => e.v.world as VenteView, mise = (e: Ecrit) => Math.min(monde(e).bourse, Number(e.c?.mise ?? 0)), pose = (e: Ecrit, n: number) => ({ mise: Math.max(0, Math.min(monde(e).bourse, n)) }), porte = (e: Ecrit) => ({ ouvre: true, porteur: !!e.c?.porteur }), PLATEAU = PIECES.length;
/** La mise se pousse en pièces sur le plateau ; la caisse gagnée se force au pied-de-biche. */
export const vente: ModeVolume = {
  geste: (e) => (monde(e).phase === "enchere" ? "glisser" : "maintenir"),
  points: (e) => {
    const w = monde(e), m = mise(e), t = e.t.vente;
    if (w.phase === "enchere") return [...PIECES.map((n) => ({ nom: `${n}`, long: t.pile(n, w.bourse - m), ouvert: w.bourse - m >= n, choix: pose(e, m + n) })), { nom: "", long: t.plateau(m), ouvert: false, zone: true, choix: e.c }];
    return w.gagne ? [{ nom: e.sujet(w.lot.subject), long: t.caisse(e.lecon(w.lot)), ouvert: true, zone: true, choix: porte(e) }] : w.petites.map((x, i) => ({ nom: e.sujet(x.subject), long: t.petite(e.lecon(x)), ouvert: true, zone: true, choix: { petite: i } }));
  },
  joue: (at, de, e) => { const w = monde(e); if (w.phase !== "enchere") return { choix: w.gagne ? porte(e) : { petite: at }, part: true }; const n = de === null ? 0 : PIECES[de] ?? 0; return at === PLATEAU && n && w.bourse - mise(e) >= n ? { choix: pose(e, mise(e) + n), part: false } : null; },
  touche: (at, e) => { const w = monde(e); if (w.phase !== "enchere") return undefined; const n = PIECES[at]; return n && w.bourse - mise(e) >= n ? pose(e, mise(e) + n) : e.c; },
  titre: (e) => { const w = monde(e), c = e.g.c; if (w.phase === "enchere") return { fort: e.lecon(w.lot), note: e.v.round <= 2 || w.lots > 1 ? c.lots(w.lots) : undefined }; if (w.gagne) return { fort: e.lecon(w.lot), note: `${c.question(e.g.dur[w.lot.dur ?? 1]!)}. ${c.vautN(w.valeurs[(w.lot.dur ?? 1) - 1]!)}` }; const p = e.c?.petite; return typeof p === "number" ? { fort: e.lecon(w.petites[p]!), note: c.petitesAide(w.petite) } : { fort: c.petites, note: c.petitesAide(w.petite) }; },
  invite: (e) => { const w = monde(e), t = e.t.vente; return w.phase === "enchere" ? (e.souris ? t.souris : t.glisse) : w.gagne ? (e.souris ? t.forceSouris : t.force) : e.souris ? t.forcePetiteSouris : t.forcePetite; },
  plus: (e) => { const w = monde(e); return w.phase === "enchere" ? <Valeurs e={e} /> : null; },
  ordres: (e) => { const w = monde(e), c = e.g.c; if (w.phase === "enchere") return mise(e) ? [{ cle: "reprendre", titre: e.t.vente.reprendre, signe: "M9 5 4 10 9 15M4 10H14A5.500 5.500 0 0 1 14 21H8", on: false, choix: pose(e, 0) }] : []; return w.gagne && w.porteur > 0 && w.bourse >= w.porteur && w.lot.dur !== 1 ? [{ cle: "porteur", titre: c.porteur, note: c.porteurAide(w.porteur), on: !!e.c?.porteur, choix: { ouvre: true, porteur: true }, sinon: { ouvre: true, porteur: false } }] : []; },
  /** La mise au jeton près : un de moins, un de plus, autour du grand bouton. */
  pas: (e) => { const w = monde(e), m = mise(e), c = e.g.c; return w.phase === "enchere" ? { moins: { nom: c.moins, choix: m > 0 ? pose(e, m - 1) : null }, plus: { nom: c.plus, choix: m < w.bourse ? pose(e, m + 1) : null }, sous: e.t.vente.reste(w.bourse - m) } : null; },
  bouton: (e) => { const w = monde(e), t = e.t.vente; return w.phase === "enchere" ? (mise(e) ? t.miser(mise(e)) : e.g.c.rien) : w.gagne ? t.ouvrir : t.ouvrirPetite; },
  dire: (a, e) => { const t = e.t.vente, mots: Partial<Record<DitComptoir, string>> = { une: t.une, deux: t.deux, adjuge: t.adjuge, invendue: t.invendue, mise: nombre(a.n ?? 0), valeur: nombre(a.n ?? 0), gain: `+${nombre(a.n ?? 0)}` }; return mots[a.sorte]; },
};
/** Ce que vaut la caisse selon la question, et ce que le cachet en laisse savoir. */
function Valeurs({ e }: { e: Ecrit }) {
  const w = monde(e), t = e.t.vente, c = e.g.c, muet = e.v.variant === "sans-cachet";
  return (
      <ul className="valeurs" aria-label={`${t.vaut}. ${muet ? c.muet : c.cachet(e.g.dur[w.lot.de]!, e.g.dur[w.lot.a]!)}`}>{w.valeurs.map((x, i) => <li key={i} className={cn(i + 1 < w.lot.de || i + 1 > w.lot.a ? "hors" : "")}><span>{e.g.dur[i + 1]}</span><b className="chiffre">{x}</b></li>)}</ul>
  );
}
