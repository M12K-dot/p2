import type { GuetView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as GuetView, ici = (c: Ecrit) => monde(c).at ?? 0, lieu = (c: Ecrit, x: number) => { const w = monde(c), a = c.t.act; return w.cells[x]!.bush ? a.bush : w.next.includes(x) ? a.lit : a.dark; }, pas = (c: Ecrit, d: number) => { const a = c.t.act; return `${[a.creep, a.walk, a.run][Math.abs(d) - 1]}${d < 0 ? ` (${a.back.toLowerCase()})` : ""}`; };
/** Le premier point est le candidat lui-même : on le saisit pour le glisser, on le touche pour guetter. */
export const guet: ModeVolume = {
  geste: "glisser", sonGeste: "pas",
  points: (c) => { const w = monde(c), a = c.t.act, at = ici(c); return [{ nom: a.still, long: `${a.still}. ${a.stillHint} ${lieu(c, at)}`, ouvert: true, choix: { attendre: true } }, ...w.moves.map((d) => ({ nom: pas(c, d), long: `${pas(c, d)}, ${c.lecon(w.cells[at + d]!)}. ${lieu(c, at + d)}`, ouvert: true, amis: c.v.picks.filter((x) => { const p = (x.choice as { pas?: number } | null)?.pas; return p !== undefined && (w.agents[x.seat]?.at ?? 0) + p === at + d; }).length, choix: { pas: d } })), ...(w.canCopy ? [{ nom: a.copy, long: `${a.copy}. ${a.copyHint}`, ouvert: true, choix: { copier: true } }] : [])]; },
  choisi: (c) => { const w = monde(c), a = c.t.act, d = c.d, at = ici(c); if (typeof d?.pas === "number") { const x = w.cells[at + d.pas]!; return { titre: pas(c, d.pas), sous: c.lecon(x), note: `${a.paceHint[Math.abs(d.pas) - 1]} ${lieu(c, at + d.pas)}` }; } return d?.copier ? { titre: a.copy, sous: c.lecon(w.cells[at]!), note: a.copyHint } : d?.attendre ? { titre: a.still, note: `${a.stillHint} ${lieu(c, at)}` } : null; },
  appel: (c) => c.t.volume.guet.pick, invite: (c) => (c.souris ? c.t.volume.guet.hintMouse : c.t.volume.guet.hint), bouton: (c) => (c.d?.copier ? c.t.act.copy : c.d?.attendre ? c.t.act.still : c.t.volume.guet.go),
  dire: (a, c) => { const k = c.t.volume.guet.say as Record<string, string>; return k[a.sorte]; },
};
