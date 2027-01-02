import type { IleView, Tool } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as IleView, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), OUTILS = ["pagaie", "corde", "boussole", "planches", "lampe"] as const, ou = (x: unknown) => (typeof x === "number" ? x : null);
const etape = (c: Ecrit, w = monde(c)) => w.legs[Math.min(w.at, w.legs.length - 1)]!, pour = (c: Ecrit, k: Tool) => monde(c).legs.filter((l) => l.fits[0] === k).map((l) => c.t.neuf.leg[l.stage]).join(", ");
/** Ordre de la scène : le sac puis les cinq outils ; ensuite, les deux chemins de l'étape. */
export const ile: ModeVolume = {
  geste: (c) => (monde(c).packing ? "glisser" : "maintenir"), sonGeste: "papier",
  points: (c) => {
    const w = monde(c), n = c.t.neuf, a = n.act; if (w.packing) return [{ nom: "", long: a.pack, ouvert: true, zone: true, choix: c.d }, ...OUTILS.map((k, i) => ({ nom: cap(n.tool[k]!), long: [`${a.pack}${c.t.colon}${n.tool[k]}`, pour(c, k) ? a.packHint(pour(c, k)) : ""].filter(Boolean).join(". "), ouvert: true, amis: c.v.picks.filter((x) => (x.choice as { pack?: number } | null)?.pack === i).length, choix: { pack: i } }))];
    return etape(c).topics.map((x, i) => { const amis = c.v.picks.filter((q) => (q.choice as { path?: number } | null)?.path === i).length; return { nom: c.sujet(x.subject), long: [a.path, c.lecon(x), amis ? c.t.volume.allies(amis) : ""].filter(Boolean).join(", "), ouvert: true, amis, choix: { path: i } }; });
  },
  glisse: (at, de) => (at === 0 && de !== null && de > 0 ? { pack: de - 1 } : null),
  choisi: (c) => {
    const n = c.t.neuf, a = n.act, d = c.d; if (!d) return null; const pack = ou(d.pack), path = ou(d.path), outil = ou(d.tool); if (pack !== null) { const k = OUTILS[pack]!; return { titre: cap(n.tool[k]!), note: pour(c, k) ? a.packHint(pour(c, k)) : undefined }; }
    const l = etape(c); if (path !== null) return { titre: a.path, sous: c.lecon(l.topics[path]!), note: a.pathHint }; if (outil !== null) { const k = OUTILS[outil]!; return { titre: cap(n.tool[k]!), sous: c.lecon(l.topics[outil % 2]!), note: l.fits[0] === k ? a.toolBest : a.toolHalf }; } return d.forage ? { titre: a.forage, note: a.forageHint } : null;
  },
  invite: (c) => { const k = c.t.volume.ile; return monde(c).packing ? k.drag : k.hold; },
  ordres: (c) => { const w = monde(c), n = c.t.neuf, a = n.act; if (w.packing) return []; const l = etape(c); return [...[...new Set(w.bag)].filter((k) => l.fits.includes(k)).map((k) => ({ key: k, label: cap(n.tool[k]!), on: ou(c.d?.tool) === OUTILS.indexOf(k), choix: { tool: OUTILS.indexOf(k) }, ton: "secret" as const })), { key: "forage", label: a.forage, on: !!c.d?.forage, choix: { forage: true }, ton: "aide" as const }]; },
  bouton: (c) => { const k = c.t.volume.ile, d = c.d; return monde(c).packing ? k.pack : ou(d?.tool) !== null ? k.use : d?.forage ? c.t.neuf.act.forage : k.go; },
  titre: (c) => (monde(c).packing ? c.t.neuf.hud.packing : cap(c.t.neuf.leg[etape(c).stage]!)),
  jauge: (c) => { const w = c.head.world as IleView, l = etape(c, w), h = c.t.neuf.hud; return w.packing ? { part: w.bag.length / w.room, label: h.bag, texte: `${h.bag}${c.t.colon}${w.bag.length}/${w.room}` } : { part: l.done / l.need, label: h.leg(w.at + 1, w.legs.length), texte: `${h.leg(w.at + 1, w.legs.length)}, ${Math.round((100 * l.done) / l.need)} %`, couleur: "#0c7a64" }; },
  detail: (c) => { const w = monde(c), n = c.t.neuf; return <><span>{n.hud.food}{c.t.colon}{c.t.volume.ile.rounds(w.food)}</span>{w.packing ? null : <span>{n.hud.bag}{c.t.colon}{w.bag.length}/{w.room}</span>}{w.storm ? <span className="w-full text-craie-jaune">{c.t.volume.ile.storm}</span> : null}</>; },
  dire: (x, c) => { const k = c.t.volume.ile; switch (x.sorte) { case "mien": return k.on; case "sac": return k.packed; case "plein": return k.full; case "depart": return k.leave; case "vivres": return k.food; case "trouve": return k.found; case "outil": return x.n ? k.best : k.half; case "cordees": return k.both; case "effort": return `${x.n ?? 0} %`; case "etape": return k.stage; case "orage": return k.storm; case "allume": return k.lit; case "faim": return c.t.neuf.reasons["vivres-finis"]; default: return undefined; } },
};
