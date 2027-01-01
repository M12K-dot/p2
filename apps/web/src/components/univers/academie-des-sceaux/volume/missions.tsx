import type { sceaux } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.MissionsView, m = (c: Ecrit) => c.m["missions-d-exorcisme"], cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), RANG = ["#8fe36a", "#ffdc5a", "#ff9a4a", "#ff6aa4"];
export const missions: ModeVolume = {
  geste: "frotter", sonGeste: "geste",
  points: (c) => { const a = c.t.act; return monde(c).places.map((p, k) => ({ nom: c.sujet(p.subject), long: [cap(a.places[k]!), a.rank(p.rank), c.lecon(p), p.allowed ? `${a.knots(p.knots)}. ${a.wait(p.wait)}` : a.danger].join(". "), ouvert: p.open && p.allowed, alerte: p.wait <= 1, amis: c.v.picks.filter((x) => x.seat !== c.v.me && (x.choice as { at?: number } | null)?.at === k).length, choix: { at: k } })); },
  choisi: (c) => { const a = c.t.act, at = typeof c.d?.at === "number" ? c.d.at : null; if (at === null) return c.d?.rest ? { titre: a.rest, sous: a.restHint } : null; const p = monde(c).places[at]!; return { titre: cap(a.places[at]!), sous: c.lecon(p), note: `${a.rank(p.rank)}. ${cap(a.knots(p.knots))}. ${a.wait(p.wait)}`, teinte: RANG[p.rank - 1] }; },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite, charge: (c) => m(c).load, bouton: (c) => (c.d?.rest ? m(c).rest : m(c).go),
  ordres: (c) => { const w = monde(c), me = c.v.me === null ? null : w.agents[c.v.me]!; return me && (me.breath < me.breathMax || !w.places.some((p) => p.open && p.allowed)) ? [{ key: "repos", label: m(c).rest, on: !!c.d?.rest, choix: { rest: true } }] : []; },
  jauge: (c) => { const w = c.head.world as sceaux.MissionsView; return { part: w.calm / Math.max(1, w.calmMax), texte: `${w.calm}/${w.calmMax}`, label: c.t.hud.calm(w.calm, w.calmMax) }; },
  detail: (c) => { const w = c.head.world as sceaux.MissionsView, me = c.v.me === null ? null : w.agents[c.v.me]!; return <><span className="text-[var(--v-accent)]">{c.t.hud.cleared(Math.min(w.cleared, w.quota), w.quota)}</span>{me ? <span>{c.t.hud.breath(me.breath, me.breathMax)}</span> : null}</>; },
  dire: (a, c) => (a.sorte === "mot" ? m(c).mots[a.n as 0] : a.sorte === "calme" ? c.t.volume.calmed : undefined),
};
