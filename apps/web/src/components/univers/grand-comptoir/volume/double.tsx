import { nombre } from "../recit";
import type { DoubleView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as DoubleView, garde = (e: Ecrit) => !!e.c?.garde && monde(e).pile > 0;
/** On garde le doigt sur une caisse : le palan la hisse sur la pile. Le coffre met d'abord la pile à l'abri. */
export const double: ModeVolume = {
  geste: "maintenir",
  points: (e) => { const w = monde(e), c = e.g.c; return w.main.map((x, i) => { const la = garde(e) || !x.pris; return { nom: la ? e.sujet(x.subject) : "", long: `${e.lecon(x)}${la ? "" : `. ${c.depense}`}`, ouvert: la, choix: { sujet: i, garde: garde(e) } }; }); },
  titre: (e) => {
    const w = monde(e), c = e.g.c, i = e.c?.sujet as number | undefined, g = garde(e), pile = w.pile ? `${c.pile} : ${c.pileN(w.pile).toLowerCase()}` : c.pileVide; if (i === undefined) return { fort: c.sujet, note: g ? c.gardeAide(w.pile) : pile };
    return { fort: e.lecon(w.main[i]!), note: `${c.question(e.g.dur[w.dur[g ? 1 : 0]]!)}. ${c.objectif(g || !w.pile ? w.pose : w.pile * w.fois)}` };
  },
  invite: (e) => (e.souris ? e.t.double.souris : e.t.double.glisse),
  ordres: (e) => { const w = monde(e), i = e.c?.sujet as number | undefined; return w.pile ? [{ cle: "garde", titre: e.t.double.abri(w.pile), on: garde(e), choix: { sujet: i, garde: true }, sinon: { sujet: i !== undefined && w.main[i]!.pris ? undefined : i, garde: false } }] : []; },
  bouton: (e) => { const w = monde(e); return e.c?.sujet === undefined ? e.t.double.choisis : e.t.double.hisse(garde(e) || !w.pile ? w.pose : w.pile * w.fois); },
  dire: (a, e) => ({ double: nombre(a.n ?? 0), coffre: e.t.double.coffre(a.n ?? 0), ecroule: e.t.double.ecroule } as Record<string, string>)[a.sorte],
};
