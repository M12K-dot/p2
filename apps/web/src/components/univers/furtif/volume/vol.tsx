import type { CasiersView } from "@p2/pedagogy/client";
import type { Draft } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as CasiersView, ou = (x: unknown) => (typeof x === "number" ? x : null);
const sien = (c: Ecrit) => (c.v.me === null ? [] : monde(c).agents[c.v.me]!.notes), porte = (c: Ecrit, i: number) => { const w = monde(c), a = c.t.neuf.act; return w.poorest.includes(i) ? a.poor : w.last === i ? a.again : ""; };
const rangs = (c: Ecrit) => { const w = monde(c), R = Math.min(8, w.rivals.length), S = w.slots, K = w.topics.length; return { b: R, c: R + S, d: R + 2 * S, e: R + 2 * S + K }; };
/** Ordre de la scène : les casiers à portée, les notes du casier ouvert, les siennes, les feuilles vierges, le sac, le cadenas, le stylo. */
export const vol: ModeVolume = {
  geste: (c) => (c.d ? "glisser" : "toucher"), sonGeste: "papier",
  points: (c) => {
    const w = monde(c), a = c.t.neuf.act, k = c.t.volume.vol, S = w.slots, f = ou(c.d?.from), miens = sien(c), chez = !!c.d && ("lock" in c.d || "write" in c.d), vide = { nom: "", long: "", ouvert: false, choix: null as Draft };
    return [...w.rivals.slice(0, 8).map((i) => { const non = porte(c, i), tot = w.agents[i]!.total; return { nom: c.v.seats[i]!.short, long: [a.stealFrom(c.v.seats[i]!.short), tot === null ? "" : a.worth(tot), non].filter(Boolean).join(", "), ouvert: !non && f === null && !chez, zone: true, choix: { from: i } as Draft }; }),
      ...Array.from({ length: S }, (_, j) => { const n = f === null ? undefined : w.agents[f]!.notes[j]; return n ? { nom: n.value === null ? "?" : String(n.value), long: `${a.steal}${c.t.colon}${a.worth(n.value)}, ${c.lecon(w.topics[n.topic]!)}`, ouvert: true, choix: { from: f!, note: n.id } as Draft } : vide; }),
      ...Array.from({ length: S }, (_, j) => { const n = miens[j]; return n ? { nom: String(n.value), long: `${a.lock}${c.t.colon}${a.worth(n.value)}, ${c.lecon(w.topics[n.topic]!)}${n.locked ? `, ${a.locked}` : ""}`, ouvert: chez && !n.locked, choix: { lock: n.id } as Draft } : vide; }),
      ...w.topics.map((x, j) => ({ nom: c.sujet(x.subject), long: `${a.write}, ${c.lecon(x)}`, ouvert: chez && miens.length < S, discret: true, choix: { write: j } as Draft })), { ...vide, nom: k.bag, long: k.bag, ouvert: f !== null, zone: true, choix: c.d }, { ...vide, nom: a.lock, long: a.lock, ouvert: chez, discret: true, choix: { lock: null } }, { ...vide, nom: k.pen, long: a.write, ouvert: chez && miens.length < S, discret: true, choix: { write: null } }];
  },
  glisse: (at, de, c) => { const r = rangs(c), w = monde(c), f = ou(c.d?.from), miens = sien(c); if (de === null) return null; if (at === r.e && f !== null && de >= r.b && de < r.c) { const n = w.agents[f]!.notes[de - r.b]; return n ? { from: f, note: n.id } : null; } if (de === r.e + 1 && at >= r.c && at < r.d) { const n = miens[at - r.c]; return n && !n.locked ? { lock: n.id } : null; } return de === r.e + 2 && at >= r.d && at < r.e ? { write: at - r.d } : null; },
  choisi: (c) => {
    const w = monde(c), a = c.t.neuf.act, k = c.t.volume.vol, d = c.d; if (!d) return null; const f = ou(d.from), l = ou(d.lock), e = ou(d.write);
    if (f !== null) { const n = w.agents[f]!.notes.find((x) => x.id === d.note); return n ? { titre: `${a.steal}${c.t.colon}${a.worth(n.value)}`, sous: c.lecon(w.topics[n.topic]!), note: a.stealHint } : { titre: a.stealFrom(c.nom(f)), note: k.pull }; }
    if (l !== null) { const n = sien(c).find((x) => x.id === l); return n ? { titre: `${a.lock}${c.t.colon}${a.worth(n.value)}`, sous: c.lecon(w.topics[n.topic]!), note: a.lockHint } : null; } if (e !== null) return { titre: a.write, sous: c.lecon(w.topics[e]!), note: a.writeHint(8) };
    return { titre: a.mine, note: sien(c).length >= w.slots ? `${a.slots}. ${k.lock}` : k.home };
  },
  invite: (c) => c.t.volume.vol.open,
  ordres: (c) => { const a = c.t.neuf.act, k = c.t.volume.vol, d = c.d, f = ou(d?.from), chez = !!d && ("lock" in d || "write" in d); return [...(f === null ? [] : [{ key: "ferme", label: k.back, on: true, choix: d }]), { key: "chez", label: chez ? k.back : a.mine, on: chez, ton: "aide" as const, choix: { lock: null } }]; },
  bouton: (c) => { const a = c.t.neuf.act; return !c.d || "from" in c.d ? a.steal : "write" in c.d ? c.t.volume.vol.write : a.lock; },
  jauge: (c) => { const w = c.head.world as CasiersView, me = c.v.me, m = me === null ? null : (w.agents[me]!.total ?? 0), max = Math.max(1, ...w.agents.map((x) => x.total ?? 0)); return m === null ? null : { part: Math.min(1, m / max), label: c.t.neuf.hud.locker, texte: c.t.neuf.act.worth(m), couleur: "#c9502e" }; },
  dire: (x, c) => { const k = c.t.volume.vol, n = x.n ?? 0, qui = c.nom(x.qui ?? 0); switch (x.sorte) { case "prise": return k.got; case "gain": return `+${n}`; case "verrouille": return k.locked; case "troptard": return k.late; case "secret": return k.secret; case "neuve": return `+${n}`; case "pique": return k.takes(qui); case "perdue": return k.robbed(qui, n); case "tenubon": return k.held; case "total": return String(n); default: return undefined; } },
};
