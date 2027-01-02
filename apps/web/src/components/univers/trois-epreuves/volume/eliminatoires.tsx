import { GESTES, type EliminatoiresView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as EliminatoiresView, passes = (c: Ecrit) => { const w = monde(c); return w.foe === null ? [] : w.fighters[w.foe]!.past; };
/** Les trois disques, dans l'ordre du moteur. */
export const eliminatoires: ModeVolume = {
  geste: "lancer", sonGeste: "souffle",
  points: (c) => { const a = c.t.act; return GESTES.map((g) => ({ nom: a.gestures[g]!, long: `${a.gestures[g]!}. ${a.beats[g]!}`, ouvert: true, choix: { geste: g } })); },
  choisi: (c) => { const g = c.d?.geste as string | undefined, w = monde(c), a = c.t.act; return g ? { titre: a.gestures[g]!, sous: c.lecon(w), note: a.beats[g] } : null; },
  appel: (c) => c.t.volume.eliminatoires.pick, invite: (c) => { const a = c.t.act, k = c.t.volume.eliminatoires, p = passes(c); return [c.souris ? k.hintMouse : k.hint, monde(c).alone ? a.master : p.length ? `${a.past}${c.t.colon}${p.slice(-3).map((x) => a.gestures[x]!.toLowerCase()).join(", ")}.` : ""].filter(Boolean).join(" "); },
  bouton: (c) => c.t.volume.eliminatoires.go,
  dire: (x, c) => { const k = c.t.volume.eliminatoires, n = x.n ?? 1; return x.sorte === "touche" ? k.hit(n) : x.sorte === "revers" ? k.perfect(n) : x.sorte === "contre" ? k.countered(n) : (k.say as Record<string, string>)[x.sorte]; },
};
