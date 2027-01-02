/**
 * Un pion qui joue bien : il lit sa vue comme l'écran la montre. Pour les jeux où il faut savoir le cours
 * (retrouver la question, choisir la porte), `secret` lui donne ce qu'un bon élève saurait.
 */
import { royaume, type CampsView, type CibleView, type ClassesView } from "@p2/pedagogy";
import * as L from "../../../packages/pedagogy/src/univers/royaume-des-regles/listes";
import { encorePossibles, lanternes } from "../../../packages/pedagogy/src/univers/royaume-des-regles/inconnu";
import { epreuveDe } from "@/components/univers/royaume-des-regles/choix";
import type { MatchView } from "@/server/univers/service";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const top = <T>(list: T[], f: (x: T) => number) => [...list].sort((a, b) => f(b) - f(a))[0]!;
const UTILES = royaume.DOSSIERS;
export function joue(vue: MatchView, secret: unknown): Record<string, unknown> {
  const v = epreuveDe(vue), me = v.me!, st = (vue.mode === v.mode ? secret : (secret as { sub: unknown }).sub) as Record<string, never>;
  switch (v.mode) {
    case "le-jeu-inconnu": { const w = v.world as royaume.InconnuView, buts = encorePossibles(w.poses), all = range(16).flatMap((at) => range(3).flatMap((p) => (w.cases[at] === p ? [] : [{ at, p }]))); return top(all, (c) => { const n = [...w.cases]; n[c.at] = c.p; return buts.reduce((a, b) => a + lanternes(L.BUTS[b]!, n) ** 2, 0); }); }
    case "la-regle-cachee": { const w = v.world as royaume.CacheeView, left = L.lois(w.conditions).filter((l) => w.vus.every((e) => L.passe(l, e, w.ou) === e.ok) && !w.faux.some((f) => L.memeLoi(f, l))); return left.length <= 2 || w.vus.length > 5 ? { dire: left[0] } : { carte: top(range(w.main.length), (k) => -Math.abs(left.filter((l) => L.passe(l, w.main[k]!, w.ou)).length - left.length / 2)) }; }
    case "le-contrat": { const w = v.world as royaume.ContratView; return w.phase === "proposer" ? { clause: w.offres[0] } : w.phase === "signer" ? { signe: true } : { t: 0, dur: true }; }
    case "le-pari-intellectuel": { const w = v.world as royaume.PariView; return w.annonce ? { dit: w.taille, mise: w.maxMise } : { t: 2 }; }
    case "le-createur-de-jeu": { const w = v.world as royaume.CreateurView, libre = w.defis.flatMap((d, k) => (d.de === me || w.joue.includes(k) ? [] : [{ d, k }])); return w.phase === "composer" ? { t: 0, niveau: 2, piege: "simple", part: 4 } : w.phase === "voter" ? { voix: libre[0]?.k ?? -1 } : { defi: libre.length ? top(libre, (x) => x.d.gain).k : -1 }; }
    case "le-jeu-inverse": return { q: (st.cartes as unknown as { bonne: number }[])[v.round - 1]!.bonne };
    case "la-partie-a-handicap": { const w = v.world as royaume.HandicapView; return { t: 0, a: 2, ...(w.tete.includes(me) ? { charge: w.offres[0] } : {}) }; }
    case "le-jeu-des-alliances": { const w = v.world as royaume.AlliancesView, m = st.maison as unknown as number[], amis = range(m.length).filter((i) => i !== me && m[i] === m[me]); return w.finale ? { allies: amis } : { aide: amis[0] }; }
    case "le-marche-des-regles": { const w = v.world as royaume.MarcheView, k = w.etal.findIndex((l) => l.x === "ardu" && l.prix <= w.ecus[me]!); return w.marche ? { achat: k < 0 ? null : k } : { t: w.lois.find((l) => l.x === "matiere")?.t ?? 0, dur: true }; }
    case "la-double-verite": return { porte: (st.cartes as unknown as { vraie: number }[])[v.round - 1]!.vraie, jure: false };
    case "le-jeu-a-information-incomplete": { const w = v.world as royaume.IncompleteView, u = UTILES[w.dossier]!, manque = u.utiles.filter((k) => !w.donnees[k]); return manque.length ? { demande: manque[0] } : { tranche: top(range(4), (i) => u.vaut(range(5).map((k) => w.donnees[k]?.[i] ?? 0))) }; }
    case "le-defi-du-maitre-du-jeu": { const w = v.world as royaume.MaitreView; return w.arbitrage ? { article: 1, position: (w.loi[1]! + 1) % 3, pari: Math.round((v.seats.length - 1) * 0.6) } : { t: w.loi[1] ? w.loi[1]! - 1 : 0, dur: true }; }
    case "la-realite-inversee": { const w = v.world as royaume.RealiteView, s = w.suites.find((x) => !x.prises[w.mine!])!; return { suite: s.k, vrai: royaume.vraie(w.monde, s.k) }; }
    case "le-jeu-sans-hasard": { const w = v.world as royaume.HasardView; return { trou: top(w.jouables, (k) => { const a = L.semer(w.plat, w.mine * L.CASES + k), back = Math.max(0, ...L.jouables(a.plat, 1 - w.mine).map((x) => L.semer(a.plat, x).pris)); return a.pris * 2 - back; }) }; }
    case "la-cible": { const w = v.world as CibleView; return { at: w.points.findIndex((p) => !p.broken && !p.locked) }; }
    case "classe-contre-classe": return { act: (v.world as ClassesView).only ?? (v.round % 3 ? "attaque" : "protege") };
    case "les-deux-camps": { const w = v.world as CampsView; return w.phase === "camp" ? { camp: 0 } : { act: "peser" }; }
    default: throw new Error(`jeu inconnu : ${v.mode}`);
  }
}
