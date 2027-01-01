import type { CampsView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as CampsView;
/** Ordre de la scène : les deux masques, ou la balance, chaque siège, puis le poids, la lanterne et le ruban. */
export const camps: ModeVolume = {
  geste: (c) => (monde(c).phase === "camp" ? "maintenir" : "glisser"), sonGeste: "papier",
  points: (c) => {
    const w = monde(c), a = c.t.act, k = c.t.volume.camps, dil = c.t.dilemmas[w.dilemma]!, ombre = w.phase === "ombre"; if (w.phase === "camp") return [0, 1].map((i) => ({ nom: i ? dil.b : dil.a, long: k.take(c.t.camps[i]!, i ? dil.b : dil.a), ouvert: true, zone: true, choix: { camp: i } }));
    const objet = (act: string, nom: string, ouvert: boolean) => ({ nom, long: nom, ouvert, choix: { act } });
    return [{ nom: "", long: a.weigh, ouvert: true, zone: true, choix: { act: "peser" } }, ...c.v.seats.map((s, i) => { const su = w.agents[i]!.camp, act = su === null && c.d?.act !== "rallier" ? "observer" : "rallier"; return { nom: c.v.seats.length > 9 ? "" : s.short, long: [s.short, su === null ? k.hidden : c.t.camps[su]].join(", "), ouvert: ombre && i !== c.v.me, alerte: su === 0, discret: true, choix: { act, on: i } }; }), objet("peser", a.weigh, true), objet("observer", a.observe, ombre), objet("rallier", a.rally, ombre)];
  },
  glisse: (at, de, c) => { const n = c.v.seats.length, outil = de === null ? null : de - 1 - n, on = at - 1; return outil === 0 ? (at === 0 ? { act: "peser" } : null) : on < 0 || on >= n ? null : outil === 1 ? (monde(c).agents[on]!.camp === null ? { act: "observer", on } : null) : outil === 2 ? { act: "rallier", on } : null; },
  choisi: (c) => {
    const w = monde(c), a = c.t.act, dil = c.t.dilemmas[w.dilemma]!, d = c.d; if (!d) return null; if (typeof d.camp === "number") return { titre: d.camp ? dil.b : dil.a, sous: c.t.camps[d.camp] }; if (w.phase === "final") return { titre: a.final, note: a.finalHint };
    const qui = typeof d.on === "number" ? c.nom(d.on) : a.on; return d.act === "peser" ? { titre: a.weigh, note: a.weighHint } : d.act === "observer" ? { titre: a.observe, sous: qui, note: a.observeHint } : d.act === "rallier" ? { titre: a.rally, sous: qui, note: a.rallyHint } : null;
  },
  invite: (c) => (monde(c).phase === "camp" ? c.t.volume.camps.hold : c.t.volume.camps.drag),
  bouton: (c) => (monde(c).phase === "camp" ? c.t.volume.camps.wear : c.d?.act === "observer" ? c.t.act.observe : c.d?.act === "rallier" ? c.t.act.rally : c.t.act.weigh),
  titre: (c) => (monde(c).phase === "camp" ? c.t.dilemmas[monde(c).dilemma]!.q : c.v.modeName),
  detail: (c) => { const w = monde(c); return w.mine === null ? null : <><span>{c.t.act.camp}{c.t.colon}{c.t.camps[w.mine]}</span>{w.double && w.round === 1 ? <span className="w-full text-craie-jaune">{c.t.act.double}</span> : null}</>; },
  dire: (x, c) => { const k = c.t.volume.camps, camp = (n = 0) => c.t.camps[n]!; return x.sorte === "pese" ? k.leans(camp(x.qui), x.n ?? 0) : x.sorte === "decouvre" || x.sorte === "rallie" ? camp(x.qui) : x.sorte === "resiste" ? c.t.ev.resiste(c.nom(x.qui ?? 0)) : x.sorte === "demasque" ? k.seen(c.nom(x.qui ?? 0)) : undefined; },
};
