import sharp from "sharp";
import { artisanSvg, TISON, FUMERON } from "../src/age-de-l-etincelle/artisans";
import { at, svg, inner, beams, M } from "../src/age-de-l-etincelle/mineral";
let s = `<rect width="1200" height="640" fill="${M.ciel}"/>`; const T = ["marteau","pioche","souffleur","sac","fiole","cle"] as const;
for (let i = 0; i < 24; i++) s += at((i % 12) * 98 + 6, Math.floor(i / 12) * 150 + 20, inner(artisanSvg({ hair: i % 8, hairColor: i % 6, skin: (i * 3) % 4, eyes: i % 4, mark: (i + 2) % 5, outfit: i % 5 }, { tool: i % 3 === 0 ? undefined : T[i % 6], dos: i > 19, team: i > 15 ? M.cobalt : undefined })));
s += at(20, 330, inner(TISON), { s: 1.4 }) + at(230, 420, inner(FUMERON), { s: 1.4 }) + at(400, 340, beams("La Guerre des inventions", { u: 7 }).body)+ at(400, 440, beams("Expédition Wok nxz", { u: 9 , fill: M.soufre}).body);
await sharp(Buffer.from(svg(1200, 640, s))).png().toFile("/tmp/bench/sheet2.png");
