import type { DoubleView } from "@p2/pedagogy/client";
import { dit } from "@/i18n/univers-selection-volume";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as DoubleView, garde = (c: Ecrit) => (typeof c.d?.garde === "number" ? c.d.garde : 1), fort = (c: Ecrit) => c.d?.fort === true, tir = (c: Ecrit) => (typeof c.d?.tir === "number" ? c.d.tir : null);
const ordre = (c: Ecrit, x: { tir?: number | null; garde?: number; fort?: boolean }) => { const t = x.tir === undefined ? tir(c) : x.tir; return { garde: x.garde ?? garde(c), fort: x.fort ?? fort(c), ...(t === null ? {} : { tir: t }) }; };
/** Les tirs au but : on lance le ballon vers un coin, on dit lequel on garde. */
export const double: ModeVolume = {
  geste: "lancer", sonGeste: "monte",
  points: (c) => monde(c).corners.map((x, i) => ({ nom: c.sujet(x.subject), long: `${c.t.act.shootAt}, ${c.t.act.corner[i]!.toLowerCase()} : ${c.lecon(x)}`, ouvert: !!monde(c).score, choix: ordre(c, { tir: i }) })), vise: tir,
  choisi: (c) => { const t = tir(c), x = t === null ? null : monde(c).corners[t]!; return x ? { titre: `${c.t.act.shootAt} : ${c.t.act.corner[t!]!.toLowerCase()}`, sous: c.lecon(x), note: fort(c) ? c.t.act.powerHint : undefined } : null; },
  titre: (c) => c.t.volume.choose, invite: (c) => (c.souris ? c.t.volume.kickMouse : c.t.volume.kick), bouton: (c) => c.t.volume.shoot,
  rangs: (c) => [{ key: "garde", titre: c.t.volume.keep, cage: true, liste: [0, 1, 2].map((i) => ({ key: String(i), label: c.t.volume.sides[i]!, long: `${c.t.act.keepAt} : ${c.t.act.corner[i]!.toLowerCase()}`, on: garde(c) === i, choix: ordre(c, { garde: i }) })) }, { key: "fort", titre: c.t.volume.strike, liste: [false, true].map((f) => ({ key: f ? "fort" : "place", label: f ? c.t.volume.hard : c.t.volume.placed, on: fort(c) === f, feu: f, choix: ordre(c, { fort: f }) })) }],
  dire: (a, c) => dit(c.t.volume, c.v.mode, a.sorte, a.n),
};
