import { comptoir } from "@p2/pedagogy/client";
import { nombre } from "../recit";
import type { BanqueView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as BanqueView, temps = (w: BanqueView) => (w.phase === "guichet" ? (w.banquier ? "regle" : "prepare") : w.banquier ? "compte" : "projet");
const offre = (e: Ecrit) => monde(e).offres.find((o) => o.seat === e.c?.banque), somme = (e: Ecrit, plafond: number) => Math.min(Number(e.c?.somme ?? 1), plafond);
/** Tenir le guichet : un tampon et une liasse sur le sous-main. Être client : préparer un moulin, puis le porter à une banque. */
export const banque: ModeVolume = {
  geste: "glisser",
  points: (e) => {
    const w = monde(e), c = e.g.c, t = e.t.banque, m = temps(w), rien = { nom: "", long: t.sousmain, ouvert: false, zone: true, choix: e.c };
    if (m === "regle") return [...comptoir.TAUX.map((x, i) => ({ nom: `${x} %`, long: `${c.taux} : ${x} %`, ouvert: e.v.variant !== "un-seul-taux" || i === 1, choix: { ...e.c, taux: i } })), ...comptoir.SOMMES.map((x, i) => ({ nom: `${x}`, long: `${c.plafond} : ${x}`, ouvert: true, choix: { ...e.c, plafond: i } })), rien];
    if (m !== "projet") { const k = m === "prepare" ? "prepare" : "compte"; return [...w.sujets.map((x, i) => ({ nom: e.sujet(x.subject), long: e.lecon(x), ouvert: true, choix: { [k]: i } })), rien]; }
    return [{ nom: "", long: t.projet, ouvert: true, zone: true, choix: e.c }, ...w.offres.map((o) => ({ nom: `${e.v.seats[o.seat]?.short ?? ""} ${o.taux} %`, long: `${c.banque(e.v.seats[o.seat]?.short ?? "")}. ${c.conditions(o.taux, comptoir.SOMMES[o.plafond as 0 | 1 | 2])}`, ouvert: true, zone: true, choix: { banque: o.seat, somme: somme(e, o.plafond) } })), { nom: c.sans, long: `${c.sans}. ${c.sansAide(w.seul)}`, ouvert: true, choix: { banque: null, somme: 0 } }];
  },
  joue: (at, de, e) => {
    const w = monde(e), m = temps(w); if (de === null) return null; if (m === "regle") return at === 6 && de < 6 ? { choix: de < 3 ? { ...e.c, taux: e.v.variant === "un-seul-taux" ? 1 : de } : { ...e.c, plafond: de - 3 }, part: false } : null;
    if (m !== "projet") return at === 3 && de < 3 ? { choix: { [m === "prepare" ? "prepare" : "compte"]: de }, part: true } : null;
    if (de !== 0 || at < 1) return null; const o = w.offres[at - 1]; return { choix: o ? { banque: o.seat, somme: somme(e, o.plafond) } : { banque: null, somme: 0 }, part: true };
  },
  touche: (at, e) => { const m = temps(monde(e)); if (m === "regle") return at < 3 ? { ...e.c, taux: e.v.variant === "un-seul-taux" ? 1 : at } : at < 6 ? { ...e.c, plafond: at - 3 } : e.c; return (m === "projet" ? at === 0 : at === 3) ? e.c : undefined; },
  titre: (e) => {
    const w = monde(e), c = e.g.c, m = temps(w); if (m === "regle") return { fort: c.conditions(comptoir.TAUX[Number(e.c?.taux ?? 1) as 0 | 1 | 2], comptoir.SOMMES[Number(e.c?.plafond ?? 2) as 0 | 1 | 2]), note: c.guichetAide };
    if (m !== "projet") { const i = (m === "prepare" ? e.c?.prepare : e.c?.compte) as number | undefined, note = m === "prepare" ? c.preparerAide(w.bonus) : c.comptesAide; return { fort: i === undefined ? (m === "prepare" ? c.preparer : c.comptes) : e.lecon(w.sujets[i]!), note }; }
    const o = offre(e); if (!e.c) return { fort: c.quelle }; if (!o) return { fort: e.lecon(w.sujets[0]!), note: c.sansAide(w.seul) }; const k = somme(e, o.plafond), s = comptoir.SOMMES[k as 0 | 1 | 2]; return { fort: e.lecon(w.sujets[k]!), note: c.bilanPret(Math.round(((s + w.poche) * (w.rendement + (w.prepare ? w.bonus : 0))) / 100), Math.round((s * o.taux) / 100)) };
  },
  invite: (e) => { const t = e.t.banque, m = temps(monde(e)); return m === "regle" ? (e.souris ? t.regleSouris : t.regle) : m === "projet" ? (e.souris ? t.porteSouris : t.porte) : e.souris ? t.poseSouris : t.pose; },
  ordres: (e) => {
    const w = monde(e), o = temps(w) === "projet" ? offre(e) : undefined, loin = temps(w) === "projet" ? w.offres.slice(3) : [];
    return [...loin.map((x) => ({ cle: `b${x.seat}`, titre: e.g.c.banque(e.v.seats[x.seat]?.short ?? ""), note: e.g.c.conditions(x.taux, comptoir.SOMMES[x.plafond as 0 | 1 | 2]), on: e.c?.banque === x.seat, choix: { banque: x.seat, somme: somme(e, x.plafond) } })), ...(o ? comptoir.SOMMES.map((n, i) => { const choix = { banque: o.seat, somme: i }; return { cle: `${n}`, titre: `${n}`, on: somme(e, o.plafond) === i, choix, sinon: choix, off: i > o.plafond }; }) : [])];
  },
  bouton: (e) => { const w = monde(e), t = e.t.banque, m = temps(w), o = m === "projet" ? offre(e) : undefined; return m === "regle" ? t.affiche : !e.c ? t.choisis : m === "prepare" ? t.prepare : m === "compte" ? t.compte : o ? t.emprunte(comptoir.SOMMES[somme(e, o.plafond) as 0 | 1 | 2]) : e.g.c.sans; },
  dire: (a, e) => { const t = e.t.banque; return ({ affiche: `${a.n ?? 0} %`, pret: t.pret(a.n ?? 0), interet: `+${nombre(a.n ?? 0)}`, juste: t.juste, gain: `+${nombre(a.n ?? 0)}` } as Record<string, string>)[a.sorte]; },
};
