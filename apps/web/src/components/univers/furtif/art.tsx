import { Fragment, type CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { agentSvg, guardBody, maskBody, mentorSvg, ticBody } from "@p2/game/src/furtive/agents";
import { CLUE, FOLDER, NOISE, ROOM_ART, SHAPE_ICON, SHARD, STAR, flagSvg, shieldBody, wallPieces } from "@p2/game/src/furtive/decor";
import { DUMMIES, HATCH, SPRING, dummySvg } from "@p2/game/src/furtive/dummies";
import { PAPER as P, at, cut, disc, flat, line, splat, svg } from "@p2/game/src/furtive/paper";
import { cn } from "@/lib/cn";
import { PIECE_NEUF, VIGNETTE_NEUF } from "./art-neuf";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />;
}
export const Agent = ({ look, pose = "face", team, className }: { look: Look; pose?: "face" | "dos"; team?: number; className?: string }) => <Art svg={agentSvg(look, pose, team === undefined ? undefined : team ? P.jade : P.rouge)} className={className} />;
export const Ebene = ({ className }: { className?: string }) => <Art svg={mentorSvg} className={className} />;
export const Star = ({ on, className }: { on: boolean; className?: string }) => <Art svg={on ? STAR : svg(44, 44, flat("M22 2 28 15 42 17 31 26 35 41 22 33 9 41 13 26 2 17 16 15Z", P.encre, 0.18))} className={className} />;
export { dummySvg, SHARD };

const INKS = [["#e4361f", "#fff8e8"], ["#1d1420", "#ffc61a"], ["#fff8e8", "#1d1420"], ["#0f7f68", "#fff8e8"], ["#3b2542", "#fff8e8"]] as const;
/** Titre en lettres découpées. Lu d'un seul tenant par un lecteur d'écran. */
export function Lettres({ children, className, inks = [0, 1, 2, 1, 3, 1, 2, 0, 1, 4] }: { children: string; className?: string; inks?: readonly number[] }) {
  let k = 0;
  return (
    <span className={cn("lettres", className)}>
      <span className="sr-only">{children}</span>
      {children.split(" ").map((w, i) => <span key={i} aria-hidden>{[...w].map((c, j) => { const [bg, fg] = INKS[inks[k++ % inks.length]!]!; return <i key={j} style={{ background: bg, color: fg, transform: `rotate(${((k * 37) % 7) - 3}deg) translateY(${((k * 23) % 5) - 2}%)` }}>{c}</i>; })}</span>)}
    </span>
  );
}

const W = 160, H = 120;
const rays = (c1: string, cx = 80, cy = 70) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI, b = a + 0.26; return flat(`M${cx} ${cy}L${cx + Math.cos(a) * 200} ${cy + Math.sin(a) * 200} ${cx + Math.cos(b) * 200} ${cy + Math.sin(b) * 200}Z`, c1, 0.5); }).join("");
const head = (l: Look, x: number, y: number, s: number, pose: "face" | "dos" = "face", team?: string) => at(x, y, agentSvg(l, pose, team).replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s });
const L = (hair: number, hairColor: number, skin: number, outfit: number, eyes = 0, mark = 0): Look => ({ hair, hairColor, skin, outfit, eyes, mark });
const dummy = (k: number) => { const d = DUMMIES[k]!; return d.legs + d.armL + d.armR + d.body + HATCH + d.head; };
/** Une vignette par mode : ce que l'on voit par la fenêtre, puis en tête de l'ordre de mission. */
export const VIGNETTE: Record<string, string> = {
  "la-cible": svg(W, H, flat("M0 0H160V120H0Z", P.jaune) + flat(disc(80, 58, 74, 74, 3, 26), P.rouge) + flat(disc(80, 58, 54, 54, 5, 22), P.blanc) + flat(disc(80, 58, 35, 35, 7, 18), P.rouge) + at(38, 8, dummy(0), { s: 0.28 }) + flat("M0 100 160 96V120H0Z", P.encre) + head(L(3, 2, 2, 2), 10, 70, 0.5, "dos") + head(L(1, 0, 1, 1), 100, 72, 0.5, "dos") + cut(splat(54, 44, 8, 3), P.encre, 0)),
  "les-defenses": svg(W, H, flat("M0 0H160V120H0Z", P.ocre) + rays(P.jaune) + at(48, 0, dummy(2), { s: 0.24 }) + at(4, 38, shieldBody(0), { s: 0.5 }) + at(94, 38, shieldBody(1), { s: 0.5 }) + at(48, 52, shieldBody(2), { s: 0.5 }) + at(20, 48, SHAPE_ICON.ordonner(P.blanc, P.jaune), { s: 0.45 }) + at(110, 48, SHAPE_ICON.regler(P.blanc, P.jaune), { s: 0.45 }) + at(64, 62, SHAPE_ICON.construire(P.blanc, P.jaune), { s: 0.45 })),
  "classe-contre-classe": svg(W, H, flat("M0 0H160V120H0Z", "#8fb8a6") + flat("M0 78 160 78V120H0Z", P.encre) + flat("M60 120 74 60H86L100 120Z", P.prune) + head(L(0, 1, 0, 1), 4, 22, 0.52, "face", P.rouge) + head(L(5, 0, 2, 1), 30, 30, 0.45, "face", P.rouge) + head(L(2, 2, 1, 2), 104, 22, 0.52, "face", P.jade) + head(L(6, 3, 3, 2), 82, 30, 0.45, "face", P.jade) + at(-2, 58, wallPieces(0).map((p) => at(p.x, p.y, p.body)).join(""), { s: 0.36 }) + at(86, 58, wallPieces(1).map((p) => at(p.x, p.y, p.body)).join(""), { s: 0.36 }) + cut(splat(80, 50, 9, 4), P.rouge, 1)),
  "les-deux-camps": svg(W, H, flat("M0 0H160V120H0Z", P.prune) + flat("M80 -6 146 120H14Z", P.jaune) + line("M80 20V96", P.encre, 7) + cut("M58 96H102L108 106H52Z", P.rouge, 2) + at(80, 26, cut("M-58 -3 58 -3 58 3 -58 3Z", P.encre, 2), { r: -9 }) + line("M23 35 12 62M23 35 34 62M137 17 126 44M137 17 148 44", P.encre, 1.5) + at(4, 50, maskBody(0), { s: 0.5 }) + at(118, 32, maskBody(1), { s: 0.5 })),
  "la-mission-secrete": svg(W, H, at(0, 0, ROOM_ART.bibliotheque, { s: 1.08 }) + head(L(4, 0, 1, 0), 22, 42, 0.68) + cut("M84 64 146 56 152 98 90 106Z", P.blanc, 3) + flat("M84 64 146 56 120 84Z", P.kraft) + cut(disc(120, 82, 9, 9, 4, 11), P.rouge, 1.5) + flat("M116 82 120 78 124 82 120 87Z", P.jaune)),
  infiltration: svg(W, H, flat("M0 0H160V120H0Z", P.nuit) + flat(disc(132, 22, 13, 13, 4, 14), P.jaune) + flat(disc(138, 19, 11, 11, 2, 12), P.nuit) + flat("M62 58 -6 34V108Z", P.jaune, 0.9) + at(58, 28, guardBody, { s: 0.95 }) + head(L(7, 0, 2, 0), 2, 62, 0.42) + at(118, 74, FOLDER.replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s: 0.6 }) + flat("M0 108H160V120H0Z", P.prune)),
  ...VIGNETTE_NEUF,
};
/** Pièces gagnées, sur l'étagère du dossier. */
export const PIECE: Record<string, string> = {
  "la-cible": svg(60, 60, cut(disc(30, 30, 20, 20, 3, 14), P.jaune, 2.5) + flat(disc(23, 22, 5, 5, 1, 8), P.blanc)), "les-defenses": svg(60, 60, at(8, 6, SHARD.replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s: 1.1 })), "classe-contre-classe": svg(60, 60, at(8, 2, flagSvg(0).replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s: 0.66 })),
  "les-deux-camps": svg(60, 60, at(3, 3, maskBody(1), { s: 0.68 })), "la-mission-secrete": svg(60, 60, cut("M6 16H54V48H6Z", P.blanc, 2) + flat("M6 16H54L30 36Z", P.kraft) + cut(disc(30, 34, 7, 7, 3, 10), P.rouge, 1)), infiltration: svg(60, 60, at(2, 6, FOLDER.replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s: 0.86 })),
  "cible-0": svg(60, 60, cut(disc(30, 30, 23, 23, 4, 16), P.jade, 2.5) + flat(disc(30, 30, 17, 17, 6, 14), P.blanc) + flat("M30 15 36 30H24Z", P.rouge) + flat("M30 45 24 30H36Z", P.encre)), "cible-1": svg(60, 60, cut("M10 44C14 36 12 14 30 12 48 14 46 36 50 44Z", P.rouge, 2.5) + cut("M6 42H54V49H6Z", P.encre, 1.5) + flat(disc(30, 52, 5, 5, 2, 8), P.jaune) + flat("M26 6H34V13H26Z", P.encre)),
  "cible-2": svg(60, 60, cut("M8 40 40 8 50 18 18 50Z", P.blanc, 2.5) + flat("M8 40 18 50 12 54 4 46Z", P.kraft)), "cible-3": svg(60, 60, cut("M8 24 26 26 50 10V52L26 36 8 38Z", P.jade, 2.5) + flat("M44 14 50 10V52L44 48Z", P.fonce) + flat("M4 20H9V42H4Z", P.encre)),
  ...PIECE_NEUF,
};

/** Le toit de l'annexe, au-dessus des fenêtres. */
export const ROOF = svg(900, 190, flat(disc(700, 92, 88, 88, 5, 24), P.rouge) + cut("M30 190 70 110H830L870 190Z", P.encre, 0) + flat("M70 110H830L836 122H64Z", P.prune) + cut("M160 60H200V112H160Z", P.encre, 0) + flat("M154 54H206V64H154Z", P.brique) + cut("M560 40H650V112H560Z", P.encre, 0) + flat("M548 34 605 6 662 34V44H548Z", P.brique) + flat(disc(605, 74, 22, 22, 3, 14), P.jaune) + line("M605 74V60M605 74 616 80", P.encre, 4) + line("M300 112V40M282 52H318M276 66H324M286 80H314", P.encre, 5) + flat("M760 112C756 96 764 90 762 78 772 84 776 78 784 84 780 92 790 98 786 112Z", P.encre));
/** Les quatre images de l'histoire. */
export function introArt(i: number, look: Look): string {
  const w = 400, h = 300;
  if (i === 0) return svg(w, h, flat("M0 0H400V300H0Z", P.jaune) + flat(disc(290, 110, 82, 82, 4, 24), P.rouge) + flat("M0 262H400V300H0Z", P.encre) + cut("M70 262V110H330V262Z", P.encre, 0) + flat("M52 112 200 62 348 112V122H52Z", P.brique) + [0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => flat(`M${92 + c * 58} ${136 + r * 56}H${128 + c * 58}V${174 + r * 56}H${92 + c * 58}Z`, c === 2 && r === 0 ? P.jaune : P.prune))).join("") + cut("M10 262C6 220 24 206 18 176 40 188 52 178 60 196 56 214 74 232 66 262Z", P.fonce, 0));
  if (i === 1) return svg(w, h, flat("M0 0H400V300H0Z", P.prune) + flat("M200 -20 380 300H20Z", P.jaune) + at(140, 42, mentorSvg.replace(/^<svg[^>]*>|<\/svg>$/g, ""), { s: 1 }) + [L(0, 1, 0, 1), L(1, 0, 2, 2), L(5, 2, 1, 3), L(2, 5, 3, 0), L(6, 4, 2, 1)].map((l, k) => head(l, 6 + k * 80, 206, 0.85, "dos")).join(""));
  if (i === 2) return svg(w, h, flat("M0 0H400V300H0Z", P.jaune) + flat(disc(200, 140, 190, 190, 3, 32), P.rouge) + flat(disc(200, 140, 140, 140, 6, 26), P.blanc) + flat(disc(200, 140, 92, 92, 7, 20), P.rouge) + flat("M0 268H400V300H0Z", P.encre) + at(76, 8, DUMMIES[0]!.legs + DUMMIES[0]!.armL + DUMMIES[0]!.armR + DUMMIES[0]!.body + SPRING + DUMMIES[0]!.head, { s: 0.82 }) + flat(splat(118, 92, 20, 3), P.encre) + flat(splat(292, 176, 15, 9), P.encre));
  return svg(w, h, flat("M0 0H400V300H0Z", P.rouge) + rays(P.jaune, 200, 180).replace(/200/g, "200") + Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * 2 * Math.PI; return flat(`M200 170L${200 + Math.cos(a) * 420} ${170 + Math.sin(a) * 420} ${200 + Math.cos(a + 0.22) * 420} ${170 + Math.sin(a + 0.22) * 420}Z`, P.jaune); }).join("") + head(look, 88, 34, 2.26));
}
export { CLUE, NOISE, ticBody, svg as frame, Fragment };
