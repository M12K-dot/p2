import type { TraqueView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as TraqueView, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), ou = (x: unknown) => (typeof x === "number" ? x : null);
/** Ordre de la scène : les treize places du quartier. L'outil choisi en bas dit ce qu'on fait de celle qu'on dégage. */
export const traque: ModeVolume = {
  geste: "frotter", sonGeste: "vapeur",
  points: (c) => { const w = monde(c), n = c.t.neuf, a = n.act, filet = !!c.d && "net" in c.d; return w.places.map((p, i) => ({ nom: i === w.at ? "" : c.sujet(p.subject), long: [`${filet ? a.net : a.go}${c.t.colon}${i === w.at ? a.stay : n.place[i]}`, c.lecon(p), w.zone.includes(i) && w.zone.length < 10 ? a.maybe : ""].filter(Boolean).join(", "), ouvert: w.near.includes(i), alerte: w.zone.includes(i) && w.zone.length < 10, zone: true, choix: filet ? { net: i } : { go: i } })); },
  choisi: (c) => { const w = monde(c), n = c.t.neuf, a = n.act, d = c.d; if (!d) return null; if (d.listen) return { titre: a.listen, note: a.listenHint }; const at = ou(d.net) ?? ou(d.go), filet = "net" in d; if (at === null) return filet ? { titre: a.net, sous: a.where, note: a.netHint } : null; return { titre: at === w.at ? `${filet ? a.net : a.go}, ${a.stay}` : cap(n.place[at]!), sous: c.lecon(w.places[at]!), note: filet ? a.netHint : a.goHint }; },
  invite: (c) => (c.souris ? c.t.volume.traque.mouse : c.t.volume.traque.rub),
  ordres: (c) => { const a = c.t.neuf.act, d = c.d, at = ou(d?.net) ?? ou(d?.go), filet = !!d && "net" in d; return [{ key: "net", label: a.net, on: filet, ton: "secret" as const, choix: { net: at } }, { key: "listen", label: a.listen, on: !!d?.listen, ton: "aide" as const, choix: { listen: true } }]; },
  bouton: (c) => (c.d?.listen ? c.t.neuf.act.listen : c.d && "net" in c.d ? c.t.volume.traque.cast : c.t.neuf.act.go),
  jauge: (c) => { const w = c.head.world as TraqueView, h = c.t.neuf.hud; return { part: (w.need - w.wheels) / w.need, label: h.wheels, texte: `${h.wheels} ${w.need - w.wheels}/${w.need}`, couleur: "#f5b400" }; },
  detail: (c) => <span>{c.t.neuf.hud.zone(monde(c).zone.length)}</span>,
  dire: (x, c) => { const k = c.t.volume.traque, n = c.t.neuf; switch (x.sorte) { case "froid": return k.cold; case "trace": return k.trail(x.n ?? 1); case "ecoute": return k.away(x.n ?? 0); case "vu": return "!"; case "vide": return k.empty; case "roue": return k.wheel; case "fuite": return cap(n.place[x.qui ?? 0]!); case "pris": return k.caught; case "matin": return k.dawn; default: return undefined; } },
};
