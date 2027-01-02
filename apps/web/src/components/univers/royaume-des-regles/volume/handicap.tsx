import { royaume } from "@p2/pedagogy/client";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as royaume.HandicapView;
/** Qui mène doit une charge ; dans la variante Honneur, chacun peut en prendre une. */
const mene = (c: Ecrit) => c.v.me !== null && monde(c).tete.includes(c.v.me), libre = (c: Ecrit) => c.v.variant === "honneur";
const charge = (c: Ecrit) => (typeof c.d?.charge === "string" && monde(c).offres.includes(c.d.charge as royaume.Charge) ? (c.d.charge as royaume.Charge) : null);
const pas = (c: Ecrit) => num(c.d?.a) ?? 0;

/** Trois anneaux à décrocher, un par matière, puis le nom de chaque coureur. */
export const handicap: ModeVolume = {
  geste: "tendre", sonGeste: "glisse",
  points: (c) => {
    const w = monde(c), a = c.r.act, q = charge(c), brume = q === "brouillard";
    return [
      ...w.sujets.map((s, k) => { const ouvert = !brume || k === w.impose; return { nom: ouvert ? c.sujet(s.subject) : "", long: `${c.lecon(s)}. ${a.steps(royaume.PAS[pas(c)]!)}, ${a.levels[pas(c)]}`, ouvert, zone: true, choix: ouvert ? { t: k, a: pas(c), ...(q ? { charge: q } : {}) } : null }; }),
      ...c.v.seats.map((s) => { const x = w.coureurs[s.i]!; return { nom: `${c.nom(s.i)} ${x.at + x.panache}`, long: `${c.nom(s.i)}, ${a.at(x.at, w.piste)}, ${a.panache(x.panache)}${w.tete.includes(s.i) ? `, ${a.leader}` : ""}`, ouvert: false, zone: true, choix: null }; }),
    ];
  },
  choisi: (c) => { const w = monde(c), a = c.r.act, t = c.r.volume.handicap, q = charge(c), k = num(c.d?.t), note = q ? (q === "brouillard" ? a.imposed(c.sujet(w.sujets[w.impose]!.subject)) : c.r.charges[q]![1]) : mene(c) ? a.loadLead : undefined; return k === null ? { titre: t.ring, note } : { titre: c.lecon(w.sujets[k]!), note }; },
  planche: (c, touche) => {
    const w = monde(c), a = c.r.act, q = charge(c), d = c.d ?? {}, due = mene(c), { charge: _, ...sans } = d, prend = (x: royaume.Charge) => touche({ ...d, charge: x, ...(x === "brouillard" ? { t: w.impose } : {}) });
    return <>
      {due || libre(c) ? <div className="tuiles" role="group" aria-label={due ? a.load : a.loadFree}>{w.offres.map((x) => <button key={x} type="button" aria-pressed={q === x} onClick={() => prend(x)}>{c.r.charges[x]![0]}</button>)}{due ? null : <button type="button" aria-pressed={q === null} onClick={() => touche(sans)}>{a.noLoad}</button>}</div> : null}
      <div className="tuiles" role="group" aria-label={a.pace}>{royaume.PAS.map((n, k) => <button key={n} type="button" aria-pressed={pas(c) === k} onClick={() => touche({ ...d, a: k })}>{c.r.allures[k]}<small>{a.steps(n)}</small><small>{a.levels[k]}</small></button>)}</div>
    </>;
  },
  invite: (c) => (mene(c) && !charge(c) ? c.r.volume.handicap.due : c.souris ? c.r.volume.handicap.mouse : c.r.volume.handicap.pull), bouton: (c) => c.r.volume.handicap.go,
  dire: (x, c) => { const t = c.r.volume.handicap; return x.sorte === "cases" ? t.run(x.n ?? 1) : x.sorte === "panache" ? t.plume(x.n ?? 2) : undefined; },
};
