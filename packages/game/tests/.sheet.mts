import sharp from "sharp";
import { OBJETS } from "/home/user/p2/packages/game/src/age-de-l-etincelle/objets";
import { at, svg, beams, M } from "/home/user/p2/packages/game/src/age-de-l-etincelle/mineral";
const ks = Object.keys(OBJETS), n = 10, z = 130; let s = `<rect width="${n*z}" height="${Math.ceil(ks.length/n)*z+240}" fill="${M.ciel}"/>`;
ks.forEach((k, i) => { s += at((i % n) * z + 15, Math.floor(i / n) * z + 10, (OBJETS as any)[k]) + `<text x="${(i%n)*z+60}" y="${Math.floor(i/n)*z+126}" font-size="12" text-anchor="middle" font-family="Inter">${k}</text>`; });
const y = Math.ceil(ks.length/n)*z; const a = beams("L'Âge de l'Étincelle", { u: 9 }), c = beams("Forge Québec 2345 Jawxz", { u: 8, fill: M.soufre, rivet: M.cuivre }); s += at(10, y, a.body) + at(10, y + 110, c.body);
await sharp(Buffer.from(svg(n * z, y + 240, s))).png().toFile("/tmp/bench/sheet.png");
