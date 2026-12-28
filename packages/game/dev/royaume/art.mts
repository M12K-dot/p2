/** Planche des dessins : npx tsx dev/royaume/art.mts sortie.png */
import sharp from "sharp";
import * as O from "../../src/royaume-des-regles/pions";
import { C, at, inner } from "../../src/royaume-des-regles/bois";
const list: string[] = [...Array.from({ length: 10 }, (_, i) => O.pionSvg({ hair: i % 8, hairColor: (i * 5 + 1) % 6, skin: i % 4, eyes: i % 4, mark: i % 5, outfit: (i * 2) % 5 }, i > 7 ? i - 8 : undefined)), O.DAME, O.NUL];
const extra = process.argv[3] ? Object.values((await import(process.argv[3])) as Record<string, unknown>).flatMap((x) => (typeof x === "string" && x.startsWith("<svg") ? [x] : Array.isArray(x) || (typeof x === "object" && x) ? Object.values(x).filter((y): y is string => typeof y === "string" && y.startsWith("<svg")) : [])) : [];
const all = process.argv[3] ? extra : list, cols = process.argv[3] ? 12 : 8, S = process.argv[3] ? 118 : 170, rows = Math.ceil(all.length / cols);
const body = all.map((s, i) => { const m = /width="([\d.]+)" height="([\d.]+)"/.exec(s)!, k = Math.min((S - 16) / +m[1]!, (S - 16) / +m[2]!); return `<g transform="translate(${(i % cols) * S + 8} ${Math.floor(i / cols) * S + 8}) scale(${k})">${inner(s)}</g>`; }).join("");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * S}" height="${rows * S}"><rect width="100%" height="100%" fill="${C.ciel}"/>${body}</svg>`)).png().toFile(process.argv[2]!);
void at;
