import type { EcritView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as EcritView, equipe = (c: Ecrit) => Math.floor((c.v.me ?? 0) / 3);
/** Mes équipiers, dans l'ordre des places de la scène. */
const autres = (c: Ecrit) => c.v.seats.filter((s) => Math.floor(s.i / 3) === equipe(c) && s.i !== c.v.me).sort((a, b) => a.i - b.i);
export const examen: ModeVolume = {
  geste: (c) => (monde(c).phase === "feuille" ? "frotter" : "maintenir"), sonGeste: "pose",
  points: (c) => {
    const w = monde(c), k = c.t.volume.examen, a = c.t.act, mine = w.teams[equipe(c)]!; if (w.phase === "vote") return [{ nom: a.yes, long: `${a.yes}. ${a.yesHint(mine.points)}`, ouvert: true, choix: { accepte: true } }, { nom: a.no, long: `${a.no}. ${a.noHint}`, ouvert: true, choix: { accepte: false } }];
    if (w.phase === "dixieme") return [{ nom: a.tenth, long: `${a.tenth}, ${c.lecon(w.tenth)}`, ouvert: true, choix: { dixieme: true } }];
    return [...w.sheet.map((q, i) => { const prise = mine.done[i] !== null, amis = c.v.picks.filter((x) => (x.choice as { q?: number } | null)?.q === i).length; return { nom: prise ? "" : c.sujet(q.subject), long: k.sheet(i + 1, c.lecon(q), prise ? a.taken : q.value === null ? a.hidden : a.worth(q.value)) + (amis ? c.t.volume.allies(amis) : ""), ouvert: !prise, amis, choix: { q: i } }; }), ...autres(c).map((s) => ({ nom: s.short, long: `${a.whisper} ${s.short}`, ouvert: true, choix: { souffle: s.i } }))];
  },
  choisi: (c) => {
    const w = monde(c), a = c.t.act, d = c.d, pts = w.teams[equipe(c)]!.points; if (w.phase === "vote") return typeof d?.accepte === "boolean" ? { titre: d.accepte ? a.yes : a.no, note: d.accepte ? a.yesHint(pts) : a.noHint } : null; if (w.phase === "dixieme") return { titre: w.tenth.topic, sous: c.v.subjects[w.tenth.subject] ?? w.tenth.subject, note: a.together };
    const q = typeof d?.q === "number" ? w.sheet[d.q] : null; if (q) return { titre: q.topic, sous: c.v.subjects[q.subject] ?? q.subject, note: q.value === null ? a.hidden : a.worth(q.value) }; return typeof d?.souffle === "number" ? { titre: `${a.whisper} ${c.nom(d.souffle)}`, note: a.whisperHint } : null;
  },
  appel: (c) => (monde(c).phase === "vote" ? c.t.act.vote : c.t.volume.examen.pick), invite: (c) => { const k = c.t.volume.examen, w = monde(c); return w.phase === "vote" ? c.lecon(w.tenth) : c.souris ? k.hintMouse : k.hint; }, bouton: (c) => { const k = c.t.volume.examen, w = monde(c); return w.phase === "vote" ? k.vote : w.phase === "dixieme" ? k.tenth : typeof c.d?.souffle === "number" ? k.whisper : k.go; },
  dire: (a, c) => { const k = c.t.volume.examen; return a.sorte === "points" ? `+${a.n ?? 1}` : a.sorte === "moitie-sauvee" ? k.saved(a.n ?? 1) : a.sorte === "surpris" ? k.caught : a.sorte === "double" ? k.doubled(a.n ?? 0) : a.sorte === "moitie" ? k.halved(a.n ?? 0) : a.sorte === "accepte" ? c.t.act.yes : a.sorte === "refuse" ? c.t.act.no : undefined; },
};
