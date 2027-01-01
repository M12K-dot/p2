/** Assemble des images en planche : npx tsx dev/cites/montage.mts sortie.png colonnes largeur a.png b.png … */
import sharp from "sharp";
const [out, cols, w, ...f] = process.argv.slice(2), W = Number(w), C = Number(cols), imgs = await Promise.all(f.map(async (x) => sharp(x).resize({ width: W }).png().toBuffer({ resolveWithObject: true }))), g = 10, H = Math.max(...imgs.map((i) => i.info.height)), R = Math.ceil(imgs.length / C);
await sharp({ create: { width: C * (W + g) + g, height: R * (H + g) + g, channels: 3, background: "#241a45" } }).composite(imgs.map((i, k) => ({ input: i.data, left: g + (k % C) * (W + g), top: g + Math.floor(k / C) * (H + g) }))).png().toFile(out!);
