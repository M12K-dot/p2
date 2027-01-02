import type { sceaux } from "@p2/pedagogy/client";
import { cadreIcone } from "../lignes";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.EntrainementView, m = (c: Ecrit) => c.m["entrainement-des-exorcistes"], LENT = "M18 50C26 30 42 30 50 50S74 70 82 50M18 72C26 52 42 52 50 72S74 92 82 72", VIF = "M58 10 28 54H48L40 90 74 42H52Z";
const point = (c: Ecrit) => (typeof c.d?.spot === "number" ? c.d.spot : null), way = (c: Ecrit) => { const k = point(c); return k !== null && monde(c).spots[k]!.left === 0 ? "ancrer" : c.d?.way === "vif" ? "vif" : "lent"; };
type Spot = sceaux.EntrainementView["spots"][number];
const etat = (c: Ecrit, q: Spot) => { const g = c.t.act.salle; return q.anchored ? g.anchored : q.left === 0 ? (q.ripeIn ? g.ripe(q.ripeIn) : g.ready) : !q.open ? g.hidden : q.weak ? g.weak : q.left === 1 ? g.half : g.open; };
/** Un point du mannequin par chapitre. Le geste suit ce qu'on fait : pousser, bondir, ou visser l'ancre. */
export const entrainement: ModeVolume = {
  geste: (c) => (way(c) === "vif" ? "lancer" : way(c) === "ancrer" ? "frotter" : "maintenir"), sonGeste: "geste",
  points: (c) => monde(c).spots.map((q, k) => ({ nom: q.open ? c.sujet(q.subject) : "", discret: !q.open, long: `${c.lecon(q)}. ${etat(c, q)}`, ouvert: q.open, vie: q.left === 1 ? 0.5 : undefined, alerte: q.weak, choix: { spot: k, way: q.left === 0 ? "ancrer" : c.d?.way === "vif" ? "vif" : "lent" } })),
  choisi: (c) => { const k = point(c), g = c.t.act.salle; if (k === null) return null; const q = monde(c).spots[k]!, x = way(c); return { titre: x === "ancrer" ? g.anchor : x === "vif" ? g.quick : g.slow, sous: c.lecon(q), note: `${x === "ancrer" ? g.anchorHint : x === "vif" ? g.quickHint : g.slowHint}${q.weak ? ` ${g.weak}.` : ""}`, teinte: x === "ancrer" ? "#ffd070" : q.weak ? "#ff7d96" : x === "vif" ? "#ffb45c" : "#8fdcff" }; },
  vide: (c) => m(c).choose, invite: (c) => (way(c) === "vif" ? m(c).inviteVif : m(c).invite), charge: (c) => m(c).load, bouton: (c) => (way(c) === "ancrer" ? m(c).ancrer : way(c) === "vif" ? m(c).bondir : m(c).go),
  rang: (c) => { const k = point(c), g = c.t.act.salle; return c.v.me === null || k === null || monde(c).spots[k]!.left === 0 ? [] : [{ key: "lent", label: g.slow, note: g.slowHint, icone: cadreIcone(LENT, "#8fdcff"), on: way(c) === "lent", choix: { spot: k, way: "lent" } }, { key: "vif", label: g.quick, note: g.quickHint, icone: cadreIcone(VIF, "#ffb45c"), on: way(c) === "vif", choix: { spot: k, way: "vif" } }]; },
  detail: (c) => { const w = c.head.world as sceaux.EntrainementView; return c.v.me === null ? null : <span className="text-[var(--v-accent)]">{c.t.act.salle.spots(w.agents[c.v.me]!.shut, w.total)}</span>; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
