import type { TraitreView } from "@p2/pedagogy/client";
import { Notebook, RoleCard } from "../choix-neuf";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as TraitreView, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), ou = (x: unknown) => (typeof x === "number" ? x : null);
const libre = (c: Ecrit) => { const w = monde(c); return !!w.traitor && c.v.me !== null && !w.agents[c.v.me]!.caught; };
/** Le choix qui va avec l'outil en main. */
const avec = (c: Ecrit, at: number) => (c.d && "watch" in c.d ? { watch: at } : c.d?.sab ? { at, sab: true as const } : { at });
/** Ordre de la scène : les trois tentures puis les trois outils ; à l'assemblée, chaque élève. */
export const traitre: ModeVolume = {
  geste: (c) => (monde(c).vote ? "maintenir" : "glisser"), sonGeste: "metal",
  points: (c) => {
    const w = monde(c), n = c.t.neuf, a = n.act, k = c.t.volume.traitre; if (w.vote) return c.v.seats.map((s, i) => { const g = w.agents[i]!; return { nom: c.v.seats.length > 9 ? "" : s.short, long: [`${a.vote} ${s.short}`, g.caught || g.cleared ? a.judged : ""].filter(Boolean).join(", "), ouvert: i !== c.v.me && !g.caught && !g.cleared, choix: { vote: i } }; });
    return [...w.shops.map((x, i) => ({ nom: c.sujet(x.subject), long: [cap(n.shop[i]!), c.lecon(x)].join(", "), ouvert: true, zone: true, choix: avec(c, i) })), { nom: "", long: a.lay, ouvert: true, choix: { at: null } }, { nom: "", long: a.sab, ouvert: libre(c), choix: { at: null, sab: true } }, { nom: "", long: a.watch, ouvert: true, choix: { watch: null } }].map((p, i) => (i > 2 ? { ...p, nom: [k.build, k.harm, k.spy][i - 3]!, discret: true } : p));
  },
  glisse: (at, de) => (at > 2 || de === null ? null : de === 3 ? { at } : de === 4 ? { at, sab: true } : de === 5 ? { watch: at } : null),
  choisi: (c) => { const w = monde(c), n = c.t.neuf, a = n.act, d = c.d; if (!d) return null; if (d.blank) return { titre: a.blank, note: a.blankHint }; const v = ou(d.vote); if (v !== null) return { titre: `${a.vote} ${c.nom(v)}`, note: a.voteHint }; if (w.vote) return null; const at = ou(d.at) ?? ou(d.watch), titre = "watch" in d ? a.watch : d.sab ? a.sab : a.lay; return { titre, sous: at === null ? a.shops : `${cap(n.shop[at]!)}, ${c.lecon(w.shops[at]!)}`, note: "watch" in d ? a.watchHint : d.sab ? a.sabHint : a.layHint }; },
  invite: (c) => { const k = c.t.volume.traitre; return monde(c).vote ? k.hold : k.drag; },
  ordres: (c) => { const a = c.t.neuf.act; return monde(c).vote ? [{ key: "blank", label: a.blank, on: !!c.d?.blank, choix: { blank: true } }] : []; },
  bouton: (c) => { const k = c.t.volume.traitre, d = c.d; return monde(c).vote ? k.vote : d && "watch" in d ? k.spy : d?.sab ? k.harm : k.build; },
  titre: (c) => (monde(c).vote ? c.t.neuf.hud.vote : c.v.modeName),
  jauge: (c) => { const w = c.head.world as TraitreView, h = c.t.neuf.hud; return { part: Math.min(1, w.total / w.need), label: h.pieces, texte: `${h.pieces} ${w.total}/${w.need}`, couleur: "#0c7a64" }; },
  carnet: (c) => ({ titre: c.t.neuf.act.book, alerte: libre(c) ? c.t.neuf.hud.traitor : undefined, corps: <><RoleCard v={c.v} /><Notebook v={c.v} open /></> }),
  dire: (x, c) => { const k = c.t.volume.traitre, e = c.t.neuf.ev as Record<string, unknown>; switch (x.sorte) { case "pose": return k.placed; case "sabote": return k.broke; case "poseur": return k.saw(c.nom(x.qui ?? 0)); case "rienvu": return k.nothing; case "poses": return `+${x.n ?? 1}`; case "casses": return k.sabotage(x.n ?? 1); case "assemblee": return e.assemblee as string; case "demasque": return k.caught(c.nom(x.qui ?? 0)); case "innocent": return k.innocent(c.nom(x.qui ?? 0)); case "dispute": return `-${x.n ?? 0}`; case "partage": return k.split; case "envol": return e.envol as string; case "cloue": return k.grounded; case "traitre": return k.was(c.nom(x.qui ?? 0)); default: return undefined; } },
};
