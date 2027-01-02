import type { ElitesView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as ElitesView, BOTTES = ["force", "finesse", "patience"] as const;
const nom = (c: Ecrit, k: number) => { const x = monde(c).champions[k]; return x ? c.t.neuf.champion[x.code]![0]! : ""; };
/** Ordre de la scène : la force, la finesse, la patience. Le sens du geste choisit ; toucher le mot aussi. */
export const conseil: ModeVolume = {
  geste: "lancer", sonGeste: "papier",
  points: (c) => { const w = monde(c), a = c.t.neuf.act, m = w.me; return BOTTES.map((b) => ({ nom: a.thrust[b]![0], long: [a.thrust[b]!.join(". "), m && w.champions[m.at]!.code === "miroir" && m.last === b ? a.copied : ""].filter(Boolean).join(" "), ouvert: !!m && !m.done, choix: { play: b } })); },
  choisi: (c) => { const w = monde(c), a = c.t.neuf.act, b = BOTTES.find((x) => x === c.d?.play), m = w.me; if (!b || !m) return null; const x = w.champions[m.at]!; return { titre: a.thrust[b]![0], sous: c.lecon(x), note: x.code === "miroir" && m.last === b ? a.copied : a.thrust[b]![1] }; },
  invite: (c) => { const m = monde(c).me, a = c.t.neuf.act; return !m || m.done ? c.t.neuf.hud.topped : `${nom(c, m.at)}. ${a.stance[m.stance ?? "inconnu"]} ${m.set ? a.set : c.t.volume.conseil.slash}`; },
  bouton: (c) => { const k = c.t.volume.conseil; return c.d?.play === "patience" ? k.block : k.strike; },
  titre: (c) => { const m = monde(c).me; return !m || m.done ? c.v.modeName : nom(c, m.at); },
  jauge: (c) => { const w = c.head.world as ElitesView, h = c.t.neuf.hud, m = w.me, n = w.champions.length; if (!m) return null; const x = w.champions[m.at]!; return { part: (m.done ? n : m.at) / n, label: h.champion(m.at + 1, n), texte: m.done ? h.topped : h.duel(m.mine, x.goal, m.his, w.goal), couleur: "#a8140c" }; },
  dire: (x, c) => { const k = c.t.volume.conseil, n = x.n ?? 0; switch (x.sorte) { case "botte": return k.hit(n); case "contre": return k.counter; case "bloque": return k.parried; case "copie": return k.same; case "pare": return k.ready; case "riposte": return k.taken(n); case "repousse": return k.back; case "vaincu": return k.beaten(nom(c, n)); case "champion": return k.next(nom(c, n)); case "sommet": return k.top; case "passe": return k.climb(c.nom(x.qui ?? 0), nom(c, n)); default: return undefined; } },
};
