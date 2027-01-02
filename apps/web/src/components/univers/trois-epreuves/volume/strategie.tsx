import type { StrategieView } from "@p2/pedagogy/client";
import { merge, type Draft } from "../choices";
import type { Ecrit, ModeVolume } from "./modes";

type Plan = { met: number[]; chef: number | null };
const monde = (c: Ecrit) => c.v.world as StrategieView, plan = (d: Draft): Plan => ({ met: (d?.met as number[] | undefined) ?? [0, 0, 0, 0, 0], chef: (d?.chef as number | null | undefined) ?? null }), poses = (d: Draft) => plan(d).met.reduce((a, b) => a + b, 0), vaut = (c: Ecrit, i: number) => { const v = monde(c).hills[i]!.value; return v === null ? c.t.act.hiddenValue : c.t.act.worth(v); };
/** Une répartition raisonnable, qu'on retouche ensuite : la même que celle de l'écran dessiné. */
function mieux(w: StrategieView): Draft { const met = w.hills.map(() => 0), at = (i: number) => (w.hills[i]!.value ?? 1.5) / (1 + met[i]! * 0.9); for (let k = 0; k < w.flags; k++) { let b = 0; for (let i = 1; i < met.length; i++) if (at(i) > at(b)) b = i; met[b]!++; } return { met, chef: met.indexOf(Math.max(...met)) }; }
/** La gerbe de fanions, mon candidat, puis les cinq collines. Ici un geste pose un fanion ou déplace le candidat ; seul le grand bouton lance. */
export const strategie: ModeVolume = {
  geste: "glisser", sonGeste: "pose",
  points: (c) => { const k = c.t.volume.strategie, a = c.t.act, p = plan(c.d); return [{ nom: "", long: k.sheaf, ouvert: false, choix: null }, { nom: "", long: k.me, ouvert: false, choix: null }, ...monde(c).hills.map((h, i) => ({ nom: `${c.sujet(h.subject)}${p.met[i] ? ` · ${p.met[i]}` : ""}`, long: [a.hill(i + 1), vaut(c, i), c.lecon(h), k.planted(p.met[i]!), p.chef === i ? a.chief : ""].filter(Boolean).join(". "), ouvert: true, choix: { plus: i } }))]; },
  depose: (c, at, de) => { const h = at - 2, w = monde(c), p = plan(c.d), reste = w.flags - poses(c.d); if (h < 0) return c.d; if (de === 1) { const d = p.met[h] || reste <= 0 ? c.d : merge(c.v, c.d, { plus: h }); return merge(c.v, d, { chef: h }); } return reste > 0 ? merge(c.v, c.d, { plus: h }) : merge(c.v, c.d, { chef: h }); },
  choisi: (c) => { const a = c.t.act, k = c.t.volume.strategie, w = monde(c), n = poses(c.d), p = plan(c.d); if (!n) return null; return { titre: n < w.flags ? a.flags(n, w.flags) : k.ready, sous: p.chef === null ? undefined : `${k.from} ${c.lecon(w.hills[p.chef]!)}`, note: n < w.flags ? k.more : k.move }; },
  appel: (c) => c.t.volume.strategie.pick, invite: (c) => (c.souris ? c.t.volume.strategie.hintMouse : c.t.volume.strategie.hint),
  ordres: (c) => [{ key: "mieux", label: c.t.act.spread, on: false, choix: mieux(monde(c)) }, { key: "vide", label: c.t.act.clear, on: false, choix: null, off: !poses(c.d) }],
  bouton: (c) => c.t.volume.strategie.go,
  dire: (x, c) => { const k = c.t.volume.strategie, n = x.n ?? 0; return x.sorte === "colline" ? k.ours(n) : x.sorte === "colline-eux" ? k.theirs(n) : x.sorte === "perdu" ? k.lost : (k.say as Record<string, string>)[x.sorte]; },
};
