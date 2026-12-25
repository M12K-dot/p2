/**
 * Lit un PDF ou une photo dans le navigateur de l'élève. Le fichier ne quitte pas
 * l'appareil : seul le texte obtenu, relu par l'élève, sera envoyé. Les lecteurs
 * ne sont chargés qu'au moment de servir, depuis P2 lui-même.
 */
import { textePdf, type MorceauPdf } from "@p2/pedagogy/pdf-texte";
import lecture from "./lecture.json";

const BASE = `/lecture/${lecture.LECTURE}`;
export const MAX_FILE = 20 * 1024 * 1024;
const MAX_PAGES = 12, MAX_SCANNED = 6, SIDE = 2000;
export type ReadError = "size" | "kind" | "locked" | "failed" | "empty";
export class ReadFailure extends Error { constructor(public why: ReadError) { super(why); } }
export type Progress = { kind: "loading" } | { kind: "page"; page: number; pages: number };

export const kindOf = (f: Pick<File, "type" | "name">): "PDF" | "PHOTO" | null =>
  f.type === "application/pdf" || (!f.type && /\.pdf$/i.test(f.name)) ? "PDF" : /^image\/(jpe?g|png|webp)$/.test(f.type) ? "PHOTO" : null;

/** Photo ramenée à une taille lisible, en gris, contraste étiré : l'encre devient noire et le papier blanc. */
async function prepared(src: ImageBitmap | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const k = Math.min(1, SIDE / Math.max(src.width, src.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(src, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, h = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) h[(d[i]! * 77 + d[i + 1]! * 150 + d[i + 2]! * 29) >> 8]!++;
  const at = (q: number) => { let n = 0; for (let v = 0; v < 256; v++) if ((n += h[v]!) >= (q * d.length) / 4) return v; return 255; };
  const lo = at(0.02), hi = Math.max(lo + 30, at(0.6));
  for (let i = 0; i < d.length; i += 4) { const v = ((d[i]! * 77 + d[i + 1]! * 150 + d[i + 2]! * 29) >> 8), w = Math.max(0, Math.min(255, ((v - lo) * 255) / (hi - lo))); d[i] = d[i + 1] = d[i + 2] = w; }
  g.putImageData(im, 0, 0);
  return c;
}

async function ocr(pages: (() => Promise<HTMLCanvasElement>)[], lang: "fr" | "en", tell: (p: Progress) => void): Promise<string> {
  tell({ kind: "loading" });
  const { createWorker, OEM } = await import("tesseract.js");
  const w = await createWorker(lang === "en" ? "eng" : "fra", OEM.LSTM_ONLY, { workerPath: `${BASE}/tesseract.worker.js`, corePath: BASE, langPath: BASE, workerBlobURL: false, gzip: true });
  try {
    const out: string[] = [];
    for (const [i, page] of pages.entries()) { tell({ kind: "page", page: i + 1, pages: pages.length }); out.push((await w.recognize(await page())).data.text); }
    return out.join("\n");
  } finally { await w.terminate(); }
}

async function readPdf(file: File, lang: "fr" | "en", tell: (p: Progress) => void): Promise<{ text: string; scanned: boolean }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = `${BASE}/pdf.worker.js`;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true } as Parameters<typeof pdfjs.getDocument>[0]);
  let doc: Awaited<typeof task.promise>;
  try { doc = await task.promise; } catch (e) { throw new ReadFailure((e as Error)?.name === "PasswordException" ? "locked" : "failed"); }
  try {
    const n = Math.min(doc.numPages, MAX_PAGES), pages: MorceauPdf[][] = [];
    for (let i = 1; i <= n; i++) { tell({ kind: "page", page: i, pages: n }); pages.push((await (await doc.getPage(i)).getTextContent()).items.filter((x) => "str" in x) as unknown as MorceauPdf[]); }
    const text = textePdf(pages);
    if (text.replace(/\s/g, "").length > 40 * n) return { text, scanned: false };
    // un PDF fait de photos n'a pas de texte : on lit ses pages comme des images
    const scans = Array.from({ length: Math.min(n, MAX_SCANNED) }, (_, i) => async () => {
      const page = await doc.getPage(i + 1), v = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: Math.min(3, SIDE / Math.max(v.width, v.height)) }), c = document.createElement("canvas");
      c.width = Math.round(view.width); c.height = Math.round(view.height);
      await page.render({ canvas: c, viewport: view }).promise;
      return prepared(c);
    });
    return { text: await ocr(scans, lang, tell), scanned: true };
  } finally { await task.destroy(); }
}

export async function readPaper(file: File, lang: "fr" | "en", tell: (p: Progress) => void): Promise<{ text: string; source: "PDF" | "PHOTO" }> {
  const kind = kindOf(file);
  if (!kind) throw new ReadFailure("kind");
  if (file.size > MAX_FILE) throw new ReadFailure("size");
  try {
    const r = kind === "PDF" ? await readPdf(file, lang, tell) : { text: await ocr([async () => prepared(await createImageBitmap(file, { imageOrientation: "from-image" }))], lang, tell), scanned: true };
    if (!r.text.trim()) throw new ReadFailure("empty");
    return { text: r.text.trim(), source: r.scanned ? "PHOTO" : "PDF" };
  } catch (e) { if (e instanceof ReadFailure) throw e; console.error(e); throw new ReadFailure("failed"); }
}
