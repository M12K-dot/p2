import type { PromotionView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const VOIES = ["sure", "audace", "entraide"] as const, monde = (c: Ecrit) => c.v.world as PromotionView, avec = (c: Ecrit) => (typeof c.d?.avec === "number" ? c.d.avec : null), choix = (c: Ecrit, r: string) => (r === "entraide" && avec(c) !== null ? { voie: r, avec: avec(c)! } : { voie: r });
/** L'escalier, les pilotis, la corde à deux. Pour la corde, il faut dire qui l'on aide. */
export const promotion: ModeVolume = {
  geste: "toucher", sonGeste: "pas",
  points: (c) => VOIES.map((r) => { const a = c.t.act, n = c.v.picks.filter((x) => (x.choice as { voie?: string } | null)?.voie === r).length; return { nom: c.t.words.voies[VOIES.indexOf(r)]!, long: `${a.ways[r]}. ${a.wayHint[r]}${n ? c.t.volume.allies(n) : ""}`, ouvert: r !== "entraide" || c.v.seats.length > 1, amis: n, choix: choix(c, r) }; }),
  choisi: (c) => { const a = c.t.act, w = monde(c), r = c.d?.voie as string | undefined; return r ? { titre: r === "entraide" && avec(c) !== null ? `${a.ways[r]} ${c.nom(avec(c)!)}` : a.ways[r]!, sous: c.lecon(w), note: r === "entraide" && avec(c) === null ? a.whom : a.wayHint[r] } : null; },
  appel: (c) => { const w = monde(c); return c.t.act.scenes[w.trial - 1]?.[w.scene] ?? c.t.volume.promotion.pick; }, invite: (c) => (c.souris ? c.t.volume.promotion.hintMouse : c.t.volume.promotion.hint),
  ordres: (c) => (c.d?.voie === "entraide" ? c.v.seats.filter((s) => !s.me).slice(0, 12).map((s) => ({ key: String(s.i), label: s.short, on: avec(c) === s.i, choix: { voie: "entraide", avec: s.i } })) : []),
  prete: (c, d) => d?.voie !== "entraide" || typeof d.avec === "number", bouton: (c) => c.t.volume.promotion.go,
  dire: (x, c) => { const k = c.t.volume.promotion, a = c.t.act, n = (x.n ?? 0) / 10, note = c.t.colon.startsWith(":") ? String(n) : String(n).replace(".", ","); return x.sorte === "moyenne" ? `${a.mean} ${note}` : ["justesse", "audace", "entraide", "rebond"].includes(x.sorte) ? `${a.notes[x.sorte]} ${note}` : (k.say as Record<string, string>)[x.sorte]; },
};
