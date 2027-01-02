import type { SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { DitSelection } from "@p2/game/src/selection-3d/types";
import { dit } from "@/i18n/univers-selection-volume";
import type { Draft } from "../choices";
import type { Ecrit, ModeVolume, PointJoue, Rang } from "./modes";

/** Une chose à faire, écrite une seule fois : elle donne le point sur le terrain, et les mots du choix. */
export type Option = { /** Étiquette posée sur le terrain. */ nom: string; titre: string; sous?: string; note?: string; on: boolean; choix: Draft; off?: boolean } & Pick<PointJoue, "discret" | "zone" | "depot">;
type Plan = {
  geste: SorteGeste | ((c: Ecrit) => SorteGeste); /** Ce qui change les mots de l'écran : le rôle, la phase. */ cle?(c: Ecrit): string; options(c: Ecrit): Option[]; rangs?(c: Ecrit): Rang[]; /** Ce qui se dit en plus du choix, ou sans choix. */ rappel?(c: Ecrit): string | undefined;
  joue?: ModeVolume["joue"]; colonnes?: number; /** Un mot propre à ce mode ; `undefined` : le mot commun. */ dire?(a: { sorte: DitSelection; n?: number; qui?: number }, c: Ecrit): string | undefined; /** Choix réglé d'avance, sans point sur le terrain. */ seul?(c: Ecrit): { titre: string; sous?: string; note?: string } | null;
};
/** Un mode à partir de ses options, dans l'ordre des points de la scène. */
export function mode(p: Plan): ModeVolume {
  const mots = (c: Ecrit) => { const m = c.v.mode, k = p.cle?.(c), j = c.t.volume.jeu; return (k ? j[`${m}/${k}`] : undefined) ?? j[m]!; }, vise = (c: Ecrit) => { const i = p.options(c).findIndex((o) => o.on); return i < 0 ? null : i; };
  return {
    geste: p.geste, sonGeste: "monte", vise, colonnes: p.colonnes, joue: p.joue, rangs: p.rangs, titre: (c) => mots(c)[0], invite: (c) => mots(c)[1], bouton: (c) => mots(c)[2], rappel: p.rappel,
    points: (c) => p.options(c).map(({ nom, titre, sous, note, off, choix, discret, zone, depot }) => ({ nom, long: [titre, sous, note].filter(Boolean).join(". "), ouvert: !off, choix, discret, zone, depot })),
    choisi: (c) => { const o = p.options(c).find((x) => x.on); return o ? { titre: o.titre, sous: o.sous, note: o.note } : p.seul?.(c) ?? null; },
    dire: (a, c) => p.dire?.(a, c) ?? dit(c.t.volume, c.v.mode, a.sorte, a.n),
  };
}
export const est = (c: Ecrit, k: string, x: unknown) => c.d?.[k] === x;
export const joint = (...l: (string | undefined | false | null)[]) => l.filter(Boolean).join(" ");
/** Au-delà de trois personnes, l'image ne les montre pas toutes : une bande les nomme. */
export const bande = (c: Ecrit, titre: string, l: number[], petit: (i: number) => string | undefined, cle: string): Rang[] => (l.length < 4 ? [] : [{ key: "gens", titre, gens: true, liste: l.map((i) => ({ key: String(i), qui: i, label: c.nom(i), petit: petit(i), long: joint(c.nom(i), petit(i)), on: est(c, cle, i), choix: { [cle]: i } })) }]);
