import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { BLANK, CITY, ENVELOPE, EXHIBIT_ART, GAVEL, LAMP, LOOT_ART, MEDAL, PLACE_ART, STAMP, THING_ART, TRAIT_ICON, WITNESS } from "@p2/game/src/bureau-des-ombres/decor";
import { INK as I, at, cutline, dot, inner, p, slats, svg } from "@p2/game/src/bureau-des-ombres/encre";
import { detectiveBody, detectiveSvg, minuitBody, suspectBody, suspectSvg, virguleBody } from "@p2/game/src/bureau-des-ombres/gens";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) { return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />; }
export const Detective = ({ look, team, className }: { look: Look; team?: number; className?: string }) => <Art svg={detectiveSvg(look, team)} className={className} />;
export const Suspect = ({ who, t, className }: { who: number; t: readonly number[]; className?: string }) => <Art svg={suspectSvg(who, t)} className={className} />;
export const TraitIcon = ({ t, v, className }: { t: number; v: number; className?: string }) => <Art svg={svg(44, 44, TRAIT_ICON[t]![v]!)} className={className} />;
export const Exhibit = ({ i, className }: { i: number; className?: string }) => <Art svg={svg(60, 60, EXHIBIT_ART[i]!)} className={className} />;
export const Loot = ({ i, className }: { i: number; className?: string }) => <Art svg={svg(60, 60, LOOT_ART[i]!)} className={className} />;
export const Medal = ({ on, className }: { on: boolean; className?: string }) => <Art svg={on ? MEDAL : BLANK} className={className} />;
export { LAMP, STAMP };
export const cover = (s: string) => s.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');

const W = 160, H = 120, bg = (c: string) => p(`M0 0H${W}V${H}H0Z`, c), light = (c: string, o: number) => slats(0, -8, W, H + 12, 6, c, 0.12, o);
/** Une vue par mode : la photo épinglée au mur, puis en tête du dossier. */
export const VIEW: Record<string, string> = {
  "la-liste-des-suspects": svg(W, H, bg(I.brouillard) + light(I.pale, 0.6) + at(-4, 34, suspectBody(3, [2, 2, 0, 2, 1]), { s: 0.62 }) + at(88, 34, suspectBody(4, [1, 1, 2, 0, 2]), { s: 0.62 }) + dot(80, 58, 40, I.lampe) + at(41, 18, suspectBody(0, [0, 0, 1, 1, 0]), { s: 0.72 }) + cutline("M8 44 52 104M52 44 8 104", 5, I.rouge) + cutline("M108 44 152 104M152 44 108 104", 5, I.rouge)),
  "le-criminel-cache": svg(W, H, bg(I.petrole) + light(I.brouillard, 0.16) + [[14, 12, 0, 1], [62, 20, 2, 2], [110, 10, 3, 0]].map(([x, y, t, v]) => p(`M${x} ${y}H${x! + 36}V${y! + 38}H${x}Z`, I.pale) + at(x! + 5, y! + 5, TRAIT_ICON[t!]![v!]!, { s: 0.6 })).join("") + cutline("M32 14 80 22 128 12", 2.4, I.rouge) + dot(32, 14, 4, I.rouge) + dot(80, 22, 4, I.rouge) + dot(128, 12, 4, I.rouge) + at(2, 64, detectiveBody({ hair: 1, hairColor: 1, skin: 1, eyes: 0, mark: 0, outfit: 0 }), { s: 0.56 }) + at(104, 64, detectiveBody({ hair: 6, hairColor: 5, skin: 2, eyes: 0, mark: 0, outfit: 1 }), { s: 0.56 }) + p("M50 120C52 96 62 88 72 86L70 66C70 54 92 54 92 66L90 86C100 88 110 96 112 120Z", I.noir) + dot(76, 70, 2.200, I.rouge) + dot(86, 70, 2.200, I.rouge)),
  "le-tribunal": svg(W, H, bg(I.ardoise) + p("M0 0H54L30 120H0Z", "#2f6a4f") + p("M160 0H106L130 120H160Z", I.sang) + light(I.pale, 0.12) + p("M30 84H130L138 120H22Z", I.noir) + cutline("M34 92H126", 2, I.brouillard) + at(38, 10, inner(GAVEL), { s: 0.98 })),
  "le-temoin-mystere": svg(W, H, bg(I.noir) + p("M20 8H140V100H20Z", I.brouillard) + p("M20 8H84L44 100H20Z", I.pale, 0.5) + at(34, 8, inner(WITNESS), { s: 0.46 }) + [40, 60, 80, 100, 120].map((x) => cutline(`M${x} 8V100`, 1.2, I.pale)).join("") + p("M12 100H148V108H12Z", I.brume) + p("M106 18H134V34H120L114 42 113 34H106Z", I.lampe) + dot(120, 30, 2, I.noir) + p("M118.500 20H121.500L121 27H119Z", I.noir)),
  "l-alibi-parfait": svg(W, H, bg(I.brume) + light(I.pale, 0.22) + p("M0 84C40 78 60 104 160 92V120H0Z", I.petrole) + at(8, 8, PLACE_ART[0]!, { s: 0.62 }) + at(98, 52, PLACE_ART[4]!, { s: 0.66 }) + at(102, 2, PLACE_ART[3]!, { s: 0.55 }) + cutline("M34 24 122 66", 3, I.rouge) + dot(34, 24, 5, I.rouge) + dot(122, 66, 5, I.rouge) + dot(66, 78, 25, I.noir) + dot(66, 78, 20, I.pale) + cutline("M66 78V64M66 78 77 83", 3, I.noir)),
  "la-guerre-des-detectives": svg(W, H, p("M0 0H92L68 120H0Z", I.sang) + p("M92 0H160V120H68Z", "#3a4a70") + light(I.pale, 0.13) + p("M92 0H98L74 120H68Z", I.lampe) + at(-6, 22, detectiveBody({ hair: 0, hairColor: 1, skin: 0, eyes: 0, mark: 0, outfit: 1 }, 0), { s: 0.88 }) + `<g transform="translate(166 22) scale(-0.88 0.88)">${detectiveBody({ hair: 4, hairColor: 3, skin: 3, eyes: 0, mark: 1, outfit: 3 }, 1)}</g>`),
};
/** Port-Brume depuis la fenêtre, avec Madame Minuit et le chat. */
export function introArt(i: number, look: Look): string {
  const w = 400, h = 300, room = p("M0 0H400V300H0Z", I.petrole) + slats(0, -20, 400, 330, 9, I.brouillard, 0.12, 0.2);
  // Port-Brume : la lune, le faisceau du phare, et une seule fenêtre où quelqu'un veille
  if (i === 0) return svg(w, h, at(-62, -6, inner(CITY), { s: 0.62 }) + p("M400 118 214 96 214 88 400 40Z", I.lampe, 0.16) + p("M142 300V88H160V66H226V88H244V300Z", I.noir) + p("M136 88H250V97H136Z", I.ardoise) + `<svg x="154" y="112" width="78" height="92" viewBox="0 0 78 92">${p("M0 0H78V92H0Z", I.lampe)}<g transform="translate(4 6) scale(0.62)">${minuitBody}</g>${p("M0 0H78V3H0ZM0 89H78V92H0Z", I.noir)}</svg>` + at(256, 218, virguleBody, { s: 0.72 }) + p("M0 288H400V300H0Z", I.noir));
  if (i === 1) return svg(w, h, room + dot(210, 120, 96, I.lampe) + at(116, 36, minuitBody, { s: 1.22 }) + at(296, 196, inner(LAMP), { s: 1.15 }) + p("M0 284H400V300H0Z", I.noir));
  if (i === 2) return svg(w, h, room + [[30, 40, 0], [150, 22, 5], [272, 48, 1]].map(([x, y, k]) => p(`M${x} ${y}H${x! + 96}V${y! + 104}H${x}Z`, I.pale) + at(x! + 12, y! + 12, k === 0 ? inner(ENVELOPE) : EXHIBIT_ART[k!]!, { s: k === 0 ? 1.1 : 1.2 })).join("") + cutline("M78 42 198 24 320 50", 3, I.rouge) + dot(78, 42, 6, I.rouge) + dot(198, 24, 6, I.rouge) + dot(320, 50, 6, I.rouge) + at(150, 176, THING_ART[2]!, { s: 1.8 }));
  return svg(w, h, room + dot(200, 156, 132, I.lampe) + at(76, 24, detectiveBody(look), { s: 2.48 }));
}
export const DAWN = svg(400, 300, p("M0 0H400V300H0Z", I.lampe) + slats(0, -20, 400, 330, 8, I.pale, 0.12, 1));
