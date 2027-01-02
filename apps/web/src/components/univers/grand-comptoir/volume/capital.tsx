import { comptoir } from "@p2/pedagogy/client";
import { nombre } from "../recit";
import type { CapitalView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as CapitalView, place = (e: Ecrit) => Number(e.c?.place ?? comptoir.PLACES[0]), gain = (n: number, taux: number) => Math.max(1, Math.round((n * taux) / 100));
/** On scie pour bâtir : le doigt va et vient sur l'étal choisi. La somme se règle à côté du grand bouton. */
export const capital: ModeVolume = {
  geste: "frotter",
  points: (e) => monde(e).etals.map((x, i) => ({ nom: `${e.sujet(x.subject)} +${x.taux}\u00a0%`, long: `${e.lecon(x)}, ${e.g.c.etage(x.niveau)}. +${x.taux} %${x.vogue ? `. ${e.g.c.vogue}` : ""}`, ouvert: true, zone: true, choix: { etal: i, place: place(e) } })),
  titre: (e) => { const w = monde(e), i = e.c?.etal as number | undefined, c = e.g.c; if (i === undefined) return { fort: c.etal, note: c.bourse(w.bourse) }; const x = w.etals[i]!; return { fort: e.lecon(x), note: `${c.rapport(gain(place(e), x.taux))}${x.vogue ? ` ${c.vogue}.` : ""}` }; },
  invite: (e) => (e.souris ? e.t.capital.souris : e.t.capital.glisse),
  ordres: (e) => { const w = monde(e); return comptoir.PLACES.map((n) => { const choix = { etal: e.c?.etal, place: n }; return { cle: `${n}`, titre: `${n}`, on: place(e) === n, choix, sinon: choix, off: n > w.bourse && n > comptoir.PLACES[0] }; }); },
  bouton: (e) => (e.c?.etal === undefined ? e.t.capital.choisis : e.t.capital.place(place(e))),
  dire: (a, e) => ({ etage: e.t.capital.etage(a.n ?? 1), gain: `+${nombre(a.n ?? 0)}` } as Record<string, string>)[a.sorte],
};
