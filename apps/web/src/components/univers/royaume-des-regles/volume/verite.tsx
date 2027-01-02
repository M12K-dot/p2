import type { royaume } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as royaume.VeriteView, K = [0, 1] as const;
/** Plus la phrase est longue, plus elle s'écrit petit : elle tient toujours au-dessus de sa porte. */
const taille = (x: string) => (x.length < 16 ? "court" : x.length < 44 ? "moyen" : "long");

/** Les deux portes, le cachet à jurer, puis le nom de chaque joueur. Les phrases s'écrivent au-dessus des portes. */
export const verite: ModeVolume = {
  geste: "maintenir", sonGeste: "bois",
  points: (c) => {
    const w = monde(c), t = c.r.volume.verite, a = c.r.act, porte = num(c.d?.porte), jure = !!c.d?.jure;
    return [
      ...K.map((k) => ({ nom: "", long: a.says(a.door[k]!, w.carte.portes[k]), ouvert: true, zone: true, discret: true, choix: { jure, porte: k } })),
      { nom: jure ? t.sworn : a.swear, long: `${jure ? t.unswear : a.swear}. ${a.swearHint}`, ouvert: true, zone: true, choix: { jure: !jure, ...(porte === null ? {} : { porte }) } },
      ...c.v.seats.map((s) => ({ nom: c.nom(s.i), long: c.nom(s.i), ouvert: false, zone: true, choix: null })),
    ];
  },
  glisse: (at, _de, c) => (at < 2 ? { jure: !!c.d?.jure, porte: at } : null),
  choisi: (c) => { const t = c.r.volume.verite, p = num(c.d?.porte), jure = !!c.d?.jure; return { titre: p === null ? t.ask : c.r.act.door[p]!, sous: p === null ? undefined : monde(c).carte.portes[p as 0 | 1], note: jure ? c.r.act.swearHint : p === null ? undefined : t.more }; },
  invite: (c) => (c.souris ? c.r.volume.verite.mouse : c.r.volume.verite.hold), bouton: (c) => (c.d?.jure ? c.r.volume.verite.pushSworn : c.r.volume.verite.push),
  /** L'affirmation, puis une phrase par porte, dans la couleur de la porte et juste au-dessus d'elle. */
  affiche: (c) => {
    const w = monde(c).carte, p = num(c.d?.porte);
    return <div className="verite-dits"><p className="dit-haut"><MathText>{w.ask}</MathText> <b><MathText>{w.dit}</MathText></b></p><div className="dit-portes" aria-hidden>{K.map((k) => <p key={k} data-k={k} data-vise={p === k ? "" : undefined} className={taille(w.portes[k])}><span><MathText>{w.portes[k]}</MathText></span></p>)}</div></div>;
  },
  dire: (x, c) => { const t = c.r.volume.verite, p = monde(c).passee; return x.sorte === "double" ? t.double : x.sorte === "salle" ? t.room(x.n ?? 1) : x.sorte === "sortie" ? t.out : x.sorte === "mur" ? t.wall : x.sorte === "clos" ? t.tie : x.sorte === "vrai" && p ? c.r.act.says(p.dit, p.vrai) : undefined; },
};
