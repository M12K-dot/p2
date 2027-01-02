import type { sceaux } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.EchangeView, m = (c: Ecrit) => c.m["echange-entre-ecoles"], lui = (c: Ecrit) => { const p = monde(c).partner; return p === null ? "" : c.nom(p); }, TEINTE = ["#7de3c8", "#ff9ad0"] as const;
const tenue = (c: Ecrit) => { const k = typeof c.d?.card === "number" ? c.d.card : null, w = monde(c), mien = c.d?.from === "mien", x = k === null ? undefined : (mien ? w.mine : w.theirs)[k]; return x ? { x, mien } : null; };
/** Ordre de la scène : les lanternes de l'autre rive, les miennes, puis mon binôme et moi, où l'on amène la lumière. */
export const echange: ModeVolume = {
  geste: "glisser", sonGeste: "geste",
  points: (c) => {
    const w = monde(c), p = c.t.act.pont, h = tenue(c);
    return [...w.theirs.map((x, k) => ({ nom: c.sujet(x.subject), long: `${p.theirs(lui(c))}. ${c.lecon(x)}. ${x.lit ? p.lit : p.dark}`, ouvert: true, choix: { from: "autre", card: k } })),
      ...w.mine.map((x, k) => ({ nom: x.lit ? "" : c.sujet(x.subject), discret: x.lit, long: `${p.mine}. ${c.lecon(x)}. ${x.lit ? p.waits : p.dark}`, ouvert: !x.lit, choix: { from: "mien", card: k } })),
      { nom: "", discret: true, long: m(c).versLui(lui(c)), ouvert: !!h?.mien, choix: h?.mien ? c.d : null }, { nom: "", discret: true, long: m(c).versMoi, ouvert: !!h && !h.mien, choix: h && !h.mien ? c.d : null }];
  },
  glisse: (at, de, c) => { const w = monde(c), n = w.theirs.length, b = n + w.mine.length; return de === null ? null : de < n ? (at === b + 1 ? { from: "autre", card: de } : null) : at === b && !w.mine[de - n]?.lit ? { from: "mien", card: de - n } : null; },
  choisi: (c) => { const h = tenue(c), p = c.t.act.pont, team = c.v.me === null ? 0 : (c.v.seats[c.v.me]!.team ?? 0) % 2; return h ? { titre: h.mien ? p.light : h.x.lit ? p.takeLit : p.takeDark, sous: c.lecon(h.x), note: h.mien ? p.lightHint : h.x.lit ? p.takeLitHint : p.takeDarkHint, teinte: TEINTE[h.mien ? team : 1 - team] } : null; },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite(lui(c)), charge: (c) => m(c).load, bouton: (c) => (tenue(c)?.mien ? m(c).eclairer : m(c).go),
  detail: (c) => { const w = c.head.world as sceaux.EchangeView, crew = w.crew === null ? null : w.crews[w.crew]!, p = c.t.act.pont; return crew ? <span className="text-[var(--v-accent)]">{p.knots(crew.knots)}{w.turn === 1 ? `. ${p.turn(1)}` : ""}</span> : null; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
