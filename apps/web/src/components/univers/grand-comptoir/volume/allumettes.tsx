import type { AllumettesView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const rangs = (e: Ecrit) => (e.v.world as AllumettesView).mienne?.rangs ?? [], rang = (e: Ecrit) => e.c?.rang as number | undefined, prend = (e: Ecrit) => (e.c?.prend as number | undefined) ?? 1;
/** On frotte une rangée du doigt : une, deux ou trois allumettes s'en vont. Toucher encore la même rangée en prend une de plus. */
export const allumettes: ModeVolume = {
  geste: "frotter",
  points: (e) => { const l = rangs(e), c = e.g.c; return l.map((n, r) => ({ nom: n ? (l.length > 1 ? `${n}` : e.t.allumettes.reste(n)) : "", long: l.length > 1 ? c.rangee(r + 1, n) : c.reste(n), ouvert: n > 0, choix: { rang: r, prend: rang(e) === r ? prend(e) : 1 } })); },
  touche: (r, e) => ({ rang: r, prend: rang(e) === r ? (prend(e) % Math.min(3, rangs(e)[r]!)) + 1 : 1 }),
  titre: (e) => { const c = e.g.c, r = rang(e); return r === undefined ? { fort: c.allumettes, note: c.astuce } : { fort: c.apres(rangs(e)[r]! - prend(e)), note: c.astuce }; },
  invite: (e) => (e.souris ? e.t.allumettes.souris : e.t.allumettes.glisse),
  pas: (e) => { const r = rang(e); if (r === undefined) return null; const n = prend(e), c = e.g.c; return { moins: { nom: c.moins, choix: n > 1 ? { rang: r, prend: n - 1 } : null }, plus: { nom: c.plus, choix: n < Math.min(3, rangs(e)[r]!) ? { rang: r, prend: n + 1 } : null } }; },
  bouton: (e) => (rang(e) === undefined ? e.t.allumettes.choisis : e.t.allumettes.retire(prend(e))),
  dire: (a, e) => ({ retire: `−${a.n ?? 0}`, lanterne: e.t.allumettes.lanterne } as Record<string, string>)[a.sorte],
};
