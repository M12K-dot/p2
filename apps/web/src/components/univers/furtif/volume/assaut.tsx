import type { BatailleView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const ACTES = ["pousser", "tenir", "rallier"] as const, monde = (c: Ecrit) => c.v.world as BatailleView, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), ou = (x: unknown) => (typeof x === "number" ? x : null);
const mots = (c: Ecrit) => { const a = c.t.neuf.act; return { pousser: a.push, tenir: a.hold, rallier: a.call } as const; };
const etat = (c: Ecrit, x: BatailleView["fronts"][number]) => { const a = c.t.neuf.act, l = (x.line ?? x.stale ?? 0) * (monde(c).team === 1 ? 1 : -1); return x.line === null ? a.stale(x.age) : l === 3 ? a.taken : l === -3 ? a.lost : a.line(l); };
const acte = (c: Ecrit) => ACTES.find((x) => x === c.d?.act) ?? "pousser";
/** Ordre de la scène : pour chaque étage, de la cour au toit, pousser, tenir, rallier. */
export const assaut: ModeVolume = {
  geste: "lancer", sonGeste: "papier",
  points: (c) => { const w = monde(c), n = c.t.neuf, m = mots(c), sel = ou(c.d?.at); return w.fronts.flatMap((x, f) => ACTES.map((act, k) => ({ nom: k ? m[act][0]! : c.sujet(x.subject), long: [`${m[act][0]}${c.t.colon}${n.floor[f]}`, c.lecon(x), etat(c, x)].join(", "), ouvert: w.team !== null && (k === 0 || f === sel), ...(k ? {} : { zone: true }), choix: { at: f, act } }))); },
  choisi: (c) => { const w = monde(c), at = ou(c.d?.at); if (at === null) return null; const x = w.fronts[at]!, m = mots(c)[acte(c)]; return { titre: `${m[0]}${c.t.colon}${c.t.neuf.floor[at]}`, sous: c.lecon(x), note: `${m[1]} ${etat(c, x)}.` }; },
  invite: (c) => c.t.volume.assaut.swipe,
  bouton: (c) => mots(c)[acte(c)][0]!,
  jauge: (c) => { const w = c.head.world as BatailleView, t = w.team === 1 ? 1 : 0, k = c.t.volume.assaut, a = w.held[t], b = w.held[t ? 0 : 1]; return { part: Math.min(1, a / w.sweep), label: c.t.neuf.hud.fronts, texte: k.score(a, b), couleur: t ? "#0c8a6c" : "#d0220e" }; },
  dire: (x, c) => { const k = c.t.volume.assaut, n = c.t.neuf, t = monde(c).team, nous = t !== null && x.qui === t; switch (x.sorte) { case "rameute": return k.call; case "plante": return k.hold; case "gagne2": return nous ? k.gain(x.n ?? 1) : k.loss(x.n ?? 1); case "etage": return `${cap(n.floor[x.n ?? 0]!)} ${nous ? k.ours : k.theirs}`; case "bloc": return k.stuck; case "calme2": return k.quiet; case "rouvert": return k.reopened; case "matieres": return k.swap; case "deferle": return k.sweep; case "vainqueur": return nous ? k.won : k.lost; case "egalite": return k.even; default: return undefined; } },
};
