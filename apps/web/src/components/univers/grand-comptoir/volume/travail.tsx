import { nombre } from "../recit";
import type { TravailView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as TravailView, pour = (e: Ecrit) => (monde(e).dehors ? "corde" : ((e.c?.pour as string | undefined) ?? "ardoise"));
/** On tient la tâche sous le doigt : la manivelle tourne. La paie fait monter, ou se garde en outil. */
export const travail: ModeVolume = {
  geste: "maintenir",
  points: (e) => { const w = monde(e), c = e.g.c; return w.taches.map((x, i) => { const n = w.dehors ? w.corde : x.paie; return { nom: `${c.taches[i]} ${pour(e) === "outil" ? "" : `+${n}`}`.trim(), long: `${c.taches[i]}. ${e.lecon(x)}. +${n}`, ouvert: true, zone: true, choix: { tache: i, pour: pour(e) } }; }); },
  titre: (e) => { const w = monde(e), c = e.g.c, i = e.c?.tache as number | undefined; return i === undefined ? { fort: c.tache, note: w.dehors ? c.corde(w.corde) : undefined } : { fort: e.lecon(w.taches[i]!), note: w.dehors ? c.corde(w.corde) : pour(e) === "outil" ? c.outilAide(w.outils, w.outilsMax) : c.ardoiseAide }; },
  invite: (e) => (e.souris ? e.t.travail.souris : e.t.travail.glisse),
  ordres: (e) => { const w = monde(e), c = e.g.c; if (w.dehors) return []; const o = { tache: e.c?.tache, pour: "outil" }; return [{ cle: "outil", titre: c.outil, on: pour(e) === "outil", choix: o, sinon: { ...o, pour: "ardoise" }, off: w.outils >= w.outilsMax }]; },
  bouton: (e) => (e.c?.tache === undefined ? e.t.travail.choisis : e.g.c.taches[e.c.tache as number]!),
  dire: (a, e) => ({ remonte: `+${nombre(a.n ?? 0)}`, outil: e.t.travail.outil, corde: e.t.travail.corde(a.n ?? 0), dehors: e.t.travail.dehors } as Record<string, string>)[a.sorte],
};
