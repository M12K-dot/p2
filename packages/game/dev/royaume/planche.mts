/** Assemble des photos : npx tsx dev/royaume/planche.mts sortie.png colonnes largeur image… */
import sharp from "sharp";
const [out, cols, lw, ...files] = process.argv.slice(2), C = Number(cols), W = Number(lw), m = await sharp(files[0]!).metadata(), H = Math.round((W * m.height!) / m.width!), G = 10, rows = Math.ceil(files.length / C);
const parts = await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(W, H, { fit: "contain", background: "#1f0d3d" }).png().toBuffer(), left: G + (i % C) * (W + G), top: G + Math.floor(i / C) * (H + G) })));
await sharp({ create: { width: C * (W + G) + G, height: rows * (H + G) + G, channels: 3, background: "#1f0d3d" } }).composite(parts).png().toFile(out!);
