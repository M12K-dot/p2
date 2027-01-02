import { nombre } from "../recit";
import type { CriseView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as CriseView, maj = (x: string) => `${x[0]!.toUpperCase()}${x.slice(1)}`;
/** On garde le doigt sur un pilier pour l'étayer, pour tout le monde, ou sur la nacelle pour se mettre à l'abri. */
export const crise: ModeVolume = {
  geste: "maintenir",
  points: (e) => { const w = monde(e), c = e.g.c; return [...w.piliers.map((x, i) => ({ nom: `${e.sujet(x.subject)} ${x.vie}\u00a0−\u00a0${x.coup}`, long: `${maj(c.piliers[i]!)}. ${e.lecon(x)}. ${x.vie <= x.coup ? c.danger : c.tient(x.vie, x.coup)}`, ouvert: true, zone: true, choix: { pilier: i } })), { nom: `+${w.abriPar}`, long: `${c.abri}. ${e.lecon(w.abriSujet)}. ${c.abriAide(w.abriPar)}`, ouvert: true, choix: { abri: true } }]; },
  titre: (e) => { const w = monde(e), c = e.g.c, k = e.c?.pilier as number | undefined; if (e.c?.abri) return { fort: e.lecon(w.abriSujet), note: c.abriAide(w.abriPar) }; if (k === undefined) return { fort: c.pilier, note: c.soutien(w.soutien, w.merite) }; const x = w.piliers[k]!; return { fort: e.lecon(x), note: x.vie <= x.coup ? c.danger : c.tient(x.vie, x.coup) }; },
  invite: (e) => (e.souris ? e.t.crise.souris : e.t.crise.glisse),
  bouton: (e) => (e.c?.abri ? e.g.c.abri : e.c ? e.t.crise.etaie : e.t.crise.choisis),
  dire: (a, e) => ({ etaie: `+${nombre(a.n ?? 0)}`, abrite: `+${nombre(a.n ?? 0)}`, crue: `−${nombre(a.n ?? 0)}`, cede: e.t.crise.cede } as Record<string, string>)[a.sorte],
};
