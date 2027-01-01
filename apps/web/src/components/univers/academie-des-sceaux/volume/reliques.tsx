import { sceaux } from "@p2/pedagogy/client";
import { relique } from "../art";
import type { Ecrit, ModeVolume, Ordre } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.ReliquesView, m = (c: Ecrit) => c.m["reliques-maudites"], poids = (x: sceaux.Relic) => sceaux.RELIC[x].mal.poids ?? 1, lourde = (c: Ecrit, x: sceaux.Relic) => monde(c).load + poids(x) > monde(c).loadMax;
/** Place d'une relique de ma besace choisie en ce moment, pour la purifier ou la rendre. */
const mienne = (c: Ecrit) => (typeof c.d?.purify === "number" ? c.d.purify : typeof c.d?.sell === "number" ? c.d.sell : null);
/** Ordre de la scène : l'autel, ma besace, puis mes bras, le bassin et le coussin, où l'on dépose. */
export const reliques: ModeVolume = {
  geste: "glisser", sonGeste: "geste",
  points: (c) => {
    const w = monde(c), a = c.t.act, k = mienne(c), pose = (nom: string, long: string, ouvert: boolean, choix: Record<string, unknown> | null) => ({ nom, long, ouvert: ouvert && !!choix && c.v.me !== null, discret: !nom, choix });
    return [...w.altar.map((x, i) => ({ nom: a.relics[x.id]![0], long: [a.relics[x.id]![0], c.lecon(x), a.relics[x.id]![1], x.known ? a.relics[x.id]![2] : a.hiddenCurse, lourde(c, x.id) ? a.full : ""].filter(Boolean).join(". "), ouvert: !lourde(c, x.id), choix: { take: i } })),
      ...w.bag.map((x, i) => ({ nom: "", discret: true, long: `${a.myBag}. ${a.relics[x.id]![0]}. ${x.pure ? a.pure : a.relics[x.id]![2]}`, ouvert: true, choix: x.pure || (c.d?.sell === i) ? { sell: i } : { purify: i } })),
      pose("", m(c).prendre, w.altar.some((x) => !lourde(c, x.id)), typeof c.d?.take === "number" ? c.d : null), pose(w.bag.length ? a.purify : "", a.purifyHint, w.bag.some((x) => !x.pure), k !== null && !w.bag[k]?.pure ? { purify: k } : null), pose(w.bag.length ? a.sell : "", a.sellHint(w.sell), w.bag.length > 0, k !== null ? { sell: k } : null)];
  },
  glisse: (at, de, c) => { const w = monde(c), n = w.altar.length, b = n + w.bag.length; if (de === null) return null; if (de < n) return at === b && !lourde(c, w.altar[de]!.id) ? { take: de } : null; const k = de - n; return at === b + 1 && !w.bag[k]?.pure ? { purify: k } : at === b + 2 ? { sell: k } : null; },
  choisi: (c) => { const w = monde(c), a = c.t.act, k = mienne(c), x = typeof c.d?.take === "number" ? w.altar[c.d.take] : undefined, y = k === null ? undefined : w.bag[k]; if (x) return { titre: a.relics[x.id]![0], sous: c.lecon(x), note: `${a.relics[x.id]![1]} ${x.known ? a.relics[x.id]![2] : a.hiddenCurse}`, teinte: "#f2cf7a" }; if (y) { const rend = typeof c.d?.sell === "number"; return { titre: `${rend ? a.sell : a.purify}${c.t.colon}${a.relics[y.id]![0]}`, sous: rend ? undefined : c.lecon(y), note: rend ? a.sellHint(w.sell) : a.purifyHint, teinte: rend ? "#ff9ab8" : "#7df0c0" }; } return null; },
  vide: (c) => m(c).choose, invite: (c) => (monde(c).bag.length ? m(c).inviteSac : m(c).invite), charge: (c) => m(c).load, bouton: (c) => (typeof c.d?.purify === "number" ? c.t.act.purify : typeof c.d?.sell === "number" ? c.t.act.sell : c.t.act.take),
  rang: (c) => { const w = monde(c), a = c.t.act, k = mienne(c); if (c.v.me === null) return []; if (k === null) return []; const x = w.bag[k]; if (!x) return []; const l: Ordre[] = []; if (!x.pure) l.push({ key: "purify", label: a.purify, note: a.purifyHint, icone: relique(x.id), on: typeof c.d?.purify === "number", choix: { purify: k } }); l.push({ key: "sell", label: a.sell, note: a.sellHint(w.sell), icone: relique(x.id), on: typeof c.d?.sell === "number", choix: { sell: k } }); return l; },
  detail: (c) => { const w = c.head.world as sceaux.ReliquesView; return c.v.me === null ? null : <span className="text-[var(--v-accent)]">{c.t.act.load(w.load, w.loadMax)}</span>; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
