import type { ecole } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/** Ce que le joueur prépare. Le serveur relit tout : ici, on évite seulement de lui envoyer un choix incomplet. */
export type Draft = Record<string, unknown> | null;
type W<T> = T;
const num = (x: unknown): x is number => typeof x === "number";
const zeros = (n: number) => Array.from({ length: n }, () => 0);
export const somme = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);
export const coutEffort = (c: ecole.Contrainte, e: number) => (c === "penurie" ? 2 : 1) * e;
/** Ce qu'on peut placer dans un projet, emprunt compris. */
export const plafondProjet = (w: ecole.DettesView, emprunt: number) => Math.min(w.investMax, (w.moi?.bourse ?? 0) + (emprunt ? w.contrats[emprunt - 1]!.capital : 0));

const debutDuel = (d: ecole.DuelVue): Draft => (d.jeu === "compas" ? { offres: zeros(3) } : d.jeu === "balance" ? (d.temps === 1 ? { part: 50 } : {}) : d.jeu === "loupe" && d.temps === 1 ? {} : { mise: 1 });
/** Le brouillon d'une nouvelle manche : des réglages neutres, jamais la décision elle-même. Quand il n'y a rien à décider, il est déjà complet. */
export function debut(v: MatchView): Draft {
  if (!v.world || v.me === null) return null;
  switch (v.mode) {
    case "la-table-des-engagements": { const w = v.world as W<ecole.TableView>; return w.phase === "engager" ? { mise: w.camps[w.mine ?? 0]!.min } : {}; }
    case "le-bluff": { const w = v.world as W<ecole.BluffView>; return w.phase === "enquete" ? {} : { mise: Math.min(5, w.miseMax), ...(w.phase === "verdict" ? { avis: w.cartes.map(() => -1) } : {}) }; }
    case "la-main-secrete": { const w = v.world as W<ecole.MainView>, free = [0, 1].filter((i) => !w.moi?.scelle[i]); return free.length === 1 ? { carte: free[0] } : {}; }
    case "le-systeme-des-dettes": { const w = v.world as W<ecole.DettesView>; return { emprunt: 0, somme: Math.round(plafondProjet(w, 0) / 2) }; }
    case "le-conseil-des-eleves": { const w = v.world as W<ecole.ConseilView>; return w.phase === "pouvoir" && (w.moi?.role === "eleve" || (w.moi?.role === "presidence" && !w.lois.length)) ? { etude: true } : (w.phase === "defi1" || w.phase === "defi2") && !w.moi?.cibles.length ? { garde: true } : {}; }
    case "le-jeu-des-mensonges": { const w = v.world as W<ecole.MensongesView>; return w.phase === "denoncer" ? { liste: w.table.map((_, i) => w.su[i] === false) } : {}; }
    case "la-roue-des-contraintes": return { effort: 0 };
    case "les-encheres": { const w = v.world as W<ecole.EncheresView>; return w.phase === "epreuve" ? {} : { offres: [...(w.moi?.offres ?? zeros(3))] }; }
    case "le-match-a-handicap": { const w = v.world as W<ecole.HandicapView>, cuts = w.mine === w.coupeur; return w.phase === "match" ? {} : (w.phase === "partage") === cuts ? (cuts ? { coupe: w.pose.map(() => false) } : {}) : { echauffe: true }; }
    case "la-bataille-des-alliances": { const w = v.world as W<ecole.AlliancesView>, pts = w.joueurs[v.me]!.points; return w.phase === "offre" ? { part: 50, garantie: Math.min(pts, Math.round(w.garantieMax / 2)) } : w.phase === "action" && !w.moi?.pacte ? { act: "tenir" } : w.phase === "signature" && !w.moi?.recues.length ? { seul: true } : {}; }
    case "le-defi-du-conseil": { const w = v.world as W<ecole.DefiView>; return w.phase === "choix" ? (w.ouverts.length === 1 ? { membre: w.ouverts[0] } : {}) : w.moi?.duel ? debutDuel(w.moi.duel) : {}; }
    case "la-reine-du-jeu": {
      const w = v.world as W<ecole.ReineView>; if (w.moi?.duel) return debutDuel(w.moi.duel);
      return w.phase === "qualification" ? { mise: Math.max(2, Math.round(w.miseMax / 2)) } : w.phase === "cachee" ? { mise: 1 } : w.phase === "encheres" ? { offres: zeros(3) } : {};
    }
    default: return {};
  }
}

const duelPret = (v: ecole.DuelVue, d: Record<string, unknown>) => {
  switch (v.jeu) {
    case "voile": return typeof d[v.temps === 1 ? "dit" : "accuse"] === "boolean" && num(d.mise);
    case "compas": return Array.isArray(d.offres) && somme(d.offres as number[]) <= v.budget;
    case "balance": return v.temps === 1 ? num(d.part) : typeof d.accepte === "boolean";
    case "loupe": return num(d.at) && (v.temps === 1 || num(d.mise));
    case "couronne": return num(d.posture) && num(d.mise);
  }
};
/** Le choix est-il complet ? Alors le serveur doit l'accepter : un essai automatique le vérifie pour chaque mode. */
export function complete(v: MatchView, d: Draft): boolean {
  if (!d || !v.world || v.me === null) return false;
  switch (v.mode) {
    case "la-table-des-engagements": return (v.world as W<ecole.TableView>).phase === "engager" ? num(d.mise) && num(d.niveau) : !!d.geste;
    case "le-bluff": { const p = (v.world as W<ecole.BluffView>).phase; return p === "annonce" ? typeof d.dit === "boolean" : p === "enquete" ? num(d.cible) : num(d.cible) && (d.avis as number[])[d.cible] !== -1; }
    case "la-main-secrete": return d.geste === "coucher" || (!!d.geste && num(d.carte));
    case "le-systeme-des-dettes": return d.act === "projet" ? num(d.projet) && num(d.somme) : !!d.act && num(d.pret);
    case "le-conseil-des-eleves": { const p = (v.world as W<ecole.ConseilView>).phase; return p === "vote" ? num(d.vote) : p === "motion" ? typeof d.motion === "boolean" : p === "pouvoir" ? !!d.loi || num(d.soutien) || d.etude === true : num(d.defi) || d.garde === true; }
    case "la-revolution": return (v.world as W<ecole.RevolutionView>).choix ? num(d.banniere) : num(d.at);
    case "le-jeu-des-mensonges": { const p = (v.world as W<ecole.MensongesView>).phase; return p === "verifier" ? num(d.at) : p === "temoigner" ? d.silence === true || (num(d.at) && typeof d.dit === "boolean") : Array.isArray(d.liste); }
    case "la-roue-des-contraintes": { const w = v.world as W<ecole.RoueView>; return num(d.secteur) && num(d.effort) && coutEffort(w.tirage[d.secteur]!, d.effort) <= (w.moi?.energie ?? 0); }
    case "les-encheres": { const w = v.world as W<ecole.EncheresView>; return w.phase === "epreuve" ? num(d.niveau) : Array.isArray(d.offres) && somme(d.offres as number[]) <= (w.moi?.budget ?? 0); }
    case "le-match-a-handicap": { const c = d.coupe as boolean[] | undefined; return num(d.niveau) || num(d.lot) || d.echauffe === true || (!!c && c.some(Boolean) && !c.every(Boolean)); }
    case "la-bataille-des-alliances": { const p = (v.world as W<ecole.AlliancesView>).phase; return p === "offre" ? d.seul === true || (num(d.a) && num(d.part) && num(d.garantie)) : p === "signature" ? d.seul === true || num(d.signe) : p === "action" ? !!d.act : !!d.vote; }
    case "le-jeu-a-information-cachee": { const g = d.don as { a?: number } | undefined; return (!g || num(g.a)) && (d.act === "fouiller" ? num(d.f) : d.act === "verifier" ? num(d.indice) : d.act === "conclure" && (d.code as (number | null)[] | undefined)?.length === 4 && (d.code as (number | null)[]).every(num)); }
    case "double-ou-rien": return d.geste === "arreter" || (!!d.geste && num(d.niveau));
    case "le-defi-du-conseil": { const w = v.world as W<ecole.DefiView>; return w.phase === "choix" ? num(d.membre) : !!w.moi?.duel && duelPret(w.moi.duel, d); }
    case "la-reine-du-jeu": {
      const w = v.world as W<ecole.ReineView>; if (w.moi?.duel) return duelPret(w.moi.duel, d); if (w.moi?.honneur) return num(d.honneur);
      return w.phase === "qualification" ? num(d.mise) : w.phase === "individuelle" || w.phase === "savoir" ? num(d.niveau) : w.phase === "cachee" ? num(d.at) && num(d.mise) : w.phase === "encheres" ? Array.isArray(d.offres) && somme(d.offres as number[]) <= w.budget : !!d.act;
    }
    default: return false;
  }
}

/** Ajoute un peu à une offre, sans dépasser la bourse. */
export const monte = (offres: readonly number[], l: number, budget: number, pas = 5) => offres.map((x, i) => (i === l ? x + Math.min(pas, Math.max(0, budget - somme(offres))) : x));
/** Ce que la scène a touché, versé dans le brouillon. La scène ne dit jamais tout : elle montre où l'on pose le doigt. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>, d = old ?? {};
  switch (v.mode) {
    case "le-bluff": {
      const w = v.world as W<ecole.BluffView>, j = c.cible as number; if (w.phase !== "verdict") return { ...d, cible: j };
      // premier toucher : je le crois ; en touchant encore le même, j'accuse, puis je crois à nouveau
      const avis = [...((d.avis as number[] | undefined) ?? w.cartes.map(() => -1))]; avis[j] = avis[j] === -1 ? 1 : d.cible === j ? 1 - avis[j]! : avis[j]!; return { ...d, avis, cible: j };
    }
    case "le-systeme-des-dettes": return c.act === "projet" ? { ...d, act: "projet", projet: c.projet } : { ...d, emprunt: 0, act: d.act === "renegocier" && !(v.world as W<ecole.DettesView>).moi?.prets[c.pret as number]?.repris ? "renegocier" : "mission", pret: c.pret };
    case "le-conseil-des-eleves": return c;
    case "le-jeu-des-mensonges": { const w = v.world as W<ecole.MensongesView>, at = c.at as number; if (w.phase === "denoncer") { const l = [...((d.liste as boolean[] | undefined) ?? w.table.map(() => false))]; l[at] = !l[at]; return { liste: l }; } return w.phase === "temoigner" ? { at, ...(typeof d.dit === "boolean" ? { dit: d.dit } : {}) } : { at }; }
    case "la-roue-des-contraintes": { const w = v.world as W<ecole.RoueView>, k = c.secteur as number, e = Number(d.effort ?? 0); return { secteur: k, effort: Math.min(e, Math.floor((w.moi?.energie ?? 0) / (w.tirage[k] === "penurie" ? 2 : 1))) }; }
    case "les-encheres": { const w = v.world as W<ecole.EncheresView>; return w.phase === "epreuve" ? d : { offres: monte((d.offres as number[] | undefined) ?? zeros(3), c.lot as number, w.moi?.budget ?? 0) }; }
    case "la-bataille-des-alliances": return "a" in c ? { part: d.part ?? 50, garantie: d.garantie ?? 0, a: c.a } : c;
    case "le-jeu-a-information-cachee": return { ...d, act: "fouiller", f: c.f };
    case "le-defi-du-conseil": case "la-reine-du-jeu": { const x = v.world as { moi?: { duel?: ecole.DuelVue | null } | null; budget?: number }; if ("lot" in c) return { ...d, offres: monte((d.offres as number[] | undefined) ?? zeros(3), c.lot as number, x.moi?.duel?.budget ?? x.budget ?? 0, 2) }; return { ...d, ...c }; }
    default: return { ...d, ...c };
  }
}
