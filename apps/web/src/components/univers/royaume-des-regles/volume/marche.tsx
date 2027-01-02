import type { royaume } from "@p2/pedagogy/client";
import { ETALS } from "@p2/game/src/royaume-des-regles/etals";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const TIRELIRE = 4, CAGEOTS = 5, SOURCE = 8, monde = (c: Ecrit) => c.v.world as royaume.MarcheView, bourse = (c: Ecrit) => (c.v.me === null ? 0 : monde(c).ecus[c.v.me]!);
/** Ce que dit une règle, avec la matière et la cagnotte de cette manche. */
const dit = (c: Ecrit, l: { x: string; t: number }) => { const w = monde(c); return c.r.etals[l.x]![1].replace("{t}", c.sujet(w.sujets[l.t]!.subject)).replace("{n}", String(w.valeurs[2])); };

/** Quatre règles à vendre, la tirelire, trois cageots, la bourse ou le panier, puis le nom et les écus de chacun. */
export const marche: ModeVolume = {
  geste: "glisser", sonGeste: "piece",
  points: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.marche, dur = c.d?.dur === true, ferme = { nom: "", long: "", ouvert: false, zone: true, choix: null };
    return [
      ...[0, 1, 2, 3].map((k) => { const l = w.etal[k]; if (!w.marche || !l) return ferme; const ok = l.prix <= bourse(c); return { nom: c.r.etals[l.x]![0], long: `${c.r.etals[l.x]![0]}, ${a.price(l.prix)}. ${dit(c, l)}`, ouvert: ok, zone: true, choix: ok ? { achat: k } : null }; }),
      w.marche ? { nom: t.keep, long: a.buyNone, ouvert: true, zone: true, choix: { achat: null } } : ferme,
      ...[0, 1, 2].map((k) => (w.marche ? ferme : { nom: c.sujet(w.sujets[k]!.subject), long: c.lecon(w.sujets[k]!), ouvert: true, zone: true, choix: { t: k, dur } })),
      { nom: w.marche ? a.price(bourse(c)) : "", long: w.marche ? a.purse(bourse(c)) : t.basket, ouvert: false, zone: true, choix: null },
      ...c.v.seats.map((s) => ({ nom: `${c.nom(s.i)} ${w.ecus[s.i]}`, long: `${c.nom(s.i)}, ${a.price(w.ecus[s.i]!)}`, ouvert: false, zone: true, choix: null })),
    ];
  },
  glisse: (at, de, c) => { const w = monde(c); if (de !== SOURCE) return null; if (w.marche) return at === TIRELIRE ? { achat: null } : at < TIRELIRE && w.etal[at] && w.etal[at]!.prix <= bourse(c) ? { achat: at } : null; return at >= CAGEOTS && at < SOURCE ? { t: at - CAGEOTS, dur: c.d?.dur === true } : null; },
  choisi: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.marche; if (w.marche) { if (!c.d || !("achat" in c.d)) return { titre: a.stall, note: a.purse(bourse(c)) }; const k = num(c.d.achat), l = k === null ? undefined : w.etal[k]; return l ? { titre: `${c.r.etals[l.x]![0]}, ${a.price(l.prix)}`, note: dit(c, l) } : { titre: a.buyNone, note: a.purse(bourse(c)) }; }
    const k = num(c.d?.t); return { titre: k === null ? t.crate : c.lecon(w.sujets[k]!) };
  },
  planche: (c, touche) => { const w = monde(c), a = c.r.act, dur = c.d?.dur === true; return w.marche ? null : <div className="deux-tuiles" role="group" aria-label={a.level}>{[a.soft, a.hard].map((x, k) => <button key={k} type="button" aria-pressed={dur === !!k} onClick={() => touche({ ...c.d, dur: !!k })}>{x}<small>{a.price(w.valeurs[k as 0 | 1])}</small></button>)}</div>; },
  /** Les règles vendues, en toutes lettres : elles valent pour tout le monde. */
  affiche: (c) => { const w = monde(c); return !w.marche && w.lois.length ? <ul className="contrat-clauses marche-lois">{w.lois.map((l) => <li key={l.x}><b>{c.r.etals[l.x]![0]}</b><span>{dit(c, l)}</span></li>)}</ul> : null; },
  invite: (c) => { const t = c.r.volume.marche; return monde(c).marche ? t.coin : t.drag; }, bouton: (c) => { const w = monde(c), t = c.r.volume.marche; return !w.marche ? t.fill : c.d && "achat" in c.d && c.d.achat === null ? t.keep : t.buy; },
  dire: (x, c) => { const t = c.r.volume.marche, n = x.n ?? 1; return x.sorte === "vendue" ? `${c.r.etals[ETALS[n] ?? "doux"]![0]} !` : x.sorte === "gain" || x.sorte === "gainLui" ? `+${n}` : x.sorte === "redevance" ? t.royalty(n) : undefined; },
};
