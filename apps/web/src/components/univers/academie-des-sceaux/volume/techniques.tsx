import type { sceaux } from "@p2/pedagogy/client";
import { GESTE, T } from "../art";
import { cadreIcone } from "../lignes";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.TechniquesView, m = (c: Ecrit) => c.m["techniques-maudites"], moi = (c: Ecrit) => monde(c).agents[c.v.me ?? 0]!, autres = (c: Ecrit) => c.v.seats.map((s) => s.i).filter((i) => i !== c.v.me);
export const techniques: ModeVolume = {
  geste: "tendre", sonGeste: "geste",
  points: (c) => { const w = monde(c), l = autres(c), tous = l.every((i) => w.agents[i]!.out), tech = typeof c.d?.tech === "number" ? c.d.tech : -1; return l.map((i) => { const x = w.agents[i]!; return { nom: c.nom(i), long: `${c.nom(i)}. ${x.out ? c.t.act.down : c.t.act.life(x.life)}`, ouvert: tous || !x.out, discret: l.length > 5, choix: { tech, on: i } }; }); },
  choisi: (c) => { const a = c.t.act, t = typeof c.d?.tech === "number" ? c.d.tech : -1, on = typeof c.d?.on === "number" ? c.d.on : null; if (on === null && t < 0) return null; const x = t >= 0 ? moi(c).techs[t]! : null; return { titre: `${x ? a.techs[x.id]![0] : a.simple}${on === null ? "" : ` → ${c.nom(on)}`}`.replace(" → ", ", "), sous: x ? c.lecon(x) : undefined, note: x ? `${a.force(x.force)}. ${a.techs[x.id]![1]}` : a.simpleHint, teinte: x ? "#ffa3cc" : "#ffc890" }; },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite, charge: (c) => m(c).load, bouton: (c) => m(c).go,
  rang: (c) => { const a = c.t.act, me = moi(c), on = typeof c.d?.on === "number" ? { on: c.d.on } : {}, t = typeof c.d?.tech === "number" ? c.d.tech : -1; return c.v.me === null ? [] : [{ key: "simple", label: a.simple, note: a.simpleHint, icone: cadreIcone(GESTE.frappe!, T.aube), on: t < 0, choix: { tech: -1, ...on } }, ...me.techs.map((x, k) => ({ key: x.id, label: `${a.techs[x.id]![0]} ${x.force}`, note: x.ready ? a.techs[x.id]![1] : me.bound ? a.bound : a.cold, icone: cadreIcone(GESTE[x.id]!, "#ff9fc6"), on: t === k, off: !x.ready, choix: { tech: k, ...on } }))]; },
  dire: (a, c) => (a.sorte === "mot" ? m(c).mots[a.n as 0] : undefined),
};
