import sharp from "sharp"; import { GlobalFonts, createCanvas, loadImage } from "@napi-rs/canvas";
import { UNIVERSES } from "../../../pedagogy/src/index";
GlobalFonts.registerFromPath("../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2", "Archivo Variable");
const [out, dir] = process.argv.slice(2), modes = UNIVERSES.find((u) => u.code === "royaume-des-regles")!.modes as { code: string; name?: string; title?: string }[], W = 390, H = 330, G = 14, T = 42, C = 5, top = 92;
const c = createCanvas(C * (W + G) + G, top + 3 * (H + T + G) + G), x = c.getContext("2d"); x.fillStyle = "#1f0d3d"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#ffe14a"; x.font = "800 46px 'Archivo Variable'"; x.textBaseline = "middle"; x.fillText("Le Royaume des Règles : les 15 modes", G + 4, top / 2);
for (const [i, m] of modes.entries()) { const X = G + (i % C) * (W + G), Y = top + Math.floor(i / C) * (H + T + G); x.drawImage(await loadImage(`${dir}/${m.code}.png`), X, Y, W, H); x.fillStyle = "#fff6e5"; x.font = "800 23px 'Archivo Variable'"; x.fillText(String(m.name ?? m.title), X + 2, Y + H + T / 2); }
await sharp(await c.encode("png")).png({ compressionLevel: 9 }).toFile(out!);
