/** Les élèves du lycée, gravés comme sur un billet : le même combattant que dans l'arène, en tailles et en médaillon. */
import { G, boite, cercle, ombre, plein, pose, rond, rosace, svg, tailles, trait } from "./gravure";

export type Visage = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
const PEAU = [["#9a6440", "#5c331c"], ["#7a4a2d", "#3f2212"], ["#b77d52", "#75472a"], ["#5c3523", "#2b160c"]] as const;
const CHEVEUX = [["#1a2322", "#4a5a56"], ["#c6d2c9", "#6d8278"], ["#7a1a3c", "#d98aa5"], ["#b07c24", "#5b3c0c"], ["#24443f", "#7da793"], ["#3f3533", "#8d7c78"]] as const;
const VISAGE = "M37 54C36 33 47 26 60 26S84 33 83 54C83 72 73 91 60 93 47 91 37 72 37 54Z";

/** Huit coiffures : derrière la tête, puis devant. Des cheveux crépus, tressés, noués, coupés court. */
const COIFFES: [(a: string, b: string) => string, (a: string, b: string) => string][] = [
  [() => "", (a, b) => plein("M36 52C33 30 45 19 60 19S87 30 84 52C82 42 79 37 74 35 66 38 54 38 46 35 41 37 38 42 36 52Z", a) + trait("M42 33q18-9 36 0M46 27q14-6 28 0M39 41q3-5 7-7", b, 0.8)],
  [(a, b) => plein("M60 2C88 0 104 20 101 44 100 62 90 72 80 74H40C30 72 20 62 19 44 16 20 32 0 60 2Z", a) + trait(Array.from({ length: 26 }, (_, i) => { const t = (i / 26) * Math.PI * 1.3 - Math.PI * 1.15, r = 33 + (i % 3) * 4; return `M${60 + Math.cos(t) * r} ${42 + Math.sin(t) * r}q3-4 5 0t4 1`; }).join(""), b, 0.9), (a) => plein("M37 52C36 34 46 27 60 27S84 34 83 52C80 43 74 39 60 39S40 43 37 52Z", a)],
  [(a, b) => [[-1, 27], [-1, 34], [1, 86], [1, 93]].map(([s, x]) => { const d = `M${x! + 4} 40C${x! + s! * 6} 62 ${x! + s! * 2} 84 ${x! + s! * 5} 108`; return trait(d, a, 7) + trait(d, b, 6, { dash: "1 4", cap: "butt" }); }).join(""), (a, b) => plein("M36 54C32 30 44 18 60 18S88 30 84 54C82 42 76 35 60 32 44 35 38 42 36 54Z", a) + trait("M60 19V31M52 20 48 34M68 20 72 34M44 24 40 41M76 24 80 41", b, 0.9)],
  [(a, b) => rond(60, 9, 14, a) + trait("M50 5q10-8 20 0M48 11q12-6 24 0M52 17q8-4 16 0", b, 0.9), (a, b) => plein("M36 54C32 29 45 18 60 18S88 29 84 54C82 40 74 33 60 33S38 40 36 54Z", a) + trait("M60 19C52 23 45 30 41 42M60 19C68 23 75 30 79 42M60 19V32M60 19C56 24 53 28 51 34M60 19C64 24 67 28 69 34", b, 0.8) + plein("M50 19H70V22H50Z", G.prune)],
  [(a) => plein("M34 48C30 70 34 84 40 92L46 60ZM86 48C90 70 86 84 80 92L74 60Z", a), (a, b) => plein("M36 56C31 30 44 17 60 17S89 30 84 56C83 44 78 37 72 34H48C42 37 37 44 36 56Z", a) + trait("M44 24C41 32 40 40 38 52M50 20C48 26 47 30 46 35M56 18V33M64 18V33M70 20C72 26 73 30 74 35M76 24C79 32 80 40 82 52", b, 1.6, { dash: "2 1.6", cap: "butt" })],
  [(a, b) => [22, 29, 36, 84, 91, 98].map((x, i) => { const d = `M${40 + i * 8} 22C${x} 30 ${x - 3} 54 ${x} ${86 + (i % 2) * 8}`; return trait(d, a, 7.5) + trait(d, b, 5, { dash: "1 5", cap: "butt" }); }).join(""), (a, b) => plein("M35 50C32 28 45 16 60 16S88 28 85 50L78 38 72 48 66 36 58 47 52 36 45 48 41 38Z", a) + trait("M45 24 41 37M53 19 52 34M61 17 58 45M68 19 72 46M76 24 79 37", b, 1)],
  [() => "", (a, b) => plein("M35 50 36 10C50 4 70 4 84 10L85 50C82 40 78 35 74 34H46C42 35 38 40 35 50Z", a) + trait("M37 14H83M37 20H83M37 26H83M38 32H82", b, 0.7)],
  [(a, b) => rond(28, 22, 17, a) + rond(92, 22, 17, a) + trait("M18 18q10-8 20 0M17 26q10-6 21 0M82 18q10-8 20 0M82 26q10-6 21 0", b, 0.9), (a, b) => plein("M36 54C33 30 45 19 60 19S87 30 84 54C81 40 72 34 60 31 48 34 39 40 36 54Z", a) + trait("M60 19V31M50 21C44 26 41 32 39 41M70 21C76 26 79 32 81 41", b, 0.9)],
];
const YEUX = (k: number): string => {
  const one = (x: number, s: 1 | -1) => {
    const lid = [`M${x - 9 * s} 57Q${x} ${50} ${x + 9 * s} 56Q${x} 61 ${x - 9 * s} 57Z`, `M${x - 9 * s} 58Q${x} 52 ${x + 10 * s} 53Q${x + 2 * s} 61 ${x - 9 * s} 58Z`, `M${x - 9 * s} 55Q${x} 53 ${x + 9 * s} 57Q${x} 61 ${x - 9 * s} 55Z`, `M${x - 9 * s} 57Q${x} 54 ${x + 9 * s} 55Q${x} 60 ${x - 9 * s} 57Z`][k]!;
    const brow = [`M${x - 6 * s} 48Q${x + 1 * s} 43 ${x + 11 * s} 47`, `M${x - 5.5 * s} 49.500Q${x + 3 * s} 45 ${x + 12 * s} 43`, `M${x - 6 * s} 46Q${x + 2 * s} 44 ${x + 11 * s} 49`, `M${x - 6 * s} 49 ${x + 11 * s} 46.500`][k]!;
    return plein(lid, G.craie) + rond(x + 0.5 * s, 56.3, 3.1, G.encre) + rond(x + 1.6 * s, 55.2, 0.9, G.craie) + trait(lid.split("Q").slice(0, 2).join("Q"), G.encre, 1.5) + trait(brow, G.encre, 2.6);
  };
  return one(49, -1) + one(71, 1);
};
const BOUCHE = ["M53 79Q60 82 68 78", "M52 80Q61 81 68 76", "M54 80Q60 78 66 80", "M53 78Q60 83 67 78"];
const MARQUES = [
  () => "",
  () => cercle(49, 56, 10, G.laiton, 1.8) + cercle(71, 56, 10, G.laiton, 1.8) + trait("M59 55H61M39 54 36 52M81 54 84 52", G.laiton, 1.6),
  () => rond(36, 72, 2.6, G.or) + rond(84, 72, 2.6, G.or) + trait("M36 66V70M84 66V70", G.or, 1.2),
  () => trait("M76 61 71 73M71 64l6 2.500M70 69l6 2.500", G.craie, 1.3),
  () => plein("M35 38C44 32 76 32 85 38L85 43C76 37 44 37 35 43Z", G.prune) + rond(60, 36, 2.6, G.or),
];
/** Cinq façons de porter l'uniforme : cravate, lavallière, écharpe, col montant, chaîne de charge. */
const TENUES = [
  () => plein("M55 106H65L63 112 68 134 60 142 52 134 57 112Z", G.prune) + trait("M55 118 65 114M54 126 66 121", G.rose, 1),
  () => plein("M60 110 40 102 42 120ZM60 110 80 102 78 120Z", G.prune) + rond(60, 110, 4, G.lie) + trait("M57 114 50 134M63 114 70 134", G.prune, 3.5),
  () => plein("M20 118 78 142H60L18 126Z", G.laiton) + trait("M22 121 70 141", G.encre, 0.8),
  () => plein("M40 94 48 88 60 102 72 88 80 94 74 114 60 108 46 114Z", G.vert) + trait("M47 92 60 105 73 92", G.or, 1.4),
  () => trait("M38 100C42 124 52 132 60 132S78 124 82 100", G.or, 2.4, { dash: "3 2", cap: "butt" }) + rond(60, 133, 5.5, G.or) + trait("M60 129.500V136.500M57 133H63", G.encre, 1.2),
];
let serial = 0;
/** Le buste, sur 120 × 142. `camp` : liseré de couleur, pour les parties en équipes. */
export function buste(v: Visage, o: { camp?: string; id?: string } = {}): string {
  const id = o.id ?? `t${(serial = (serial + 1) % 1e6)}`, [peau, creux] = PEAU[v.skin % 4]!, [cheveu, reflet] = CHEVEUX[v.hairColor % 6]!, [derriere, devant] = COIFFES[v.hair % 8]!, veste = o.camp ?? G.encre;
  return `<defs>${tailles(id, creux, { a: 38, pas: 2.6, w: 0.95 })}${tailles(`${id}v`, G.mousse, { a: -45, pas: 3.2, w: 0.6, o: 0.55 })}</defs>`
    + derriere(cheveu, reflet)
    + plein("M6 142C8 116 22 104 44 98L60 108 76 98C98 104 112 116 114 142Z", veste) + ombre("M6 142C8 116 22 104 44 98L60 108 76 98C98 104 112 116 114 142Z", `${id}v`) + trait("M22 112 26 142M98 112 94 142", G.or, 1.3)
    + plein("M49 84H71V98L60 110 49 98Z", creux) + plein("M44 97 60 112 52 122 38 103ZM76 97 60 112 68 122 82 103Z", G.craie) + trait("M44 97 60 112 76 97", G.encre, 0.9)
    + TENUES[v.outfit % 5]!()
    + plein("M36 52C30 50 30 64 37 68ZM84 52C90 50 90 64 83 68Z", peau) + plein(VISAGE, peau)
    + ombre("M83 54C83 72 73 91 60 93 66 84 74 76 74 58 74 44 70 34 64 26 78 28 84 38 83 54Z", id) + ombre("M37 58C38 74 47 91 60 93 52 84 45 74 43 60Z", id) + ombre("M46 62Q50 66 56 63L55 61ZM64 63Q70 66 75 62L65 61Z", id)
    + trait("M61 56C62 63 65 67 66 70 63 73 58 73 56 71", creux, 1.3) + trait(BOUCHE[v.eyes % 4]!, G.lie, 2.1) + trait("M57 85Q60 86.500 64 85", creux, 1)
    + YEUX(v.eyes % 4) + devant(cheveu, reflet) + MARQUES[v.mark % 5]!();
}
/** Le médaillon : un ovale perlé, une rosace derrière la tête. */
export function medaillon(v: Visage, o: { camp?: string; fond?: string; bord?: string; id?: string } = {}): string {
  const id = o.id ?? `m${(serial = (serial + 1) % 1e6)}`, bord = o.bord ?? G.encre;
  return svg(112, 136, `<defs><clipPath id="${id}"><ellipse cx="56" cy="68" rx="49" ry="61"/></clipPath></defs><ellipse cx="56" cy="68" rx="54" ry="66" fill="${bord}"/><ellipse cx="56" cy="68" rx="49" ry="61" fill="${o.fond ?? G.papier}"/><g clip-path="url(#${id})">${rosace(56, 60, 66, G.mousse, { p: 18, k: 6, a: 0.2, w: 0.6 })}${pose(-1, 15, buste(v, { ...(o.camp ? { camp: o.camp } : {}), id: `${id}b` }), { s: 0.95 })}</g><ellipse cx="56" cy="68" rx="51.500" ry="63.500" fill="none" stroke="${G.or}" stroke-width="1.8" stroke-dasharray=".1 4.4" stroke-linecap="round"/>`);
}
export type Humeur = "calme" | "dur" | "doute";
/** Le bandeau de regards : deux yeux, plein cadre, à l'instant où l'on se découvre. 260 × 64. */
export function regard(v: Visage, h: Humeur = "calme", nom?: string): string {
  const id = nom ?? `r${(serial = (serial + 1) % 1e6)}`, [peau, creux] = PEAU[v.skin % 4]!, [cheveu] = CHEVEUX[v.hairColor % 6]!, k = h === "dur" ? 9 : h === "doute" ? -7 : 2;
  const oeil = (x: number, s: 1 | -1) => { const lid = h === "doute" ? 15 : h === "dur" ? 10 : 12.500, d = `M${x - 34 * s} 38Q${x - 6 * s} ${38 - lid * 1.7} ${x + 34 * s} 34Q${x + 2 * s} ${38 + lid} ${x - 34 * s} 38Z`; return plein(d, G.craie) + `<clipPath id="${id}${s > 0 ? "d" : "g"}"><path d="${d}"/></clipPath><g clip-path="url(#${id}${s > 0 ? "d" : "g"})">${rond(x, 34, 14, G.vert)}${Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return trait(`M${x + Math.cos(a) * 6} ${34 + Math.sin(a) * 6}L${x + Math.cos(a) * 13.5} ${34 + Math.sin(a) * 13.5}`, G.encre, 1); }).join("")}${rond(x, 34, 6.5, G.encre)}${rond(x + 5, 29, 3, G.craie)}${plein(`M${x - 40} 10H${x + 40}V${h === "doute" ? 23 : 26}Q${x} ${h === "dur" ? 24 : 17} ${x - 40} 27Z`, creux, 0.55)}</g>` + trait(d.split("Q").slice(0, 2).join("Q"), G.encre, 4) + plein(`M${x - 40 * s} ${16 + k}Q${x - 4 * s} ${4 + k * 0.2} ${x + 42 * s} ${14 - k * 0.7}L${x + 40 * s} ${19 - k * 0.7}Q${x - 2 * s} ${13 + k * 0.3} ${x - 38 * s} ${24 + k}Z`, cheveu === "#c6d2c9" ? "#8fa198" : G.encre); };
  return svg(260, 64, `<defs>${tailles(id, creux, { a: 30, pas: 3, w: 1.1 })}</defs>${boite(0, 0, 260, 64, peau)}${ombre("M0 0H46L18 64H0ZM260 0H214L242 64H260ZM112 22 122 64H138L148 22 130 30Z", id)}${ombre("M34 50Q74 62 112 50L108 60H40ZM148 50Q186 62 226 50L220 60H152Z", id)}${v.mark % 5 === 1 ? cercle(74, 34, 42, G.laiton, 4) + cercle(186, 34, 42, G.laiton, 4) + trait("M116 32H144", G.laiton, 4) : ""}${oeil(74, -1)}${oeil(186, 1)}${v.mark % 5 === 3 ? trait("M214 40 200 64M202 46l14 6M198 54l14 6", G.craie, 2.4) : ""}`);
}
