import type { sceaux } from "@p2/pedagogy/client";
import { LUMIERE } from "../art";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.EclairView, m = (c: Ecrit) => c.m["eclair-noir"], VIOLET = "#c9a2ff", ROUGE = "#ff8aa6", moi = (c: Ecrit) => (c.v.me === null ? null : monde(c).agents[c.v.me]!);
/** Ordre de la scène : les trois mâts, puis les rivaux chargés. */
export const eclair: ModeVolume = {
  geste: "lancer", sonGeste: "geste",
  points: (c) => { const w = monde(c), a = c.t.act, z = moi(c)?.charged; return [...w.blows.map((b) => ({ nom: c.sujet(b.subject), long: `${a.blow(b.force)}. ${c.lecon(b)}. ${z ? a.bolt(b.force * w.times) : a.blowHint(b.force)}`, ouvert: true, choix: { act: "frapper", force: b.force } })), ...w.agents.flatMap((x, i) => (x.charged && i !== c.v.me ? [{ nom: c.nom(i), long: `${a.cut}${c.t.colon}${c.nom(i)}. ${a.cutHint}`, ouvert: c.v.me !== null, alerte: true, choix: { act: "couper", on: i } }] : []))]; },
  choisi: (c) => { const w = monde(c), a = c.t.act, d = c.d, z = moi(c)?.charged; if (!d) return null; if (d.act === "frapper" && d.force) { const b = w.blows[(d.force as number) - 1]!; return { titre: a.blow(b.force), sous: c.lecon(b), note: z ? a.bolt(b.force * w.times) : a.blowHint(b.force), teinte: z ? VIOLET : LUMIERE[1] }; } return d.act === "tenir" ? { titre: a.holdOn, note: a.holdOnHint, teinte: VIOLET } : d.act === "couper" ? { titre: `${a.cut}${c.t.colon}${c.nom(d.on as number)}`, note: a.cutHint, teinte: ROUGE } : null; },
  vide: (c) => (moi(c)?.charged ? m(c).plein : m(c).choose), invite: (c) => (moi(c)?.charged ? m(c).invitePlein : m(c).invite), charge: (c) => m(c).load, bouton: (c) => (c.d?.act === "tenir" ? c.t.act.holdOn : c.d?.act === "couper" ? c.t.act.cut : moi(c)?.charged ? m(c).lacher : m(c).go),
  ordres: (c) => (moi(c)?.charged ? [{ key: "tenir", label: c.t.act.holdOn, note: c.t.act.holdOnHint, on: c.d?.act === "tenir", choix: { act: "tenir" } }] : []),
  detail: (c) => { const w = c.head.world as sceaux.EclairView, x = c.v.me === null ? null : w.agents[c.v.me]!; return x ? <span className="text-[var(--v-accent)]">{c.t.act.streakLeft(x.charged ? 0 : w.need - x.streak)}</span> : null; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
