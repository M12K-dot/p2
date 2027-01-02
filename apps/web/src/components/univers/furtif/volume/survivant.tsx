import type { SurvivantView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as SurvivantView, ou = (x: unknown) => (typeof x === "number" ? x : null), moi = (c: Ecrit) => (c.v.me === null ? null : monde(c).agents[c.v.me]!);
/** Ordre de la scène : la table, le pupitre, le tabouret ; puis chaque élève. */
export const survivant: ModeVolume = {
  geste: (c) => (moi(c)?.out != null ? "lancer" : "tendre"), sonGeste: "ressort",
  points: (c) => {
    const w = monde(c), a = c.t.neuf.act, k = c.t.volume.survivant, m = moi(c), dehors = !m || m.out !== null, trop = !!m?.coat;
    return [...[0, 1, 2].map((r) => ({ nom: k.step[r]!, long: [a.risk[r]!, a.riskHint[r]!, r === 2 && trop ? a.hasCape : ""].filter(Boolean).join(" "), ouvert: !dehors && !(r === 2 && trop), choix: { risk: r } })), ...c.v.seats.map((s, i) => { const g = w.agents[i]!; return { nom: c.v.seats.length > 9 ? "" : s.short, long: `${dehors ? a.aid : a.ink} ${s.short}, ${k.lives(g.lives)}`, ouvert: m !== null && i !== c.v.me && g.out === null, choix: dehors ? { aid: i } : { risk: 2, ink: i }, discret: true }; })];
  },
  choisi: (c) => { const w = monde(c), a = c.t.neuf.act, d = c.d; if (!d) return null; const o = ou(d.ink), h = ou(d.aid), r = ou(d.risk), sous = [c.sujet(w.subject), w.topic].filter(Boolean).join(", "); if (h !== null) return { titre: `${a.aid} ${c.nom(h)}`, note: a.aidHint }; if (o !== null) return { titre: `${a.ink} ${c.nom(o)}`, sous, note: a.inkHint }; return r === null ? null : { titre: a.risk[r]!, sous, note: a.riskHint[r] }; },
  invite: (c) => { const k = c.t.volume.survivant; return moi(c)?.out != null ? k.blow : k.pull; },
  bouton: (c) => { const k = c.t.volume.survivant; return moi(c)?.out != null ? k.aid : ou(c.d?.ink) !== null ? k.throw : k.jump; },
  jauge: (c) => { const w = c.head.world as SurvivantView, k = c.t.volume.survivant; return { part: w.left / Math.max(1, w.agents.length), label: k.left, texte: k.standing(w.left), couleur: "#6b2fa0" }; },
  dire: (x, c) => { const k = c.t.volume.survivant; switch (x.sorte) { case "saute": return k.landed[x.n ?? 0]; case "cape": return k.cape; case "para": return k.saved; case "tache2": return k.stain(x.n ?? 0); case "chute": return k.fell(c.nom(x.qui ?? 0)); case "trouble": return k.inked(c.nom(x.qui ?? 0)); case "bulle": return k.bubble(c.nom(x.qui ?? 0)); case "resserre": return k.shrink; case "gong": return k.gong; case "dernier": return k.last(c.nom(x.qui ?? 0)); default: return undefined; } },
};
