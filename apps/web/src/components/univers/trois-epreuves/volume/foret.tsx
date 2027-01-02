import { raccourci, type ForetView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as ForetView, danger = (c: Ecrit, i: number) => { const w = monde(c), a = c.t.act, x = w.map[i]!; return i === w.goal ? a.tower : x.danger === null ? a.unknownDanger : a.danger(x.danger); };
const court = (c: Ecrit, i: number) => { const w = monde(c); return raccourci(w.map.map((x) => ({ ...x, topic: 0, danger: x.danger ?? 0 })), w.teams[w.mine ?? 0]!.at, i); }, amis = (c: Ecrit, ok: (p: { to?: number; cueillir?: boolean }) => boolean) => c.v.picks.filter((x) => Math.floor(x.seat / 3) === (monde(c).mine ?? 0) && ok((x.choice ?? {}) as { to?: number })).length;
/** Un point par chemin, puis le buisson quand il y a de quoi cueillir. */
export const foret: ModeVolume = {
  geste: "lancer", sonGeste: "souffle",
  points: (c) => { const w = monde(c), a = c.t.act; return [...w.exits.map((i) => { const x = w.map[i]!, n = amis(c, (p) => p.to === i); return { nom: i === w.goal ? a.tower : c.sujet(x.subject), long: `${[i === w.goal ? a.tower : "", c.lecon(x), i === w.goal ? "" : danger(c, i), x.food ? a.food : "", court(c, i) ? a.shortcut : ""].filter(Boolean).join(". ")}${n ? c.t.volume.allies(n) : ""}`, ouvert: true, amis: n, choix: { to: i } }; }), ...(w.canPick ? [{ nom: a.pick, long: `${a.pick}. ${a.pickHint}`, ouvert: true, amis: amis(c, (p) => !!p.cueillir), choix: { cueillir: true } }] : [])]; },
  choisi: (c) => { const w = monde(c), a = c.t.act, i = c.d?.to as number | undefined; if (c.d?.cueillir) return { titre: a.pick, note: a.pickHint }; if (typeof i !== "number") return null; const x = w.map[i]!; return { titre: i === w.goal ? a.tower : danger(c, i), sous: c.lecon(x), note: [x.food ? a.food : "", court(c, i) ? a.shortcut : ""].filter(Boolean).join(". ") || undefined }; },
  appel: (c) => c.t.volume.foret.pick, invite: (c) => (c.souris ? c.t.volume.foret.hintMouse : c.t.volume.foret.hint), bouton: (c) => (c.d?.cueillir ? c.t.act.pick : c.t.volume.foret.go),
  dire: (a, c) => { const k = c.t.volume.foret; return a.sorte === "vivres" ? k.lost(a.n ?? 1) : a.sorte === "cueille" ? k.food(a.n ?? 1) : (k.say as Record<string, string>)[a.sorte]; },
};
