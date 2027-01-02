import { nombre } from "../recit";
import type { DetteView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as DetteView;
/** On garde le doigt sur une planche pour prendre son élan ; la cabine du péage reprend un peu de la dette. */
export const dette: ModeVolume = {
  geste: "tendre",
  points: (e) => {
    const w = monde(e), c = e.g.c, t = e.t.dette, r = Math.min(w.rembourse, w.dette);
    return [...[1, 2, 3].map((n) => ({ nom: n > w.permis || w.ou + n > w.travees ? "" : `+${w.prix[n - 1]}`, long: `${c.avance} : ${c.planches(n)}. ${e.lecon(w.sujets[0]!)}. ${c.question(e.g.dur[Math.min(3, e.v.difficulty + n - 1)]!)}. ${c.credit(w.prix[n - 1]!)}`, ouvert: n <= w.permis && w.ou + n <= w.travees, zone: true, choix: { pas: n } })), { nom: w.dette > 0 ? `−${r}` : "", long: w.dette > 0 ? `${c.rendre}. ${e.lecon(w.sujets[1]!)}. ${c.rendreAide(r)}` : t.rien, ouvert: w.dette > 0, choix: { rembourse: true } }];
  },
  titre: (e) => {
    const w = monde(e), c = e.g.c, n = e.c?.pas as number | undefined; if (e.c?.rembourse) return { fort: e.lecon(w.sujets[1]!), note: w.permis <= 0 ? c.charge : c.rendreAide(Math.min(w.rembourse, w.dette)) };
    return n ? { fort: e.lecon(w.sujets[0]!), note: `${c.question(e.g.dur[Math.min(3, e.v.difficulty + n - 1)]!)}. ${c.credit(w.prix[n - 1]!)}.` } : { fort: e.t.dette.combien, note: w.vent ? c.ventLeve : c.poids(w.poids) };
  },
  invite: (e) => { const w = monde(e), t = e.t.dette; return w.permis <= 0 ? t.cabine : e.souris ? t.souris : t.glisse; },
  bouton: (e) => { const c = e.g.c, n = e.c?.pas as number | undefined; return e.c?.rembourse ? c.rendre : n ? e.t.dette.saute(c.planches(n)) : e.t.dette.choisis; },
  dire: (a, e) => ({ dette: e.t.dette.pese(a.n ?? 0), moins: `−${nombre(a.n ?? 0)}`, arrive: e.t.dette.arrive } as Record<string, string>)[a.sorte],
};
