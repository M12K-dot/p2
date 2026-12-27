import { PAPER as P, at, cut, disc, flat, line, sheet, svg } from "./paper";

/** Un agent de la classe : le même combattant que dans l'arène, redessiné en papier découpé. */
export type AgentLook = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const SKIN = [["#8a5230", "#6d3d20"], ["#6b3e26", "#4f2a17"], ["#a9683f", "#874d2a"], ["#4f2d1e", "#371d12"]] as const;
const HAIR = ["#2a2233", "#fff8e8", "#e4361f", "#ff8a3d", "#3557b7", "#0f7f68"] as const;
const COAT = [["#3b2542", "#ffc61a"], ["#e4361f", "#fff8e8"], ["#0f7f68", "#ffc61a"], ["#fff8e8", "#e4361f"], ["#5b4a63", "#fff8e8"]] as const;

/** Coiffures : derrière, puis devant. Tête centrée en (50, 40), rayon 21. */
const HAIRS: [string, string][] = [
  ["M27 46 13 41 22 33 11 22 27 20 22 5 38 12 46-2 56 10 70 0 70 16 87 13 78 27 90 36 75 41 72 48Z", "M28 38 33 21 50 15 67 20 72 37 63 30 56 37 48 28 41 37 35 29Z"],
  ["M28 26C14 40 20 62 12 82L24 84C32 66 28 50 34 38ZM72 26C86 40 80 62 88 82L76 84C68 66 72 50 66 38ZM27 40C24 20 36 12 50 12S76 20 73 40Z", "M28 37C29 23 38 17 50 17S71 23 72 37L61 27H39Z"],
  ["M50 0 64 1 74 9 85 13 89 26 92 38 84 50 73 55H27L16 50 8 38 11 26 15 13 26 9 36 1Z", "M28 36 34 23 50 19 66 23 72 36 50 30Z"],
  ["M38 22 30 4 43 9 48-6 57 7 70-2 64 14 76 14 62 28Z", "M40 26 37 13 45 16 49 2 56 14 64 9 60 25 51 31Z"],
  ["M61 10C80-1 98 12 94 38 91 56 95 64 83 78 84 58 74 48 72 32ZM27 44C23 20 36 9 52 10S78 22 73 44Z", "M28 40C27 22 38 15 51 15S73 24 72 38L58 24 44 40 36 31Z"],
  ["M25 38C22 14 36 4 51 5S80 16 75 38L83 64 72 57 69 68 65 52H34L30 68 26 57 15 63Z", "M27 38 33 19 51 13 68 19 73 37 64 28 60 39 51 28 43 39 38 28Z"],
  ["M27 42C16 34 14 20 26 14 28 2 44 0 50 8 58-2 74 2 74 14 88 18 86 34 74 42L88 56 77 53 80 66 71 54Z", "M28 38 36 20 44 27 50 15 57 27 65 19 72 38 60 31 50 37 40 31Z"],
  ["M21 62C17 26 28 8 50 8S83 26 79 62L68 64 66 44H34L32 64Z", "M27 42 30 20 50 13 70 20 73 42 64 40 62 31H38L36 40Z"],
];
const MASKS: ((c: string) => string)[] = [
  () => "",
  () => line("M66 30 61 53M59.500 37l8 2M58.500 45l7.500 2", "#fff8e8", 2),
  (c) => flat("M31 47 40 49 39 53 31 51ZM69 47 60 49 61 53 69 51Z", c),
  () => flat("M43 53 57 51.500 57.500 56 43.500 57.500Z", "#fff8e8"),
  () => flat("M50 21 54 27 50 33 46 27Z", "#ffc61a"),
];

/** Corps vu de face (`face`) ou de dos (`dos`), cadré sur 100 × 112. */
export function agentBody(l: AgentLook, pose: "face" | "dos" = "face", team?: string): string {
  const [skin, shade] = SKIN[l.skin % 4]!, hair = HAIR[l.hairColor % 6]!, [coat, trim] = COAT[l.outfit % 5]!, [back, front] = HAIRS[l.hair % 8]!, c2 = team ?? coat;
  const shoulders = pose === "face" ? "M12 112 17 86 34 73 50 80 66 73 83 86 88 112Z" : "M10 112 16 85 35 72H65L84 85 90 112Z";
  if (pose === "dos") return cut(shoulders, c2, 3) + cut("M34 71 50 77 66 71 69 81 50 88 31 81Z", team ? P.blanc : trim, 1.5) + flat("M42 58H58V74L50 78 42 74Z", shade) + cut(disc(50, 41, 21, 22, 3, 15), skin, 2) + cut(back, hair, 2) + flat("M28 40 30 22 50 13 70 22 72 40 68 56 50 61 32 56Z", hair);
  const eyes = l.eyes % 4 === 1 ? "M37 41 46 42 45 45 38 45ZM63 41 54 42 55 45 62 45Z" : l.eyes % 4 === 3 ? "M36 41 41 38.500 46 41 45 46H38ZM64 41 59 38.500 54 41 55 46H62Z" : "M36 39 46 43 44 46 37 45ZM64 39 54 43 56 46 63 45Z";
  return cut(back, hair, 2.5) + cut(shoulders, c2, 3) + flat("M41 57H59V75L50 81 41 75Z", shade) + cut("M33 72 50 82 67 72 71 80 50 93 29 80Z", team ? P.blanc : trim, 1.5)
    + cut("M29 34 35 22 50 18 65 22 71 34V48L63 60 50 65 37 60 29 48Z", skin, 1.5) + flat("M71 34V48L63 60 50 65 60 52 66 40Z", shade, 0.6)
    + flat("M27 37 50 40 73 37 72 48 58 49.500 50 45.500 42 49.500 28 48Z", P.encre) + flat(eyes, P.blanc) + MASKS[l.mark % 5]!(trim) + cut(front, hair, 1);
}
export const agentSvg = (l: AgentLook, pose: "face" | "dos" = "face", team?: string) => svg(104, 118, at(2, 6, agentBody(l, pose, team)));

/** Masques des deux camps, et le masque de papier vierge de ceux qu'on ne connaît pas. */
export const maskBody = (camp: 0 | 1 | null): string => camp === 0
  ? cut("M4 6 20 22 40 18 60 22 76 6 72 44 56 66 40 78 24 66 8 44Z", P.rouge) + flat("M4 6 20 22 14 34ZM76 6 60 22 66 34Z", P.brique) + flat("M40 40 52 52 40 78 28 52Z", P.blanc) + flat("M20 38 34 44 30 50 20 47ZM60 38 46 44 50 50 60 47Z", P.encre) + flat("M36 66H44L40 72Z", P.encre)
  : camp === 1
    ? cut("M8 4 26 16H54L72 4 76 40 62 68 40 78 18 68 4 40Z", P.jade) + flat("M8 4 26 16 14 26ZM72 4 54 16 66 26Z", P.fonce) + flat(disc(25, 37, 14, 14, 2, 12), P.blanc) + flat(disc(55, 37, 14, 14, 5, 12), P.blanc) + flat(disc(27, 38, 6.500, 6.500, 1, 9), P.encre) + flat(disc(53, 38, 6.500, 6.500, 4, 9), P.encre) + flat("M34 46H46L40 60Z", P.jaune)
    : cut("M8 12 40 4 72 12 74 46 58 68 40 76 22 68 6 46Z", P.blanc) + flat("M18 34 32 32 34 42 20 43ZM62 34 48 32 46 42 60 43Z", P.encre) + line("M30 58H50", P.kraft, 3);
export const maskSvg = (camp: 0 | 1 | null) => svg(82, 86, at(1, 2, maskBody(camp)));

/** Le gardien : casquette, col relevé, lampe. */
export const guardBody = cut("M8 84 14 62 32 52H52L70 62 76 84Z", P.encre, 3) + flat("M34 52H50L42 62Z", P.rouge) + cut("M27 30H57L55 48 42 56 29 48Z", "#6b3e26", 1.5) + cut("M20 26 26 12 42 7 58 12 64 26 42 22Z", P.prune, 2) + flat("M18 27 42 21 66 27 62 33 42 28 22 33Z", P.encre) + flat("M39 12H45L46 18 42 21 38 18Z", P.jaune) + flat("M30 36H54V41H30Z", P.encre) + flat("M33 37H40V40H33ZM45 37H51V40H45Z", P.jaune);
export const guardSvg = svg(84, 90, guardBody);

/** Mme Ébène, qui dirige la classe : long manteau, chapeau à large bord, parapluie fermé. */
export const mentorBody = cut("M96 70 104 66 110 236 103 238Z", P.encre, 2) + cut("M97 84 109 82 112 168 96 170Z", P.brique, 1.5) + line("M107 66C107 54 94 54 95 64", P.encre, 5)
  + cut("M20 244 30 118 46 98H78L94 118 104 244 62 236Z", P.rouge, 4) + flat("M62 104 78 98 94 118 104 244 70 238Z", P.brique) + flat("M46 98 62 124 78 98 70 90H54Z", P.blanc) + flat("M56 104H68L64 150 62 154 60 150Z", P.encre) + cut("M84 122 106 142 108 158 88 152Z", P.rouge, 2) + flat(disc(107, 156, 7, 7, 2, 9), "#4f2d1e")
  + flat("M54 80H70V96L62 106 54 96Z", "#371d12") + cut("M42 48 50 40H74L82 48 80 72 62 86 44 72Z", "#4f2d1e", 2) + flat("M82 48 80 72 62 86 72 66Z", "#371d12", 0.7)
  + cut("M10 46 38 38 42 14 62 8 82 14 86 38 114 46 62 54Z", P.encre, 3) + flat("M39 34 85 34 86 41 62 46 38 41Z", P.jaune) + flat("M47 58 60 61 58 65 48 63ZM77 58 64 61 66 65 76 63Z", P.blanc) + flat("M56 75 68 75 62 79Z", P.rouge) + flat(disc(42, 70, 4, 5, 1, 8), P.jaune) + flat(disc(82, 70, 4, 5, 3, 8), P.jaune);
export const mentorSvg = svg(122, 250, mentorBody);
/** Tic, le scarabée mécanique : il explore, il siffle, il sert de leurre. */
export const ticBody = line("M14 34 4 28M14 42 2 44M16 50 7 58M50 34 60 28M50 42 62 44M48 50 57 58", P.encre, 3.5) + cut("M32 14 48 22 54 42 46 58 32 64 18 58 10 42 16 22Z", P.jaune, 2.5) + flat("M32 14 48 22 54 42 46 58 32 64Z", P.ocre) + line("M32 22V63", P.encre, 2.5) + cut("M20 20 24 8H40L44 20 32 25Z", P.encre, 1.5) + flat(disc(27, 14, 3.500, 3.500, 1, 8), P.blanc) + flat(disc(37, 14, 3.500, 3.500, 2, 8), P.blanc) + cut("M52 30 66 20 72 26 66 34 74 40 68 46Z", P.rouge, 1.5);
export const ticSvg = svg(78, 70, ticBody);
export { sheet };
