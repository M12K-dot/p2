/** Planche des vignettes et des pièces des neuf derniers modes : npx tsx dev/banc/vignettes.mts <fichier.png> */
import sharp from "sharp";
import { PIECE_NEUF, VIGNETTE_NEUF } from "../../../../apps/web/src/components/univers/furtif/art-neuf";
const put = (o: Record<string, string>, w: number, y: number, per: number) => Promise.all(Object.values(o).map(async (s, i) => ({ input: await sharp(Buffer.from(s)).resize(w).png().toBuffer(), left: (i % per) * (w + 12), top: y + Math.floor(i / per) * (w * 0.75 + 12) })));
await sharp({ create: { width: 1320, height: 1190, channels: 3, background: "#d9b987" } }).composite([...(await put(VIGNETTE_NEUF, 428, 0, 3)), ...(await put(PIECE_NEUF, 130, 1010, 9))]).png().toFile(process.argv[2]!);
