import type { royaume } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as royaume.ContratView, vaut = (w: royaume.ContratView, x: string) => w.clauses.some((k) => k.c === x && !k.rayee);
/** Ce que rapporte une question simple, puis une dure, sous les clauses qui restent. */
const gains = (w: royaume.ContratView): [number, number] => [w.valeurs[0], vaut(w, "sobre") ? w.valeurs[0] : w.valeurs[1] + (vaut(w, "ardu") ? 2 : 0)];
const peutRayer = (c: Ecrit) => { const w = monde(c); return w.ratures > 0 && w.lui !== null && (c.v.variant === "aveugle" || w.clauses.some((x) => x.de !== w.mine)); };

/** Trois clauses ou trois registres, signer, rayer, puis le nom et les points de chacun. */
export const contrat: ModeVolume = {
  geste: "maintenir", sonGeste: "encre",
  points: (c) => {
    const w = monde(c), a = c.r.act, dur = c.d?.dur === true, signer = w.phase === "signer";
    return [
      ...[0, 1, 2].map((k) => { const o = w.offres[k]; return w.phase === "proposer" && o ? { nom: c.r.clauses[o]![0], long: `${c.r.clauses[o]![0]}. ${c.r.clauses[o]![1]}`, ouvert: true, zone: true, choix: { clause: o } } : w.phase === "duel" ? { nom: c.sujet(w.sujets[k]!.subject), long: c.lecon(w.sujets[k]!), ouvert: true, zone: true, choix: { t: k, dur } } : { nom: "", long: "", ouvert: false, zone: true, choix: null }; }),
      { nom: signer ? a.sign : "", long: signer ? `${a.sign}. ${a.signHint}` : "", ouvert: signer, zone: true, choix: signer ? { signe: true } : null },
      { nom: signer ? a.strike : "", long: signer ? `${a.strike}. ${a.strikeHint(w.ratures)}` : "", ouvert: signer && peutRayer(c), zone: true, choix: signer && peutRayer(c) ? { signe: false } : null },
      ...c.v.seats.map((s) => ({ nom: `${c.nom(s.i)} ${w.pts[s.i]}`, long: `${c.nom(s.i)}, ${a.gain(w.pts[s.i]!)}`, ouvert: false, zone: true, choix: null })),
    ];
  },
  choisi: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.contrat;
    if (w.phase === "proposer") { const x = c.d?.clause as string | undefined; return x ? { titre: c.r.clauses[x]![0], sous: undefined, note: c.r.clauses[x]![1] } : { titre: a.clause, note: w.lui === null ? a.noFoe : a.clauseHint }; }
    if (w.phase === "signer") return typeof c.d?.signe === "boolean" ? (c.d.signe ? { titre: a.sign, note: a.signHint } : { titre: a.strike, note: a.strikeHint(w.ratures) }) : { titre: t.ready, note: c.v.variant === "aveugle" ? a.hidden : w.clauses.some((x) => x.de !== w.mine) || w.lui === null ? undefined : a.nothing };
    const k = num(c.d?.t); return k === null ? { titre: a.subject } : { titre: c.lecon(w.sujets[k]!) };
  },
  planche: (c, touche) => { const w = monde(c), a = c.r.act, dur = c.d?.dur === true, g = gains(w); return w.phase === "duel" ? <div className="deux-tuiles" role="group" aria-label={a.level}>{[a.soft, a.hard].map((x, k) => <button key={k} type="button" aria-pressed={dur === !!k} onClick={() => touche({ ...c.d, dur: !!k })}>{x}<small>{a.gain(g[k]!)}</small></button>)}</div> : null; },
  /** Les clauses du contrat, lisibles, sous le parchemin : chacun sait ce qui compte. */
  affiche: (c) => { const w = monde(c); return w.clauses.length ? <ul className="contrat-clauses">{w.clauses.map((x) => <li key={x.c} data-de={x.de} className={cn(x.rayee && "rayee")}><b>{c.r.clauses[x.c]![0]}</b><span>{x.rayee ? c.r.act.struck : c.r.clauses[x.c]![1]}</span></li>)}</ul> : null; },
  invite: (c) => (c.souris ? c.r.volume.contrat.mouse : c.r.volume.contrat.hold), bouton: (c) => (monde(c).phase === "signer" ? (c.d?.signe === false ? c.r.act.strike : c.r.act.sign) : monde(c).phase === "proposer" ? c.r.volume.contrat.propose : c.r.volume.contrat.seal),
  dire: (x, c) => { const t = c.r.volume.contrat; return x.sorte === "propose" ? t.wrote(c.nom(x.qui ?? 0)) : x.sorte === "raye" ? t.struck : x.sorte === "signe" ? t.signed : x.sorte === "poids" ? c.r.act.gain(x.n ?? 1) : undefined; },
};
