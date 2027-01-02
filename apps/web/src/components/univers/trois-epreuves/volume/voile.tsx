import type { VoileView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as VoileView, grand = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), nom = (c: Ecrit, i: number) => grand(c.t.act.things[monde(c).things[i]!.kind] ?? ""), sur = (c: Ecrit) => (typeof c.d?.examine === "number" ? c.d.examine : typeof c.d?.designe === "number" ? c.d.designe : null);
export const voile: ModeVolume = {
  geste: "maintenir", sonGeste: "souffle",
  points: (c) => { const w = monde(c), a = c.t.act; return w.things.map((x, i) => { const su = x.known === "vraie" ? a.real : x.known === "fausse" ? a.fake : x.doubt ? a.doubt : "", amis = c.v.picks.filter((q) => { const p = q.choice as { examine?: number; designe?: number } | null; return p?.examine === i || p?.designe === i; }).length; return { nom: su || c.sujet(x.subject), long: `${nom(c, i)}, ${c.lecon(x)}${su ? `. ${su}` : ""}${amis ? c.t.volume.allies(amis) : ""}`, ouvert: x.known !== "vraie", amis, choix: x.known === "fausse" || typeof c.d?.designe === "number" ? { designe: i } : { examine: i } }; }); },
  choisi: (c) => { const i = sur(c); if (i === null) return null; const x = monde(c).things[i]!; return { titre: nom(c, i), sous: c.lecon(x), note: typeof c.d?.designe === "number" ? c.t.act.nameHint : c.t.act.lookHint }; },
  appel: (c) => c.t.volume.voile.pick, invite: (c) => (c.souris ? c.t.volume.voile.hintMouse : c.t.volume.voile.hint),
  ordres: (c) => { const i = sur(c), a = c.t.act, x = i === null ? null : monde(c).things[i]!; return x && i !== null ? [{ key: "ex", label: a.look, on: typeof c.d?.examine === "number", choix: { examine: i }, off: !!x.known }, { key: "de", label: a.name, on: typeof c.d?.designe === "number", choix: { designe: i } }] : []; },
  bouton: (c) => (typeof c.d?.designe === "number" ? c.t.volume.voile.name : c.t.volume.voile.go),
  dire: (a, c) => { const k = c.t.volume.voile.say as Record<string, string>; return k[a.sorte]; },
};
