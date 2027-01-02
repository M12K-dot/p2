import type { PiegesView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";
import { Souffles } from "./papier";

const monde = (c: Ecrit) => c.v.world as PiegesView;
const pierre = (c: Ecrit) => { const p = c.d?.pierre; return typeof p === "number" ? monde(c).stones[p] ?? null : null; };
export const pieges: ModeVolume = {
  geste: "lancer", sonGeste: "souffle",
  points: (c) => { const w = monde(c), k = c.t.volume; return w.exits.map((p) => { const s = w.stones[p]!, amis = c.v.picks.filter((x) => (x.choice as { pierre?: number } | null)?.pierre === p).length; return { nom: c.sujet(s.subject), long: `${k.stone((p % w.width) + 1, c.lecon(s), s.seen === "sure")}${amis ? k.allies(amis) : ""}`, ouvert: true, amis, choix: { pierre: p } }; }); },
  choisi: (c) => { const s = pierre(c); return s ? { titre: s.topic, sous: c.v.subjects[s.subject] ?? s.subject, note: s.seen === "sure" ? c.t.act.stoneSure : c.t.act.stoneNew } : null; },
  invite: (c) => (c.souris ? c.t.volume.leapMouse : c.t.volume.leap), bouton: (c) => (pierre(c)?.seen === "sure" ? c.t.volume.follow : c.t.volume.judge),
  detail: (c, perte) => { const a = c.v.me === null ? null : (c.head.world as PiegesView).agents[c.v.me]!, max = 3, n = a ? Math.max(0, a.breath - perte) : 0; return a ? <Souffles n={n} max={Math.max(max, a.breath)} label={c.t.volume.breath(n)} /> : null; },
};
