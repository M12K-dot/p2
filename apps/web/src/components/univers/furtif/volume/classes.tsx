import type { ClassesView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as ClassesView, nous = (c: Ecrit) => (c.v.me === null ? 0 : c.v.seats[c.v.me]!.team);
export const classes: ModeVolume = {
  geste: "lancer", sonGeste: "papier",
  points: (c) => { const w = monde(c), a = c.t.act, k = c.t.volume.classes, n = nous(c), mur = (t: number) => w.sides[t]!.wall / w.wallMax, pour = (act: string) => c.v.picks.filter((x) => (x.choice as { act?: string } | null)?.act === act).length; return [
    { nom: a.attack, long: k.foe(w.sides[1 - n]!.wall, w.wallMax), vie: mur(1 - n), alerte: true, ouvert: w.only !== "protege", amis: pour("attaque"), choix: { act: "attaque" } }, { nom: a.protect, long: k.own(w.sides[n]!.wall, w.wallMax), vie: mur(n), ouvert: w.only !== "attaque", amis: pour("protege"), choix: { act: "protege" } }]; },
  choisi: (c) => { const a = c.t.act, w = monde(c), sous = c.lecon({ subject: w.subject, topic: w.topic }); return c.d?.act === "attaque" ? { titre: a.attack, sous, note: a.attackHint } : c.d?.act === "protege" ? { titre: a.protect, sous, note: a.protectHint } : null; },
  invite: (c) => { const o = monde(c).only; return o ? c.t.act.forced[o]! : c.souris ? c.t.volume.classes.mouse : c.t.volume.classes.flick; },
  bouton: (c) => (c.d?.act === "protege" ? c.t.volume.classes.open : c.t.volume.classes.fire),
  dire: (x, c) => { const k = c.t.volume.classes; return x.sorte === "garde" ? c.t.act.protect : x.sorte === "renvoi" ? k.back : x.sorte === "synchro" ? k.sync : x.sorte === "fanion" ? (x.qui === nous(c) ? k.flag : x.qui === -1 ? k.none : k.lost) : undefined; },
};
