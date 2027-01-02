import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { COACH, athlete, bust, type AthleteOptions } from "@p2/game/src/selection/athlete";
import { emblem, hoop, medal } from "@p2/game/src/selection/emblem";
import { BALL, BIB, C, HOTBALL, fill, inner, lanes, ledSvg, oval, put, stroke, svg, wordSvg } from "@p2/game/src/selection/piste";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />;
}
export const Bust = ({ look, team, ring, className }: { look: Look; team?: number; ring?: string; className?: string }) => <Art svg={bust(look, { bib: BIB[team ? 1 : 0], ring })} className={className} />;
/** Un joueur en pied. Avec son ego autour de lui, le cadre s'élargit pour ne pas couper les couloirs. */
export const Body = ({ look, className, ...o }: { look: Look; className?: string } & AthleteOptions) => { const s = athlete(look, o); return <Art svg={o.aura ? s.replace(/width="156" height="196" viewBox="0 0 156 196"/, 'width="236" height="256" viewBox="-40 -40 236 256"') : s} className={className} />; };
export const Coach = ({ className }: { className?: string }) => <Art svg={COACH} className={className} />;
export const Emblem = ({ mode, className }: { mode: string; className?: string }) => <Art svg={emblem(mode)} className={className} />;
export const Medal = ({ mode, className }: { mode: string; className?: string }) => <Art svg={medal(mode)} className={className} />;
export const Ball = ({ hot, className }: { hot?: boolean; className?: string }) => <Art svg={hot ? HOTBALL : BALL} className={className} />;
/** Réussite d'un mode : jusqu'à trois anneaux. `text` est lu à leur place. */
export const Hoops = ({ n, text, className }: { n: number; text: string; className?: string }) => <span className="inline-flex items-center gap-1"><span className="sr-only">{text}</span>{[1, 2, 3].map((k) => <Art key={k} svg={hoop(n >= k)} className={cn("w-5", className)} />)}</span>;
/** Chiffres à diodes. */
export const Led = ({ children, on, className }: { children: string; on?: string; className?: string }) => <span className={cn("inline-block", className)}><span className="sr-only">{children}</span><Art svg={ledSvg(children, on)} /></span>;

/** Mots peints en couloirs de piste, un par ligne si la place manque. Lus d'un seul tenant. */
export function Mots({ children, colors, className }: { children: string; colors?: readonly string[]; className?: string }) {
  return (
    <span className={cn("flex flex-wrap items-end gap-x-[0.38em] gap-y-[0.22em]", className)}>
      <span className="sr-only">{children}</span>
      {children.split(" ").map((w, i) => { const s = wordSvg(w, colors), [, W, H] = /width="([\d.]+)" height="([\d.]+)"/.exec(s)!; return <span key={i} aria-hidden className="block max-w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" style={{ width: `${((Number(W) * 0.92) / 100).toFixed(3)}em`, aspectRatio: `${W} / ${H}` }} dangerouslySetInnerHTML={{ __html: s }} />; })}
    </span>
  );
}
export const LIME = [C.chaux, C.nuit, C.chaux], FLUO = [C.citron, C.nuit, C.citron], CLAY = [C.chaux, C.terre, C.chaux], DARK = [C.nuit, C.citron, C.nuit];

const crater = (w: number, h: number, cx: number, cy: number, rx: number, ry: number) => fill(`M${-w} 0H${2 * w}V${h}H${-w}Z`, C.nuit) + [5, 4, 3, 2, 1].map((i) => fill(oval(cx, cy, rx + i * w * 0.09, ry + i * h * 0.075), i % 2 ? C.nuit2 : C.nuit)).join("") + fill(oval(cx, cy, rx, ry), C.terre) + [0.94, 0.88, 0.36, 0.3].map((k) => stroke(oval(cx, cy, rx * k, ry * k), C.chaux, 3)).join("");
const beams = (w: number, h: number, xs: number[]) => xs.map((x) => fill(`M${x} 14L${x - w * 0.1} ${h}H${x + w * 0.1}Z`, C.chaux, 0.06) + put(x, 14, fill("M-24 -9H24V10H-24Z", C.nuit3) + [-15, 0, 15].map((k) => fill(oval(k, 0, 6), C.chaux)).join(""))).join("");
const stand = (s: string, x: number, y: number, k: number) => put(x, y, inner(s), { s: k });
/** Le Cratère, vu du haut des gradins, avec le joueur au centre. Très large : un grand écran ne lui coupe pas la tête. */
export const craterArt = (look: Look) => svg(2200, 520, crater(1200, 520, 600, 400, 430, 130) + beams(1200, 520, [-410, -130, 150, 430, 770, 1050, 1330, 1610]) + stand(athlete(look, { pose: "bras", aura: 4 }), 460, 90, 1.8), { x: -500 });
/** Les quatre images de l'histoire. */
export function introArt(i: number, look: Look): string {
  const w = 600, h = 460, crew: Look[] = [{ hair: 1, hairColor: 1, skin: 1, eyes: 1, mark: 1, outfit: 0 }, { hair: 3, hairColor: 5, skin: 2, eyes: 0, mark: 0, outfit: 3 }, { hair: 5, hairColor: 2, skin: 3, eyes: 2, mark: 3, outfit: 2 }, { hair: 6, hairColor: 3, skin: 0, eyes: 1, mark: 2, outfit: 1 }];
  if (i === 0) return svg(w, h, fill("M0 0H600V460H0Z", C.nuit) + [0, 1, 2, 3].map((k) => stroke(oval(300, 40, 120 + k * 80, 60 + k * 52), C.nuit2, 14)).join("") + fill("M0 460V330L150 150 210 190 390 190 450 150 600 330V460Z", C.terre3) + fill("M210 190H390L450 150 410 250H190L150 150Z", C.terre2) + fill(oval(300, 214, 150, 40), C.terre) + [0.92, 0.82, 0.32].map((k) => stroke(oval(300, 214, 150 * k, 40 * k), C.chaux, 3)).join("") + [180, 262, 338, 420].map((x) => fill(`M${x} 96L${x - 34} 230H${x + 34}Z`, C.chaux, 0.12) + put(x, 96, fill("M-14 -6H14V7H-14Z", C.nuit3) + [-8, 0, 8].map((k) => fill(oval(k, 0, 3.5), C.chaux)).join(""))).join("") + stroke("M0 372 170 250M600 372 430 250", C.terre, 8));
  if (i === 1) return svg(w, h, crater(w, h, 300, 420, 330, 110) + beams(w, h, [90, 510]) + stand(COACH, 215, 62, 1.32) + stand(athlete(crew[0]!, { n: 7, bib: BIB[1] }), 14, 214, 1.05) + stand(athlete(crew[1]!, { n: 4, bib: BIB[1], pose: "bras" }), 432, 214, 1.05) + stand(athlete(crew[2]!, { n: 9, bib: BIB[1], pose: "bras" }), 104, 262, 1) + stand(athlete(crew[3]!, { n: 2, bib: BIB[1] }), 350, 262, 1));
  if (i === 2) return svg(w, h, fill("M0 0H600V460H0Z", C.terre) + [0, 1, 2, 3, 4, 5, 6].map((k) => stroke(oval(300, 232, 150 + k * 46), k % 2 ? C.terre2 : C.chaux, k % 2 ? 26 : 5)).join("") + stand(athlete(look, { pose: "gagne", aura: 4, glow: C.citron, shadow: false }), 92, 0, 2.55));
  return svg(w, h, fill("M0 0H600V460H0Z", C.nuit) + lanes("M-20 470 640 210", [C.chaux, C.terre, C.chaux, C.terre, C.chaux, C.terre, C.chaux], 250) + stand(athlete(look, { pose: "frappe", aura: 2, glow: C.braise, shadow: false }), 40, 20, 2.1) + put(420, 120, inner(HOTBALL), { s: 2.6, r: 62 }));
}
/** La bannière d'un mode : son emblème géant sur la piste, et un joueur en action. */
const POSES: Record<string, AthleteOptions> = { "premiere-selection": { pose: "balle", aura: 2, glow: C.braise }, "selection-des-100": { pose: "frappe" }, "match-3-contre-3": { pose: "course" }, "duel-2-contre-2": { pose: "bras", aura: 1 }, "duel-des-egos": { pose: "bras", aura: 4 }, "classement-des-egos": { pose: "gagne", aura: 2 },
  "roi-contre-tous": { pose: "assis", aura: 2, glow: C.citron }, "zone-des-repeches": { pose: "grimpe" }, "test-d-eveil": { pose: "course", aura: 3, glow: C.braise }, "vol-de-talent": { pose: "frappe", aura: 1, glow: C.ciel }, "double-elimination": { pose: "plonge" }, "alliance-temporaire": { pose: "main" },
  "ligue-des-academies": { pose: "gagne", aura: 1, glow: C.ciel }, "contrat-des-academies": { pose: "bras", aura: 2, glow: C.citron }, "match-des-5-meilleurs": { pose: "course", aura: 2, glow: C.ciel }, "dernier-ego": { pose: "gagne", aura: 4, glow: C.braise }, "defi-du-genie": { pose: "garde", aura: 3, glow: C.braise }, revanche: { pose: "frappe", aura: 1, glow: C.citron } };
export const bannerArt = (mode: string, look: Look) => svg(1500, 420, fill("M-300 0H1200V420H-300Z", C.terre) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => stroke(oval(600, 210, 190 + k * 74), k % 2 ? C.terre2 : C.chaux, k % 2 ? 40 : 4)).join("") + put(450, 50, inner(emblem(mode)), { s: 4 }) + stand(athlete(look, { shadow: false, ...POSES[mode] }), 120, 10, 2.06), { x: -300 });
export { C as COLORS, svg as frame };
