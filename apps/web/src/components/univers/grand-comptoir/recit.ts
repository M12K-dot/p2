import type { ComptoirTexte } from "@/i18n/comptoir";
import type { MatchView } from "@/server/univers/service";
import type { AllumettesView, BanqueView, BourseView, CapitalView, CriseView, DetteView, DoubleView, MarcheView, MillionView, NoirView, RisqueView, SolvableView, TravailView, VenteView } from "./vues";

type Fait = MatchView["log"][number]["events"][number];
export const nombre = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
export const LETTRES = "ABCDEF";
const maj = (x: string) => `${x[0]?.toUpperCase() ?? ""}${x.slice(1)}`;
/** Ce dont parle un fait : une matière, un bateau, un palier, un pilier, une caisse, une maison. */
function sujetDe(v: MatchView, x: Fait, g: ComptoirTexte): string {
  const t = x.t ?? 0, nom = (code?: string) => (code ? v.subjects[code] ?? code : "");
  switch (v.mode) {
    case "le-capital-initial": return nom((v.world as CapitalView).etals[t]?.subject);
    case "le-marche-fluctuant": return nom((v.world as MarcheView).etals[t]?.subject);
    case "l-investissement-risque": return g.c.bateaux[t] ?? "";
    case "le-marche-noir": return LETTRES[t] ?? "";
    case "la-course-au-million": return nombre((v.world as MillionView).paliers[t] ?? 0);
    case "le-contrat-dangereux": return g.c.contratsBas[t] ?? "";
    case "la-crise-economique": return g.c.piliers[t] ?? "";
    case "le-grand-jeu-financier": { const m = g.c.maisons[t] ?? ""; return `${m[0]?.toLowerCase() ?? ""}${m.slice(1)}`; }
    default: return "";
  }
}
/** La manche en phrases : pour lire ce que la scène montre, et pour qui ne la voit pas. Mon propre résultat vient en tête. */
export function raconter(v: MatchView, faits: readonly Fait[], g: ComptoirTexte): string[] {
  const dits = g.faits[v.mode] ?? {}, nom = (i?: number) => (i === undefined ? g.nom : v.seats[i]?.short ?? ""), duel = v.mode === "le-jeu-des-allumettes" ? (v.world as AllumettesView | null)?.face ?? null : null;
  const l = faits.flatMap((x) => {
    if (x.k === "retenue") return v.me === null ? [] : [{ moi: true, t: g.retenue }];
    // une allumette retirée à une autre table ne me regarde pas
    if (v.mode === "le-jeu-des-allumettes" && v.me !== null && x.s !== v.me && (x.s === undefined ? duel !== null : x.s !== duel)) return [];
    const p = (x.n === 0 && dits[`${x.k}0`]) || dits[x.k]; if (!p) return [];
    const moi = x.s !== undefined && x.s === v.me, sur = x.o !== undefined && x.o === v.me && typeof p !== "string" && p[2] !== undefined, texte = typeof p === "string" ? p : moi ? p[0] : sur ? p[2]! : p[1]; if (!texte) return [];
    const c = sujetDe(v, x, g), o = v.mode === "le-marche-noir" ? LETTRES[x.o ?? 0] ?? "" : nombre(x.o ?? 0), mots: Record<string, string> = { a: nom(x.s), b: x.o === v.me && v.me !== null ? g.salle.toi : nom(x.o), c, C: maj(c), n: nombre(x.n ?? 0), t: nombre(x.t ?? 0), o, m: LETTRES[x.n ?? 0] ?? "", d: g.dur[x.n ?? 0] ?? "" };
    return [{ moi: moi || sur, t: texte.replace(/\{(\w)\}/g, (_, k: string) => mots[k] ?? "") }];
  });
  // à beaucoup, on garde ce qui me touche, puis les premières lignes
  return [...l.filter((x) => x.moi), ...l.filter((x) => !x.moi)].slice(0, 12).map((x) => x.t);
}

/** Une ligne d'état par mode, sous le nom de la partie. */
export function etat(v: MatchView, g: ComptoirTexte): string[] {
  const h = g.hud, me = v.me; if (!v.world) return [];
  switch (v.mode) {
    case "la-vente-aux-encheres": { const w = v.world as VenteView; return [h.vente(w.vente, w.ventes), ...(me === null ? [] : [h.bourse(nombre(w.bourse))])]; }
    case "la-dette": { const w = v.world as DetteView; return me === null ? [] : [h.planche(w.ou, w.travees), h.dette(nombre(w.dette))]; }
    case "le-travail-force": { const w = v.world as TravailView; return me === null ? [] : [w.dehors ? h.dehors : h.ardoise(nombre(-w.solde))]; }
    case "la-banque": { const w = v.world as BanqueView; return [h.tour(w.tour, w.tours), ...(me === null ? [] : [h.bourse(nombre(w.bourse))])]; }
    case "le-jeu-des-allumettes": { const w = v.world as AllumettesView; return me === null ? [] : [h.lanternes(w.lanternes[0], w.lanternes[1])]; }
    case "le-marche-noir": { const w = v.world as NoirView; return me === null ? [] : [h.caisses(w.achats.length, w.achatsMax)]; }
    case "la-course-au-million": { const w = v.world as MillionView; return me === null ? [] : [h.palier(nombre(w.paliers[w.ou] ?? 0))]; }
    case "la-double-ou-rien": { const w = v.world as DoubleView; return me === null ? [] : [h.coffre(nombre(w.coffre))]; }
    case "la-crise-economique": { const w = v.world as CriseView; return me === null ? [] : [h.abri(nombre(w.abri))]; }
    case "le-dernier-solvable": { const w = v.world as SolvableView; return me === null ? [] : [w.dette ? h.dette(nombre(-w.reserve)) : h.reserve(nombre(w.reserve))]; }
    case "le-grand-jeu-financier": { const w = v.world as BourseView; return [h.trimestre(w.trimestre), ...(me === null ? [] : [h.valeur(nombre(w.valeur))])]; }
    default: return me === null ? [] : [h.bourse(nombre((v.world as RisqueView).bourse ?? 0))];
  }
}
/** Ce que chaque joueur a devant lui, en deux mots : la classique l'écrit sous la scène, la 3D sur sa plaque. */
export function chacun(v: MatchView, i: number, g: ComptoirTexte): string {
  const h = g.hud, l = (v.world as { joueurs?: unknown[] } | null)?.joueurs, j = l?.[i]; if (!j) return "";
  switch (v.mode) {
    case "la-dette": { const x = j as DetteView["joueurs"][number]; return `${h.planche(x.ou, (v.world as DetteView).travees)}, ${h.dette(nombre(x.dette))}`; }
    case "le-travail-force": { const x = j as TravailView["joueurs"][number]; return x.dehors ? h.dehors : h.ardoise(nombre(-x.solde)); }
    case "le-jeu-des-allumettes": return h.lanterne((j as AllumettesView["joueurs"][number]).lanternes);
    case "le-marche-noir": return h.caisses((j as NoirView["joueurs"][number]).achats, (v.world as NoirView).achatsMax);
    case "la-course-au-million": return h.palier(nombre((v.world as MillionView).paliers[(j as MillionView["joueurs"][number]).ou] ?? 0));
    case "la-double-ou-rien": return h.coffre(nombre((j as DoubleView["joueurs"][number]).coffre));
    case "la-crise-economique": return h.abri(nombre((j as CriseView["joueurs"][number]).abri));
    case "le-dernier-solvable": { const x = j as SolvableView["joueurs"][number]; return x.dette ? h.dette(nombre(-x.reserve)) : h.reserve(nombre(x.reserve)); }
    case "le-grand-jeu-financier": return h.valeur(nombre((j as BourseView["joueurs"][number]).valeur));
    default: return h.bourse(nombre((j as RisqueView["joueurs"][number]).bourse));
  }
}
