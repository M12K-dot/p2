import { nombre } from "../recit";
import type { RisqueView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as RisqueView, maj = (x: string) => `${x[0]!.toUpperCase()}${x.slice(1)}`, dit = (w: RisqueView, e: Ecrit) => [e.g.c.barge(w.barge), e.g.c.voilier(w.tresor), e.g.c.navire(w.navire, w.equipage)];
/** La caisse se lance, du quai vers un des trois bateaux. */
export const risque: ModeVolume = {
  geste: "lancer",
  points: (e) => { const w = monde(e), d = dit(w, e), c = e.g.c; return w.bateaux.map((x, i) => ({ nom: e.t.risque.courts[i]!, long: `${maj(c.bateaux[i]!)}. ${e.lecon(x)}. ${d[i]} ${c.coute(w.mises[i]!)}`, ouvert: true, zone: true, choix: { bateau: i } })); },
  titre: (e) => { const w = monde(e), i = e.c?.bateau as number | undefined; return i === undefined ? { fort: e.g.c.bateau } : { fort: e.lecon(w.bateaux[i]!), note: `${dit(w, e)[i]} ${e.g.c.coute(w.mises[i]!)}.` }; },
  invite: (e) => (e.souris ? e.t.risque.souris : e.t.risque.glisse),
  plus: (e) => { const w = monde(e), h = w.journal.at(-1), g = e.g; return e.c ? null : h ? <p>{g.c.hier}{g.colon}{h.choix.map((n, i) => `${g.c.bateaux[i]} ${h.justes[i]}/${n}`).join(", ")}.</p> : null; },
  bouton: (e) => (e.c ? e.t.risque.embarque(e.g.c.bateaux[e.c.bateau as number]!) : e.t.risque.choisis),
  dire: (a, e) => { const t = e.t.risque; return ({ vent: t.vent, quai: t.quai, larguez: t.larguez, gain: `+${nombre(a.n ?? 0)}` } as Record<string, string>)[a.sorte]; },
};
