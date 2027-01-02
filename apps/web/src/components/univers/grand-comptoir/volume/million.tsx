import { nombre } from "../recit";
import type { MillionView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as MillionView, verrou = (e: Ecrit) => monde(e).ou > monde(e).sur;
const question = (e: Ecrit, i: 0 | 1 | 2) => { const w = monde(e); return `${e.lecon(w.sujets[i]!)}. ${e.g.c.question(e.g.dur[w.dur[i]]!)}`; };
/** Le grappin se lance vers le palier du dessus, ou vers celui d'après. Le cadenas garde l'étage. */
export const million: ModeVolume = {
  geste: "lancer",
  points: (e) => {
    const w = monde(e), c = e.g.c, top = w.paliers.length - 1, p = (k: 1 | 2) => { const ok = w.ou + k <= top; return { nom: ok ? nombre(w.paliers[w.ou + k]!) : "", long: `${k === 1 ? c.monte : c.monte2}. ${ok ? `${c.versPalier(nombre(w.paliers[w.ou + k]!))}. ` : ""}${question(e, k === 1 ? 0 : 1)}`, ouvert: ok, zone: true, choix: { monte: k } }; };
    return [p(1), p(2), { nom: verrou(e) ? c.verrou : "", long: `${c.verrou}. ${c.verrouAide(nombre(w.paliers[w.ou]!))} ${question(e, 2)}`, ouvert: verrou(e), choix: { verrou: true } }];
  },
  titre: (e) => { const w = monde(e), c = e.g.c, n = e.c?.monte as 1 | 2 | undefined, chute = w.ou > w.sur ? c.chute(nombre(w.paliers[w.sur]!)) : c.chuteRien; if (e.c?.verrou) return { fort: e.lecon(w.sujets[2]!), note: c.verrouAide(nombre(w.paliers[w.ou]!)) }; return n ? { fort: e.lecon(w.sujets[n - 1]!), note: `${c.question(e.g.dur[w.dur[n - 1]!]!)}. ${chute}` } : { fort: e.t.million.ou(nombre(w.paliers[w.ou]!)), note: chute }; },
  invite: (e) => (e.souris ? e.t.million.souris : e.t.million.glisse),
  bouton: (e) => { const w = monde(e), n = e.c?.monte as number | undefined; return e.c?.verrou ? e.g.c.verrou : n ? e.t.million.vise(nombre(w.paliers[Math.min(w.paliers.length - 1, w.ou + n)]!)) : e.t.million.choisis; },
  dire: (a, e) => ({ palier: nombre(a.n ?? 0), retombe: a.n ? e.t.million.retour(nombre(a.n)) : e.t.million.bas, verrou: e.t.million.garde } as Record<string, string>)[a.sorte],
};
