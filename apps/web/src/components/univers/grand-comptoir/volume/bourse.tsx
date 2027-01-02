import { nombre } from "../recit";
import type { BourseView } from "../vues";
import type { Choix } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

type Ordre = "achat" | "vente" | "travail";
const ETUI = 6, monde = (e: Ecrit) => e.v.world as BourseView;
/** Combien de parts cet ordre permet dans cette maison. */
const max = (e: Ecrit, o: Ordre, c: number) => { const w = monde(e), m = w.maisons[c]!; return o === "achat" ? Math.min(w.lot, Math.floor(w.caisse / m.cours)) : o === "vente" ? Math.min(w.lot, m.parts) : 1; };
const lu = (e: Ecrit) => (e.c && "ordre" in e.c ? (e.c as { ordre: Ordre; c: number; n?: number }) : null);
/** L'ordre demandé s'il passe dans cette maison. Sinon, on y travaille. */
const passe = (e: Ecrit, o: Ordre, c: number, n = 1): Choix => { const m = max(e, o, c); return o === "travail" || !m ? { ordre: "travail", c } : { ordre: o, c, n: Math.max(1, Math.min(m, n)) }; };
const mienne = (e: Ecrit) => lu(e)?.c ?? monde(e).maison ?? 0;
/** La meilleure maison pour cet ordre, si celle qu'on regarde ne le permet pas. */
const ou = (e: Ecrit, o: Ordre) => { const k = mienne(e); return max(e, o, k) ? k : monde(e).maisons.findIndex((_, i) => max(e, o, i) > 0); };
/** Un fanion glissé de l'étui vers une maison achète une part ; d'une maison vers l'étui, il la vend. Encore un : une part de plus. */
export const bourse: ModeVolume = {
  geste: "glisser",
  points: (e) => {
    const w = monde(e), c = e.g.c;
    return [...w.maisons.map((m, i) => ({ nom: nombre(m.cours), long: [c.maisons[i]!, e.lecon(m), c.cours(m.cours), m.parts ? c.parts(m.parts) : "", m.nouvelle ? c.nouvelle(m.nouvelle) : ""].filter(Boolean).join(". "), ouvert: true, zone: true, choix: w.fonde ? { fonde: i } : passe(e, lu(e)?.ordre ?? "travail", i, lu(e)?.n) })), { nom: "", long: e.t.bourse.etui, ouvert: !w.fonde, zone: true, discret: true, choix: e.c }];
  },
  joue: (at, de, e) => { const o = lu(e), un = (k: Ordre, c: number) => { if (!max(e, k, c)) return null; return { choix: passe(e, k, c, o?.ordre === k && o.c === c ? (o.n ?? 0) + 1 : 1), part: false }; }; if (de === null || de === at) return null; if (monde(e).fonde) return de === ETUI ? { choix: { fonde: at }, part: true } : null; return de === ETUI ? un("achat", at) : at === ETUI ? un("vente", de) : null; },
  touche: (at, e) => (at === ETUI ? e.c ?? (monde(e).fonde ? { fonde: 0 } : passe(e, "travail", mienne(e))) : monde(e).fonde ? { fonde: at } : passe(e, lu(e)?.ordre ?? "travail", at, lu(e)?.n)),
  titre: (e) => {
    const w = monde(e), c = e.g.c, o = lu(e), k = (e.c?.fonde as number | undefined) ?? o?.c; if (k === undefined) return w.fonde ? { fort: c.fonder, note: c.fonderAide } : { fort: e.t.bourse.caisse(nombre(w.caisse)), note: c.dividende(w.avant) };
    const m = w.maisons[k]!, n = o?.n ?? 0; return { fort: `${c.maisons[k]!}. ${e.lecon(m)}`, note: [o?.ordre === "travail" ? c.travailAide(w.paie) : "", o && o.ordre !== "travail" ? `${c.total(n * m.cours)}.` : "", m.parts ? `${c.parts(m.parts)}.` : "", m.nouvelle ? `${c.nouvelle(m.nouvelle)}.` : ""].filter(Boolean).join(" ") };
  },
  cours: (e) => ({ at: (e.c?.fonde as number | undefined) ?? lu(e)?.c, l: monde(e).maisons.map((m, i) => ({ nom: e.g.c.maisons[i]!, h: m.histoire })) }),
  invite: (e) => { const t = e.t.bourse; return monde(e).fonde ? (e.souris ? t.fondeSouris : t.fondeGlisse) : e.souris ? t.souris : t.glisse; },
  ordres: (e) => { const c = e.g.c, o = lu(e); return monde(e).fonde ? [] : ([["travail", c.travail], ["achat", c.achat], ["vente", c.vente]] as const).map(([k, titre]) => { const i = ou(e, k); return { cle: k, titre, on: o?.ordre === k, choix: i < 0 ? null : passe(e, k, i), sinon: e.c, off: i < 0 }; }); },
  pas: (e) => { const o = lu(e); if (!o || o.ordre === "travail") return null; const n = o.n ?? 1, m = max(e, o.ordre, o.c), a = (q: number) => (q < 1 || q > m ? null : { ordre: o.ordre, c: o.c, n: q }); return { moins: { nom: e.t.bourse.moins, choix: a(n - 1) }, plus: { nom: e.t.bourse.plus, choix: a(n + 1) } }; },
  bouton: (e) => { const t = e.t.bourse, o = lu(e); return e.c?.fonde !== undefined ? t.fonde : !o ? t.choisis : o.ordre === "travail" ? e.g.c.travail : o.ordre === "achat" ? t.achete(o.n ?? 1) : t.vend(o.n ?? 1); },
  dire: (a, e) => { const t = e.t.bourse, n = a.n ?? 0; return ({ fonde: t.fondee, parts: `+${e.g.c.parts(n)}`, vendu: t.vendues(n), paie: `+${nombre(n)}`, dividende: t.dividende(nombre(n)), monte: `+${nombre(n)}`, baisse: `−${nombre(Math.abs(n))}` } as Record<string, string>)[a.sorte]; },
};
