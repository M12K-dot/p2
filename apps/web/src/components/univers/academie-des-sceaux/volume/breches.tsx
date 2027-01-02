import type { sceaux } from "@p2/pedagogy/client";
import { cadreIcone } from "../lignes";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.BrechesView, m = (c: Ecrit) => c.m["la-nuit-des-breches"], cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), FIL = "M14 78C30 40 46 90 58 50S78 20 86 24M20 34 36 28M66 74 82 68", RUE = "M50 12V88M28 22V78M72 22V78M14 40H86M14 62H86", how = (c: Ecrit) => ((c.d?.how as string | undefined) === "barrer" ? "barrer" : "coudre");
export const breches: ModeVolume = {
  geste: "frotter", sonGeste: "geste",
  points: (c) => { const w = monde(c), a = c.t.act; return w.places.map((p, k) => ({ nom: p.near && !p.lost ? c.sujet(p.subject) : "", discret: !p.near || p.lost, long: [cap(a.districts[k]!), p.lost ? a.drowned : p.wide === null ? a.unseen : p.wide ? a.wide(p.wide, w.drown) : "", p.near ? c.lecon(p) : a.tooFar].filter(Boolean).join(". "), ouvert: p.near && !p.lost, zone: true, alerte: (p.wide ?? 0) >= w.drown - 1 && !p.lost, amis: c.v.picks.filter((q) => q.seat !== c.v.me && (q.choice as { at?: number } | null)?.at === k).length, choix: { at: k, how: c.d?.at === k ? how(c) : p.wide === 0 ? "barrer" : "coudre" } })); },
  choisi: (c) => { const w = monde(c), a = c.t.act, at = typeof c.d?.at === "number" ? c.d.at : null; if (at === null) return null; const p = w.places[at]!, b = how(c) === "barrer"; return { titre: cap(a.districts[at]!), sous: b ? undefined : c.lecon(p), note: [p.wide ? `${a.wide(p.wide, w.drown)}.` : "", b ? a.blockHint : p.wide ? a.sewHint(w.need - p.done) : a.quiet].filter(Boolean).join(" "), teinte: b ? "#7df0ff" : "#ffd98a" }; },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite, charge: (c) => m(c).load, bouton: (c) => (how(c) === "barrer" ? m(c).barrer : m(c).go),
  rang: (c) => { const a = c.t.act, at = typeof c.d?.at === "number" ? c.d.at : null; return c.v.me === null || at === null ? [] : [{ key: "coudre", label: a.sew, icone: cadreIcone(FIL, "#ffd98a"), on: how(c) === "coudre", choix: { at, how: "coudre" } }, { key: "barrer", label: m(c).barrer, note: a.blockHint, icone: cadreIcone(RUE, "#7df0ff"), on: how(c) === "barrer", choix: { at, how: "barrer" } }]; },
  detail: (c) => <span className="text-[var(--v-accent)]">{c.t.act.waveIn((c.head.world as sceaux.BrechesView).wave)}</span>,
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
