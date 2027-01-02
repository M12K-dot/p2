import type { sceaux } from "@p2/pedagogy/client";
import { cadreIcone } from "../lignes";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.FragmentsView, m = (c: Ecrit) => c.m["les-vingt-fragments"], on = (c: Ecrit) => monde(c).phase === "combat", TEINTE = ["#5ad6ff", "#ff8a4a", "#7be08a", "#ffc860", "#c79bff"] as const, CLOCHE = "M44 14C44 8 56 8 56 14M50 18C76 22 74 56 86 76H14C26 56 24 22 50 18ZM44 84C44 92 56 92 56 84";
/** Cinq sanctuaires : on y cherche les morceaux de la cloche, puis on frappe avec eux. */
export const fragments: ModeVolume = {
  geste: "lancer", sonGeste: "geste",
  points: (c) => { const w = monde(c), g = c.t.act.cloche, f = on(c); return w.seals.map((q, k) => { const ouvert = f ? w.dull !== k : q.frags < 4; return { nom: ouvert ? c.sujet(q.subject) : "", discret: !ouvert, long: `${c.t.seals[k]}. ${c.lecon(q)}. ${f && !ouvert ? g.dull : f ? g.force(q.force) : q.frags >= 4 ? g.full : g.frags(q.frags)}`, ouvert, amis: c.v.picks.filter((x) => x.seat !== c.v.me && (x.choice as { at?: number } | null)?.at === k).length, choix: { act: f ? "frapper" : "chercher", at: k } }; }); },
  choisi: (c) => { const w = monde(c), g = c.t.act.cloche, k = typeof c.d?.at === "number" ? c.d.at : null; if (c.d?.act === "defier") return { titre: g.call, note: g.callHint(w.ready, w.foreseen), teinte: "#ffd98a" }; if (k === null) return null; const q = w.seals[k]!; return { titre: `${c.t.seals[k]}${c.t.colon}${(on(c) ? g.force(q.force) : g.frags(q.frags)).toLowerCase()}`, sous: c.lecon(q), note: `${on(c) ? "" : `${g.searchHint(w.need)} `}${g.gift}${c.t.colon}${g.gifts[k]}`, teinte: TEINTE[k] }; },
  vide: (c) => (on(c) ? m(c).chooseCombat : m(c).choose), invite: (c) => (on(c) ? m(c).inviteCombat : m(c).invite), charge: (c) => m(c).load, bouton: (c) => (c.d?.act === "defier" ? c.t.act.cloche.call : on(c) ? m(c).frapper : m(c).go),
  ordres: (c) => { const w = monde(c), g = c.t.act.cloche; return c.v.me === null || on(c) ? [] : [{ key: "sonner", label: g.call, note: w.total ? g.callHint(w.ready, w.foreseen) : m(c).rien, icone: cadreIcone(CLOCHE, "#ffd98a"), on: c.d?.act === "defier", choix: { act: "defier" }, off: !w.total }]; },
  jauge: (c, perte) => { const w = c.head.world as sceaux.FragmentsView; return w.phase === "combat" ? { part: Math.max(0, (w.hp - perte) / Math.max(1, w.max)), label: m(c).sonneur } : { part: w.total / 20, label: m(c).cloche }; },
  detail: (c) => { const w = c.head.world as sceaux.FragmentsView; return <span className="text-[var(--v-accent)]">{w.phase === "combat" ? m(c).cercle(w.circle, w.circleMax) : c.t.act.cloche.wakes(w.wakes)}</span>; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
