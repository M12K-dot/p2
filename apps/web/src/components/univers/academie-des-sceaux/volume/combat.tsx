import type { sceaux } from "@p2/pedagogy/client";
import { LUMIERE } from "../art";
import { cadreIcone } from "../lignes";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.CombatView, m = (c: Ecrit) => c.m["combat-des-fleaux"], TON = { belier: "#ff8a5c", ravaudeur: "#7df0a0", ecran: "#b893ff" }, GRILLE = "M50 12V88M28 22V78M72 22V78M14 40H86M14 62H86", TRAIT = "M14 50H78M58 28 80 50 58 72";
export const combat: ModeVolume = {
  geste: "tendre", sonGeste: "geste",
  points: (c) => { const w = monde(c), a = c.t.act; return w.foes.map((f, k) => ({ nom: a.jobs[f.job]![0], long: f.down ? `${a.jobs[f.job]![0]}. ${a.fell}` : `${a.jobs[f.job]![0]}. ${c.lecon(f)}. ${a.jobs[f.job]![1]}`, ouvert: !f.down, amis: c.v.picks.filter((p) => p.seat !== c.v.me && (p.choice as { at?: number } | null)?.at === k).length, choix: { at: k, how: f.job === "belier" && c.d?.at === k && c.d?.how === "barre" ? "barre" : "frappe" } })); },
  choisi: (c) => { const w = monde(c), a = c.t.act, at = typeof c.d?.at === "number" ? c.d.at : null; if (at === null) return null; const f = w.foes[at]!, barre = c.d?.how === "barre"; return { titre: barre ? a.bar : a.jobs[f.job]![0], sous: barre ? undefined : c.lecon(f), note: barre ? a.barHint(w.need) : a.jobs[f.job]![1], teinte: barre ? LUMIERE[0] : TON[f.job] }; },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite, charge: (c) => m(c).load, bouton: (c) => (c.d?.how === "barre" ? m(c).barrer : m(c).go),
  rang: (c) => { const w = monde(c), a = c.t.act, at = typeof c.d?.at === "number" ? c.d.at : null, b = w.foes.findIndex((f) => f.job === "belier"); if (c.v.me === null || b < 0 || w.foes[b]!.down || at !== b) return []; return [{ key: "frappe", label: a.hit, icone: cadreIcone(TRAIT, TON.belier), on: c.d?.how !== "barre", choix: { at: b, how: "frappe" } }, { key: "barre", label: a.bar, note: a.barHint(w.need), icone: cadreIcone(GRILLE, LUMIERE[0]!), on: c.d?.how === "barre", choix: { at: b, how: "barre" } }]; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
