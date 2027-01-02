import type { RelaisView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as RelaisView, coureur = (c: Ecrit) => !monde(c).sync && monde(c).runner === c.v.me && c.v.me !== null, amis = (c: Ecrit, f: (x: Record<string, unknown>) => boolean) => c.v.picks.filter((x) => x.choice && f(x.choice as Record<string, unknown>)).length;
export const relais: ModeVolume = {
  geste: (c) => (monde(c).sync ? "maintenir" : coureur(c) ? "tendre" : "toucher"), sonGeste: "souffle",
  points: (c) => {
    const w = monde(c), a = c.t.act; if (w.sync) return [{ nom: a.sync, long: `${a.sync}. ${a.syncHint}`, ouvert: true, amis: amis(c, (x) => !!x.synchro), choix: { synchro: true } }]; if (coureur(c)) return [1, 2, 3].map((n) => ({ nom: `+${n}`, long: `${a.stride} ${a.strides[n - 1]!.toLowerCase()}. ${a.strideHint[n - 1]}`, ouvert: true, choix: { foulee: n } }));
    return [{ nom: a.shoulder, long: `${a.shoulder}. ${a.shoulderHint}`, ouvert: true, amis: amis(c, (x) => !!x.epauler), choix: { epauler: true } }, { nom: w.placed ? a.settled : a.settle, long: `${a.settle}. ${w.placed ? a.settled : a.settleHint}`, ouvert: !w.placed, choix: { placer: true } }];
  },
  choisi: (c) => { const w = monde(c), a = c.t.act, d = c.d, sous = c.lecon(w); if (w.sync) return { titre: a.sync, sous, note: a.syncHint }; const f = d?.foulee; return typeof f === "number" ? { titre: `${a.stride} ${a.strides[f - 1]!.toLowerCase()}`, sous, note: `${a.strideHint[f - 1]}${w.eased ? ` ${a.eased}` : ""}` } : d?.epauler ? { titre: a.shoulder, sous, note: a.shoulderHint } : d?.placer ? { titre: a.settle, sous, note: a.settleHint } : null; },
  appel: (c) => { const k = c.t.volume.relais, r = monde(c).runner; return coureur(c) ? k.pick : r === null ? k.help : c.t.act.runs(c.nom(r)); }, invite: (c) => { const k = c.t.volume.relais; return coureur(c) ? (c.souris ? k.hintMouse : k.hint) : k.helpHint; }, bouton: (c) => { const k = c.t.volume.relais; return monde(c).sync ? k.strike : coureur(c) ? k.go : c.d?.placer ? c.t.act.settle : c.t.act.shoulder; },
  dire: (a, c) => { const k = c.t.volume.relais, n = a.n ?? 0; return a.sorte === "elan" ? k.drive(n) : a.sorte === "rattrape" ? k.caught : a.sorte === "unisson" ? k.unison(n) : a.sorte === "synchro" ? k.sync(n) : a.sorte === "silence" ? k.silence : undefined; },
};
