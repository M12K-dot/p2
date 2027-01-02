import type { CibleView } from "@p2/pedagogy/client";
import { DUMMY_NAMES } from "@p2/game/src/furtive/dummies";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as CibleView, avant = (c: Ecrit) => c.head.world as CibleView;
export const cible: ModeVolume = {
  geste: "tendre", sonGeste: "elastique",
  points: (c) => monde(c).points.map((q, i) => { const k = c.t.volume, amis = c.v.picks.filter((x) => (x.choice as { at?: number } | null)?.at === i).length; return { nom: q.locked ? k.shut : c.sujet(q.subject), long: k.point(c.t.act.parts[q.part]!, c.lecon(q), q.hp, q.max) + (amis ? k.allies(amis) : "") + (q.locked ? `. ${c.t.act.locked}` : ""), vie: q.hp / q.max, alerte: !!q.guarded, ouvert: !q.broken && !q.locked, amis, choix: { at: i } }; }),
  choisi: (c) => { const at = typeof c.d?.at === "number" ? monde(c).points[c.d.at]! : null, a = c.t.act; return at ? { titre: `${a.aim} ${a.parts[at.part]}`, sous: c.lecon(at), note: at.guarded ? a.guarded : a.powers[at.part] } : c.d?.cover ? { titre: a.cover, note: a.coverHint } : null; },
  invite: (c) => (c.souris ? c.t.volume.mouse : c.t.volume.drag), bouton: (c) => (c.d?.cover ? c.t.volume.confirm : c.t.volume.fire),
  ordres: (c) => { const moi = c.v.me === null ? null : monde(c).agents[c.v.me]!; return [{ key: "abri", label: c.t.volume.cover, note: moi?.full ? c.t.act.full : undefined, on: !!c.d?.cover, choix: { cover: true }, off: !moi || moi.full, ton: "aide" }]; },
  titre: (c) => DUMMY_NAMES[c.lang][avant(c).kind]!,
  jauge: (c, perte) => { const h = avant(c), pv = Math.max(0, h.hp - perte); return { part: pv / h.max, texte: `${pv}/${h.max}`, label: c.t.volume.life(pv, h.max) }; },
  detail: (c) => { const n = c.v.me === null ? 0 : avant(c).agents[c.v.me]!.cover; return n ? <span className="flex items-center gap-1" aria-label={c.t.volume.covers(n)}>{Array.from({ length: Math.min(5, n) }, (_, i) => <svg key={i} viewBox="0 0 20 20" className="size-4" aria-hidden><path d="M2 3 18 2V11L10 19 3 11Z" fill="var(--v-aide)" /></svg>)}</span> : null; },
};
