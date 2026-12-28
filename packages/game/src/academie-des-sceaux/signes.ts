import { LUMIERE, TEINTE as T, fill, fondu, lueur, pose, rond, svg, trait } from "./trait";

/** Les cinq sceaux, dans un carré de 100 : onde, braise, racine, roc, souffle. */
export const GLYPHE = [
  "M14 44C26 28 38 28 50 44S74 60 86 44M20 66C30 53 40 53 50 66S70 79 80 66M50 12C56 20 58 24 50 28 42 24 44 20 50 12Z",
  "M50 12C58 28 75 38 73 59 71 75 62 85 50 85S29 75 27 59C26 46 36 42 37 29 46 35 51 27 50 12ZM50 53C57 61 59 66 56 72 53 77 47 77 44 72 41 66 46 61 50 53Z",
  "M50 88V12M50 52C39 56 28 63 25 84M50 52C61 56 72 63 75 84M50 32C41 33 33 27 31 15M50 38C59 39 67 33 69 21",
  "M50 13C64 20 80 30 83 41 82 58 78 72 70 84 56 87 42 87 29 83 21 72 17 57 17 41 21 30 37 20 50 13ZM50 13C45 26 42 36 42 48 50 47 68 44 83 41M42 48C38 62 34 73 29 83M42 48C51 62 61 74 70 84",
  "M14 40H62C76 40 78 22 64 21 55 21 53 31 60 34M14 55H74C90 55 90 75 74 75 65 75 63 64 71 61M14 70H44C56 70 55 86 44 85",
] as const;
/** L'anneau d'un sceau : deux cercles, cinq entailles, une ouverture par où passe la main. */
const RING = Array.from({ length: 5 }, (_, i) => { const a = (-90 + i * 72) * (Math.PI / 180), p = (r: number) => `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`; return `M${p(47)}L${p(56)}`; }).join("");
export function sceau(k: number, o: { on?: boolean; c?: string; glyph?: string } = {}): string {
  const c = o.c ?? LUMIERE[k]!, g = fondu([[0, c, o.on ? 0.55 : 0.22], [1, T.abysse, o.on ? 0.95 : 0.85]], { r: true });
  return `<defs>${g.def}</defs>` + fill(rond(60, 60, 57), g.url) + (o.on ? lueur(rond(60, 60, 55), c, 3) : trait(rond(60, 60, 55), c, 2)) + trait(rond(60, 60, 46), c, 1.2, 0.8) + trait(RING, c, 3) + pose(28, 28, lueur(o.glyph ?? GLYPHE[k]!, c, 5), { s: 0.64 });
}
export const sceauSvg = (k: number, on = false) => svg(120, 120, sceau(k, { on }));
/** Le glyphe seul, pour un bouton ou une ligne de texte. */
export const glypheSvg = (k: number, c: string = LUMIERE[k]!, w = 7) => svg(100, 100, trait(GLYPHE[k]!, c, w));

/** Les traces qu'un fléau laisse : buée, cendre, mousse, poussière, frisson. */
export const TRACE = [
  "M30 20C38 34 42 42 30 50 18 42 22 34 30 20ZM62 34C68 46 72 52 62 60 52 52 56 46 62 34ZM40 58C47 71 51 78 40 86 29 78 33 71 40 58Z",
  "M22 70 34 58M44 78 50 62M66 72 62 56M30 40 38 32M56 42 54 30M74 44 66 38M46 22 48 14M20 86H80",
  "M14 78C18 60 30 60 32 74 34 54 48 50 52 70 54 56 68 56 70 74 74 64 84 66 86 78M32 74C30 62 26 52 20 44M52 70C52 52 50 40 44 28M70 74C70 60 74 50 82 42",
  "M18 74H22M30 66H36M46 76H52M62 68H70M78 76H82M26 50H30M42 54H50M60 48H64M74 56H80M36 36H40M54 32H60M20 86H82",
  "M16 30C30 20 34 40 48 30S66 20 84 32M16 50C30 40 34 60 48 50S66 40 84 52M16 70C30 60 34 80 48 70S66 60 84 72",
] as const;
export const traceSvg = (k: number, c = "#fffef2") => svg(100, 100, trait(TRACE[k]!, c, 6));

/** Un glyphe par loi de domaine. */
export const LOI: Record<string, string> = {
  unique: "M50 14V86M50 14C70 30 70 42 50 50 30 42 30 30 50 14ZM22 70H78", sommet: "M12 82 38 34 52 58 66 24 88 82ZM60 36 66 24 72 38", tribut: "M50 16V52M34 38 50 54 66 38M18 58C18 80 32 86 50 86S82 80 82 58",
  renverse: "M30 18V74M16 60 30 76 44 60M70 82V26M56 40 70 24 84 40", silence: "M18 50C30 32 70 32 82 50 70 68 30 68 18 50ZM30 26 70 74", "faux-pas": "M20 30 44 30 36 54 62 54 54 78 82 78M66 18 80 32M80 18 66 32",
};
/** Un glyphe par technique. */
export const GESTE: Record<string, string> = {
  frappe: "M22 78 74 26M58 22 78 22 78 42", pari: "M50 14 84 50 50 86 16 50ZM50 38V52M50 62V64", serment: "M30 20C10 40 30 60 50 50S90 60 70 80M70 20C90 40 70 60 50 50S10 60 30 80", "brule-vie": "M50 84C20 62 14 44 26 30 36 20 46 26 50 36 54 26 64 20 74 30 86 44 80 62 50 84ZM50 46C56 56 58 62 50 68 42 62 44 56 50 46Z",
  echo: "M30 30C20 42 20 58 30 70M44 24C28 40 28 60 44 76M58 18C36 38 36 62 58 82M70 50H72", sel: "M50 12 82 26C82 56 72 76 50 88 28 76 18 56 18 26ZM34 40H66M34 54H66", dernier: "M50 14C46 34 66 40 58 58 72 54 74 44 72 36 84 56 74 86 50 86S16 58 30 34C32 44 38 48 42 46 40 34 42 22 50 14Z",
  silence: "M18 44C30 30 70 30 82 44M18 56C30 70 70 70 82 56M34 50H66", montee: "M14 82H32V62H50V42H68V22H86M74 14 88 22 80 36", miroir: "M50 12V88M42 26 18 50 42 74ZM58 26 82 50 58 74Z",
};
/** Un glyphe par épreuve de groupe. */
export const EPREUVE: Record<string, string> = {
  masse: "M50 16V44M30 26V50M70 26V50M16 62C16 86 84 86 84 62ZM16 62H84", chaine: "M20 50C20 34 44 34 44 50S20 66 20 50ZM38 50C38 34 62 34 62 50S38 66 38 50ZM56 50C56 34 80 34 80 50S56 66 56 50Z", justesse: "M50 14V86M14 50H86M50 30C62 30 70 38 70 50S62 70 50 70 30 62 30 50 38 30 50 30Z",
};
export const lignes = (d: string, c: string, w = 6) => svg(100, 100, trait(d, c, w));
/** Médaillon : n'importe quel glyphe dans l'anneau d'un sceau. */
export const medaillon = (d: string, c: string, on = false) => svg(120, 120, sceau(0, { on, c, glyph: d }));
/** Étoile de fin : une fleur de lumière à cinq pointes courbes. */
export const FLEUR = "M50 8C54 30 62 40 90 40 68 50 62 58 72 86 58 70 42 70 28 86 38 58 32 50 10 40 38 40 46 30 50 8Z";
export const fleurSvg = (on: boolean, c: string = T.citron) => svg(100, 100, on ? fill(FLEUR, c, 0.28) + lueur(FLEUR, c, 4) : trait(FLEUR, "#8fc0b2", 3, 0.55));

/** Les cinq formes que prend une même notion : ranger, ordonner, régler, calculer, construire. */
export const FORME: Record<string, string> = {
  ranger: "M14 18H42V46H14ZM58 18H86V46H58ZM14 58H42V86H14ZM58 58H86V86H58ZM22 32H34M66 32H78M22 72H34", ordonner: "M18 84V62M38 84V48M58 84V34M78 84V18M12 84H88M64 20 78 10 90 22", regler: "M12 30H88M12 52H88M12 74H88M34 22V38M64 44V60M46 66V82",
  calculer: "M24 22V46M12 34H36M62 34H88M14 62 34 82M34 62 14 82M62 66H88M62 78H88", construire: "M50 12 86 46H14ZM22 46V86H78V46M22 66H78M50 46V66M36 66V86M64 66V86",
};
/** Les huit reliques : l'objet, sa matière, et ce qui brille dedans. */
const OBJET: Record<string, (c: string) => string> = {
  lampe: (c) => fill("M34 40H66L74 84H26Z", "#7c4a2a") + fill("M38 46H62L67 78H33Z", "#ffb35c") + fill("M50 50C60 62 58 74 50 76 42 74 40 62 50 50Z", "#fffef2") + trait("M36 40C34 14 66 14 64 40M26 84H74", c, 3.4),
  miroir: (c) => fill(rond(50, 40, 27, 29), "#3f8fb8") + fill("M32 48C36 26 52 18 66 24 56 30 44 42 40 60Z", "#d8f4ff", 0.8) + trait(rond(50, 40, 29, 31), c, 4) + fill("M45 70H55L58 94H42Z", "#7c4a2a") + trait("M42 94H58", c, 3),
  collier: (c) => trait("M18 22C20 66 80 66 82 22", "#e0b47c", 4) + [[20, 38], [30, 53], [44, 61], [58, 61], [71, 53], [80, 38]].map(([x, y], i) => fill(rond(x!, y!, 6), i % 2 ? "#d9483b" : "#f6c9a0")).join("") + fill("M50 62 64 78 50 94 36 78Z", c) + trait("M50 62V94M36 78H64", "#fffef2", 1.6, 0.7),
  tambour: (c) => fill("M22 28H78L68 88H32Z", "#8a4a2c") + trait("M24 34 40 84M40 34 32 80M50 34V88M60 34 68 80M76 34 60 84", "#f6c9a0", 2.2) + fill(rond(50, 28, 29, 10), "#f3e2c4") + trait(rond(50, 28, 29, 10), c, 3.4),
  masque: (c) => fill("M24 22C36 10 64 10 76 22 82 54 70 84 50 92 30 84 18 54 24 22Z", "#4d2d20") + fill("M32 42C38 34 46 38 46 46 40 50 34 48 32 42ZM68 42C62 34 54 38 54 46 60 50 66 48 68 42ZM40 72C46 66 54 66 60 72 54 78 46 78 40 72Z", "#fffef2") + trait("M50 16V62M30 28C38 22 44 24 48 30M70 28C62 22 56 24 52 30M28 58 38 60M72 58 62 60", c, 3),
  sablier: (c) => fill("M28 18H72C72 40 56 44 56 50S72 60 72 82H28C28 60 44 56 44 50S28 40 28 18Z", "#17504e") + fill("M34 32H66C62 42 54 44 52 50H48C46 44 38 42 34 32ZM32 82C34 68 44 66 50 58 56 66 66 68 68 82Z", "#f6c9a0") + trait("M22 14H78M22 86H78M28 18C28 40 44 44 44 50S28 60 28 82M72 18C72 40 56 44 56 50S72 60 72 82", c, 3.4),
  coupe: (c) => fill("M20 26H80C80 54 66 64 56 66V80H70V90H30V80H44V66C34 64 20 54 20 26Z", "#b8863c") + fill("M26 26H74C74 34 26 34 26 26Z", "#5a1a34") + trait("M20 26H80C80 54 66 64 50 66 34 64 20 54 20 26ZM50 66V80M30 90H70M34 38C36 48 42 54 48 56", c, 3),
  plume: (c) => fill("M82 10C40 14 22 44 26 74 52 74 78 52 82 10Z", "#c2477f") + fill("M82 10C62 22 42 44 26 74 52 74 78 52 82 10Z", "#7a2f5c") + trait("M82 10C56 26 36 52 18 92M58 32 46 32M48 44 36 46M40 58 30 60M64 30 66 42M54 42 56 56M44 54 46 68", c, 2.8),
};
/** Une relique : maudite, elle fume ; purifiée, elle brille. */
export const objet = (id: string, pure = false) => { const g = fondu([[0, pure ? T.citron : T.orchidee, 0.5], [1, pure ? T.citron : T.orchidee, 0]], { r: true, rr: 50 }); return svg(140, 140, `<defs>${g.def}</defs>` + fill(rond(70, 70, 69), g.url) + pose(20, 20, OBJET[id]!(pure ? T.citron : "#f0a8cc")) + (pure ? "" : trait("M34 26C26 18 38 12 30 2M104 30C112 20 100 14 108 4M112 108C122 102 116 92 128 88", T.orchidee, 2.4, 0.8))); };
/** L'éclair noir : un cœur sombre cerné de lumière. */
export const FOUDRE = "M58 4 26 54H46L32 96 76 40H54L70 4Z";
export const foudreSvg = svg(100, 100, trait(FOUDRE, T.orchidee, 12, 0.35) + trait(FOUDRE, "#ff9ad0", 6) + fill(FOUDRE, "#0a0410"));
