import type { royaume } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as royaume.InverseView;
/** Les quatre poignées de la scène, redessinées à plat : pompon, anneau, clé, étoile. */
const DESSIN = ["M12 2.5a5 5 0 0 1 4.3 7.600L18.500 21h-13l2.200-10.900A5 5 0 0 1 12 2.500Z", "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4.700a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600Z", "M12 2a4.700 4.700 0 0 1 1.700 9.100v1.700h4v3.100h-4v1.400h3v3.100h-3V22h-3.400V11.100A4.700 4.700 0 0 1 12 2Zm0 2.900a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600Z", "m12 2 2.900 6.600 7.100.7-5.400 4.700 1.600 7L12 17.300 5.800 21l1.600-7L2 9.300l7.100-.7L12 2Z"], TEINTE = ["#e8447f", "#00807c", "#d99a00", "#e8641b"];
const Poignee = ({ k }: { k: number }) => <svg viewBox="0 0 24 24" aria-hidden><path d={DESSIN[k]} fill={TEINTE[k]} fillRule="evenodd" stroke="#1f0d3d" strokeWidth="1.300" strokeLinejoin="round" /></svg>;

/** Une poignée par question, puis le nom de chaque joueur et ce qui lui reste à descendre. */
export const inverse: ModeVolume = {
  geste: "tendre", sonGeste: "bois",
  points: (c) => { const w = monde(c); return [...w.carte.questions.map((q, k) => ({ nom: "", long: q, ouvert: true, zone: true, choix: { q: k } })), ...c.v.seats.map((s) => ({ nom: `${c.nom(s.i)} ${w.h[s.i]}`, long: `${c.nom(s.i)}, ${c.r.act.height(w.h[s.i]!)}`, ouvert: false, zone: true, choix: null }))]; },
  choisi: (c) => { const q = num(c.d?.q); return q === null ? null : { titre: monde(c).carte.questions[q]! }; }, tout: true,
  planche: (c, touche) => { const w = monde(c).carte, q = num(c.d?.q); return <div role="group" aria-label={c.r.act.which} className="inverse-questions" data-n={w.questions.length}>{w.questions.map((x, k) => <button key={k} type="button" aria-pressed={q === k} className={x.length > 60 ? "long" : undefined} onClick={() => touche({ q: k })}><Poignee k={k} /><span><MathText>{x}</MathText></span></button>)}</div>; },
  affiche: (c) => { const w = monde(c).carte; return <div className="inverse-reponse"><p><small>{c.r.act.answerIs}</small> <b><MathText>{w.reponse}</MathText></b></p>{w.ask ? <p className="ask"><MathText>{w.ask}</MathText></p> : null}</div>; },
  invite: (c) => (c.souris ? c.r.volume.inverse.mouse : c.r.volume.inverse.pull), bouton: (c) => c.r.volume.inverse.go,
  dire: (x, c) => { const t = c.r.volume.inverse; return x.sorte === "bonne" ? (x.qui ? t.right : t.was) : x.sorte === "crans" || x.sorte === "cran" ? t.down(x.n ?? 1) : x.sorte === "sol" ? t.ground : x.sorte === "sien" ? t.theirs(c.nom(x.qui ?? 0)) : undefined; },
};
