import type { royaume } from "@p2/pedagogy/client";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const H = 3, CLOCHE = 3, TAMPONS = 4, monde = (c: Ecrit) => c.v.world as royaume.PariView;

/** Trois hauteurs où pendre la cloche, la cloche elle-même, trois tampons à frapper, puis le nom de chaque joueur. */
export const pari: ModeVolume = {
  geste: (c) => (monde(c).annonce ? "glisser" : "tendre"), sonGeste: "pose",
  points: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.pari, mise = num(c.d?.mise) ?? 1, dit = num(c.d?.dit);
    return [
      ...Array.from({ length: H }, (_, k) => ({ nom: "", long: t.hang(a.bidN(k + 1, w.taille)), ouvert: w.annonce && k < w.taille, zone: true, choix: w.annonce && k < w.taille ? { dit: k + 1, mise } : null })),
      { nom: "", long: t.bell, ouvert: false, zone: true, choix: w.annonce && dit !== null ? { dit, mise } : null },
      ...w.sujets.map((s, k) => ({ nom: w.annonce ? "" : c.sujet(s.subject), long: `${c.lecon(s)}. ${a.levels[k]}, ${a.bold(k)}`, ouvert: !w.annonce, zone: true, choix: w.annonce ? null : { t: k } })),
      ...c.v.seats.map((s) => { const x = w.joueurs[s.i]!; return { nom: `${c.nom(s.i)} ${x.pts}`, long: `${c.nom(s.i)}, ${x.dit === null ? "" : `${a.bidN(x.faits, x.dit)}, `}${a.gain(x.pts)}`, ouvert: false, zone: true, choix: null }; }),
    ];
  },
  glisse: (at, de, c) => (monde(c).annonce ? (at < H && de === CLOCHE ? { dit: at + 1, mise: num(c.d?.mise) ?? 1 } : null) : at >= TAMPONS && at < TAMPONS + 3 ? { t: at - TAMPONS } : null), pose: (c) => monde(c).annonce,
  choisi: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.pari, me = c.v.me === null ? null : w.joueurs[c.v.me]!;
    if (w.annonce) { const dit = num(c.d?.dit), mise = num(c.d?.mise) ?? 1; return dit === null ? { titre: a.bid } : { titre: t.call(dit, w.taille), sous: a.worth(w.valeurs[dit]! * mise) }; }
    const k = num(c.d?.t), ou = me?.dit ? a.stand(me.dit, me.faits) : a.noBid; return k === null ? { titre: t.pad, note: ou } : { titre: c.lecon(w.sujets[k]!), sous: `${a.levels[k]![0]!.toUpperCase()}${a.levels[k]!.slice(1)}, ${a.bold(k)}`, note: ou };
  },
  planche: (c, touche) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.pari, mise = num(c.d?.mise) ?? 1, dit = num(c.d?.dit); if (!w.annonce) return null;
    const va = (n: number) => touche({ ...(dit === null ? {} : { dit }), mise: n });
    return <div className="pari-mise" role="group" aria-label={a.stake}><button type="button" aria-label={t.less} disabled={mise <= 1} onClick={() => va(mise - 1)}>−</button><p aria-live="polite"><b>{a.stakeN(mise)}</b><small>{a.reserve(w.reserve - mise)}</small></p><button type="button" aria-label={t.more} disabled={mise >= w.maxMise} onClick={() => va(mise + 1)}>+</button></div>;
  },
  invite: (c) => { const t = c.r.volume.pari; return monde(c).annonce ? t.drag : c.souris ? t.mouse : t.swing; }, bouton: (c) => (monde(c).annonce ? c.r.volume.pari.ring : c.r.volume.pari.hit),
  dire: (x, c) => { const t = c.r.volume.pari, a = c.r.act, n = x.n ?? 1; return x.sorte === "annonce" ? a.bidN(n, monde(c).taille) : x.sorte === "monte" ? t.up(n) : x.sorte === "cloche" ? t.rings(n) : x.sorte === "deplus" ? t.plus(n) : x.sorte === "manquee" ? t.under : undefined; },
};
