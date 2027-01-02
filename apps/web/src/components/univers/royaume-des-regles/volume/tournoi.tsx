import { Bande } from "../../volume/ecran";
import { camps } from "../../furtif/volume/camps";
import { cible } from "../../furtif/volume/cible";
import { classes } from "../../furtif/volume/classes";
import type { Ecrit as EcritFurtif, ModeVolume as ModeFurtif } from "../../furtif/volume/modes";
import type { royaume } from "@p2/pedagogy/client";
import type { DitFurtif } from "@p2/game/src/furtive-3d/types";
import { TOURNOI, epreuveDe } from "../choix";
import { nomDuJeu } from "../recit";
import type { Ecrit, ModeVolume } from "./modes";

/** Les trois jeux que La Classe Furtive prête au tournoi. */
const PRETES: Record<string, ModeFurtif> = { "la-cible": cible, "classe-contre-classe": classes, "les-deux-camps": camps };
const enFurtif = (c: Ecrit): EcritFurtif => ({ ...c, t: c.f, lang: c.r.lang });
/** Un jeu prêté, écrit sur les planches du Royaume : mêmes points, même geste, mêmes mots. */
const adapte = (m: ModeFurtif): ModeVolume => ({
  geste: (c) => (typeof m.geste === "function" ? m.geste(enFurtif(c)) : m.geste), points: (c) => m.points(enFurtif(c)), choisi: (c) => m.choisi(enFurtif(c)), invite: (c) => m.invite?.(enFurtif(c)) ?? "", bouton: (c) => m.bouton(enFurtif(c)),
  glisse: (at, de, c) => { const direct = () => m.points(enFurtif(c))[at]?.choix ?? null; return m.glisse ? (m.glisse(at, de, enFurtif(c)) ?? (de === null ? direct() : null)) : direct(); },
  planche: (c, touche) => { const l = m.ordres?.(enFurtif(c)) ?? []; return l.length ? <div className="tuiles" role="group">{l.map((o) => <button key={o.key} type="button" aria-pressed={o.on} disabled={o.off} onClick={() => touche(o.on ? null : o.choix)}>{o.label}{o.note ? <small>{o.note}</small> : null}</button>)}</div> : null; },
  tete: (c, perte) => { const x = enFurtif(c), j = m.jauge?.(x, perte), titre = m.titre?.(x), plus = m.detail?.(x); return <>{titre && titre !== c.v.modeName ? <p className="text-sm leading-tight font-bold">{titre}{j?.texte ? ` ${j.texte}` : ""}</p> : null}{j ? <Bande part={j.part} label={j.label} couleur={j.couleur ?? "var(--v-accent)"} /> : null}{plus ? <div className="mt-0.5 flex flex-wrap gap-x-3 text-sm leading-tight font-bold">{plus}</div> : null}</>; },
  dire: (a, c) => { const s = a.sorte as string, k = c.f.volume; return m.dire?.({ ...a, sorte: s as DitFurtif }, enFurtif(c)) ?? (s === "degats" || s === "mien" ? `−${a.n ?? 0}` : s === "groupe" ? k.group(a.n ?? 2) : s === "abri" ? k.back : undefined); },
});
/** La partie vue depuis son épreuve ; hors du tournoi, rien ne change. */
export const ici = (c: Ecrit): Ecrit => ({ ...c, v: epreuveDe(c.v), head: epreuveDe(c.head) });

/**
 * Le Grand tournoi : l'écran de l'épreuve en cours, tel quel. Pendant un récit, `head` est encore la partie d'avant : ce qui
 * surgit se lit avec les mots de l'épreuve qui finit, pas avec ceux de la suivante.
 */
export const tournoi = (jeux: Partial<Record<string, ModeVolume>>): ModeVolume => {
  const de = (c: Ecrit): ModeVolume => (PRETES[c.v.mode] ? adapte(PRETES[c.v.mode]!) : jeux[c.v.mode]!), par = <T,>(c: Ecrit, f: (m: ModeVolume, x: Ecrit) => T): T => { const x = ici(c); return f(de(x), x); };
  return {
    geste: (c) => par(c, (m, x) => (typeof m.geste === "function" ? m.geste(x) : m.geste)), points: (c) => par(c, (m, x) => m.points(x)), choisi: (c) => par(c, (m, x) => m.choisi(x)), invite: (c) => par(c, (m, x) => m.invite?.(x) ?? ""), bouton: (c) => par(c, (m, x) => m.bouton(x)),
    glisse: (at, d, c) => par(c, (m, x) => (m.glisse ? m.glisse(at, d, x) : (m.points(x)[at]?.choix ?? null))), pose: (c) => par(c, (m, x) => (typeof m.pose === "function" ? m.pose(x) : !!m.pose)), affiche: (c) => par(c, (m, x) => m.affiche?.(x) ?? null), planche: (c, t) => par(c, (m, x) => m.planche?.(x, t) ?? null), tout: (c) => par(c, (m, x) => (typeof m.tout === "function" ? m.tout(x) : !!m.tout)), tete: (c, n) => par({ ...c, v: c.head }, (m, x) => m.tete?.(x, n) ?? null), carnet: (c) => par(c, (m, x) => m.carnet?.(x) ?? null),
    dire: (a, c) => {
      const t = c.r.volume.tournoi, w = c.v.world as royaume.TournoiView, n = a.n ?? 0, moi = a.qui === c.v.me;
      if (a.sorte === "couronnes") return t.gets(c.nom(a.qui ?? 0), n); if (a.sorte === "sacre") return moi ? t.mine : t.theirs(c.nom(a.qui ?? 0)); if (a.sorte === "epreuve") { const x = w.tirage[n - 1]; return `${c.r.act.game(n)}${x ? `${c.r.colon}${nomDuJeu(c.r, x)}` : ""}`; }
      const meme = c.head.world && (c.head.world as royaume.TournoiView).k === w.k; return par(meme ? c : { ...c, v: c.head }, (m, x) => m.dire?.(a, x));
    },
  };
};
export { TOURNOI };
