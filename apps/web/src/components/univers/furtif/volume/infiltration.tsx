import type { InfiltrationView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as InfiltrationView, chaude = (w: InfiltrationView, r: number) => w.guards.some((g) => g.out === 0 && g.next === r);
const vers = (c: Ecrit, r: number) => { const w = monde(c), k = c.t.volume.infiltration, d = r - (w.at ?? r); return d === -1 ? k.left : d === 1 ? k.right : d === -w.w ? k.up : d === w.w ? k.down : ""; };
/** Ordre de la scène : chaque salle du plan, chaque gardien, puis soi. */
export const infiltration: ModeVolume = {
  geste: "lancer", sonGeste: "pas",
  points: (c) => {
    const w = monde(c), a = c.t.act, n = w.w * w.h; return [
      ...Array.from({ length: n }, (_, r) => ({ nom: w.exits.includes(r) ? c.sujet(w.rooms[r]!.subject) : "", long: [`${a.step} ${vers(c, r)}`.trim(), c.lecon(w.rooms[r]!), chaude(w, r) ? a.danger : ""].filter(Boolean).join(", "), ouvert: w.exits.includes(r), alerte: chaude(w, r), zone: true, choix: { to: r } })),
      ...w.guards.map((g, i) => ({ nom: "", long: `${a.decoy}, ${a.guard(i + 1)}`, ouvert: w.decoys > 0 && g.out === 0, discret: true, choix: { decoy: i } })),
      { nom: "", long: a.hide, ouvert: traque(w), discret: true, choix: { hide: true } }];
  },
  choisi: (c) => { const w = monde(c), a = c.t.act, d = c.d; if (!d) return null; if (d.hide) return { titre: a.hide, note: a.hideHint }; if (typeof d.decoy === "number") return { titre: a.decoy, sous: a.guard(d.decoy + 1), note: a.decoyHint(w.decoys) }; if (typeof d.to !== "number") return null; const to = d.to, ferme = w.doors.some((x) => x.locked && ((x.a === w.at && x.b === to) || (x.b === w.at && x.a === to))); return { titre: `${a.step} ${vers(c, to)}`.trim(), sous: c.lecon(w.rooms[to]!), note: [ferme ? a.lockedDoor : "", chaude(w, to) ? a.danger : ""].filter(Boolean).join(" ") || undefined }; },
  invite: (c) => (c.souris ? c.t.volume.infiltration.mouse : c.t.volume.infiltration.flick),
  ordres: (c) => { const w = monde(c), a = c.t.act, l = w.guards.flatMap((g, i) => (g.out === 0 ? [i] : [])); return [...(traque(w) ? [{ key: "cache", label: a.hide, on: !!c.d?.hide, ton: "aide" as const, choix: { hide: true } }] : []), ...(w.decoys ? l.map((i) => ({ key: `g${i}`, label: a.decoy, note: l.length > 1 ? a.guard(i + 1) : undefined, on: c.d?.decoy === i, ton: "secret" as const, choix: { decoy: i } })) : [])]; },
  bouton: (c) => (c.d?.hide ? c.t.act.hide : typeof c.d?.decoy === "number" ? c.t.act.decoy : c.t.act.step),
  jauge: (c) => { const w = c.head.world as InfiltrationView, k = c.t.volume.infiltration; return { part: w.alert / w.alertMax, label: k.alert, texte: `${w.alert}/${w.alertMax}`, couleur: "#e4361f" }; },
  detail: (c) => { const w = monde(c), k = c.t.volume.infiltration; return <><span>{w.carrier === null ? k.find : w.carrier === c.v.me ? k.out : k.carries(c.nom(w.carrier))}</span><span>{k.clues(w.clues.filter((x) => x.by !== null).length, w.clues.length)}</span></>; },
  dire: (x, c) => { const k = c.t.volume.infiltration; switch (x.sorte) { case "clic": return k.click; case "indice": return k.clue; case "dossier": return k.file; case "question": return "?"; case "cache": return k.hidden; case "repere": return "!"; case "alerte": return `${k.alert} ${x.n ?? 1}`; case "aube": return k.dawn; case "bruit": return c.nom(x.qui ?? 0); default: return undefined; } },
};
/** On ne se cache que s'il y a quelque chose à fuir : la même règle que sur le serveur. */
function traque(w: InfiltrationView) { return w.alert > 0 || w.guards.some((g) => g.at === w.at || g.next === w.at); }
