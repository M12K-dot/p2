import { sceaux } from "@p2/pedagogy/client";
import { LUMIERE } from "../art";
import type { Ecrit, ModeVolume } from "./modes";

const { N } = sceaux, monde = (c: Ecrit) => c.v.world as sceaux.TournoiView, m = (c: Ecrit) => c.m["tournoi-des-ecoles"], chaud = (c: Ecrit) => (c.v.me === null ? null : monde(c).heat[c.v.me]), ECOLE = ["#8ff0d8", "#ff9fc6"];
export const tournoi: ModeVolume = {
  geste: "lancer", sonGeste: "geste",
  // l'épreuve : le cerceau haut, le cerceau bas. Le duel : les cinq sceaux
  points: (c) => { const w = monde(c), a = c.t.act, amis = (f: (x: Record<string, unknown>) => boolean) => c.v.picks.filter((p) => p.seat !== c.v.me && f((p.choice ?? {}) as Record<string, unknown>)).length; return w.phase === "groupe" ? (["elan", "appui"] as const).map((k) => ({ nom: k === "elan" ? m(c).high : m(c).low, long: `${a[k]}. ${k === "elan" ? a.elanHint : a.appuiHint}`, ouvert: true, amis: amis((x) => x.act === k), choix: { act: k } })) : w.seals.map((s, k) => ({ nom: c.sujet(s.subject), long: [a.seal(c.t.seals[k]!), c.lecon(s), chaud(c) === k ? a.hot : a.beats(c.t.seals[(k + N - 1) % N]!, c.t.seals[(k + 1) % N]!)].join(". "), ouvert: chaud(c) !== k, choix: { seal: k } })); },
  choisi: (c) => { const w = monde(c), a = c.t.act, x = w.trials[w.now]!; if (w.phase === "groupe") return c.d?.act ? { titre: a[c.d.act as "elan" | "appui"], sous: c.lecon(x), note: c.d.act === "elan" ? a.elanHint : a.appuiHint, teinte: ECOLE[c.v.seats.find((s) => s.me)?.team ?? 0] } : null; const at = typeof c.d?.seal === "number" ? c.d.seal : null; return at === null ? null : { titre: a.seal(c.t.seals[at]!), sous: c.lecon(w.seals[at]!), note: a.beats(c.t.seals[(at + N - 1) % N]!, c.t.seals[(at + 1) % N]!), teinte: LUMIERE[at] }; },
  vide: (c) => (monde(c).phase === "groupe" ? m(c).choose : m(c).duel), invite: (c) => (monde(c).phase === "groupe" ? m(c).invite : m(c).duelInvite), charge: (c) => m(c).load, bouton: (c) => m(c).go,
  titre: (c) => { const w = c.head.world as sceaux.TournoiView; if (w.phase === "groupe") return c.t.act.trials[w.trials[w.now]!.kind]![0]; const d = w.mine === null ? null : w.duels[w.mine]!, f = d ? (d.a === c.v.me ? d.b : d.a) : null; return f === null ? c.v.modeName : c.t.act.foe(c.nom(f)); },
  detail: (c) => { const w = c.head.world as sceaux.TournoiView, d = w.mine === null ? null : w.duels[w.mine]!; if (w.phase === "groupe") return <span className="text-[var(--v-accent)]">{c.t.act.trials[w.trials[w.now]!.kind]![1]}</span>; const f = d ? (d.a === c.v.me ? d.b : d.a) : null, h = f === null ? null : w.heat[f]; return f !== null && h !== null && h !== undefined ? <span className="text-[var(--v-accent)]">{c.t.act.foeHot(c.nom(f), c.t.seals[h]!.toLowerCase())}</span> : null; },
  dire: (a, c) => (a.sorte === "mot" ? m(c).mots[a.n as 0] : undefined),
};
