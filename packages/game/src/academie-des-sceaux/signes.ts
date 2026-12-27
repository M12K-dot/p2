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
