import type { ExamenView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as ExamenView, ou = (x: unknown) => (typeof x === "number" ? x : null);
/** Ordre de la scène : chaque partie de la copie, puis chaque élève, à qui l'on peut souffler. */
export const examen: ModeVolume = {
  geste: "frotter", sonGeste: "papier",
  points: (c) => {
    const w = monde(c), a = c.t.neuf.act; return [
      ...w.parts.map((p, k) => { const amis = c.v.picks.filter((q) => (q.choice as { part?: number } | null)?.part === k).length; return { nom: c.sujet(p.subject), long: [`${a.part} ${k + 1}`, c.lecon(p), p.full ? a.full : a.cells(p.cells, w.cells), amis ? c.t.volume.allies(amis) : ""].filter(Boolean).join(", "), ouvert: !p.full, vie: p.full ? undefined : p.cells / w.cells, amis, choix: { part: k } }; }),
      ...c.v.seats.map((s, i) => ({ nom: c.v.seats.length > 8 ? "" : s.short, long: [`${a.whisper} ${s.short}`, w.agents[i]!.boost ? a.boosted : ""].filter(Boolean).join(", "), ouvert: i !== c.v.me && !w.agents[i]!.boost, discret: true, choix: { help: i } })),
    ];
  },
  choisi: (c) => {
    const w = monde(c), a = c.t.neuf.act, d = c.d; if (!d) return null; const k = ou(d.part), q = ou(d.help); if (q !== null) return { titre: `${a.whisper} ${c.nom(q)}`, note: a.whisperHint }; if (k === null) return null; const p = w.parts[k]!, sait = c.v.me !== null && w.agents[c.v.me]?.knows === k;
    return { titre: `${a.part} ${k + 1}`, sous: c.lecon(p), note: p.cells >= w.cells ? a.reread : sait ? a.fillSure : a.fill };
  },
  invite: (c) => (c.souris ? c.t.volume.examen.mouse : c.t.volume.examen.rub),
  bouton: (c) => { const k = c.t.volume.examen, d = c.d; if (ou(d?.help) !== null) return k.whisper; const p = ou(d?.part), w = monde(c); return p !== null && w.parts[p]!.cells >= w.cells ? k.reread : k.write; },
  jauge: (c) => { const w = c.head.world as ExamenView, k = c.t.volume.examen; return { part: w.note / 20, label: c.t.neuf.hud.note, texte: k.mark(w.note, w.pass), couleur: w.note >= w.pass ? "#0c7a64" : "#c9250f" }; },
  detail: (c) => { const w = monde(c); return w.blank ? <span>{c.t.neuf.hud.blank(w.blank)}</span> : null; },
  dire: (x, c) => { const k = c.t.volume.examen; switch (x.sorte) { case "cases": return k.filled(x.n ?? 1); case "partie": return k.part; case "relu": return k.checked; case "souffle": return k.hint; case "change": return k.swapped; case "note": return `${x.n ?? 0}/20`; default: return undefined; } },
};
