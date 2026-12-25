/**
 * Lit un PDF ou une photo dans le navigateur de l'élève. Le fichier ne quitte pas
 * l'appareil : seul le texte obtenu, relu par l'élève, sera envoyé. Les lecteurs
 * ne sont chargés qu'au moment de servir, depuis P2 lui-même.
 */
import type { Boite, Gris, Ligne, Modele, Mot } from "@p2/pedagogy/page";
import { textePdf, type MorceauPdf } from "@p2/pedagogy/pdf-texte";
import lecture from "./lecture.json";

const BASE = `/lecture/${lecture.LECTURE}`;
export const MAX_FILE = 20 * 1024 * 1024;
const MAX_PAGES = 12, MAX_SCANNED = 6, SIDE = 3400, MAX_SIDE = 4600, MAX_DOUBTS = 40;
export type ReadError = "size" | "kind" | "locked" | "failed" | "empty";
export class ReadFailure extends Error { constructor(public why: ReadError) { super(why); } }
export type Progress = { kind: "loading" } | { kind: "page"; page: number; pages: number };

export const kindOf = (f: Pick<File, "type" | "name">): "PDF" | "PHOTO" | null =>
  f.type === "application/pdf" || (!f.type && /\.pdf$/i.test(f.name)) ? "PDF" : /^image\/(jpe?g|png|webp)$/.test(f.type) ? "PHOTO" : null;

/** Endroit de l'image qu'on n'est pas sûr d'avoir bien lu, à côté de la ligne à corriger. */
export type Doubt = { line: string; picture: string };
type Draw = (side: number) => Promise<HTMLCanvasElement>;
/** `native` : plus grand côté de l'image d'origine, la taille où rien n'est déformé. */
type Page = { text: string } | { draw: Draw; native: number };
/** Tailles auxquelles les formules sont relues : une lecture qui change est à vérifier. */
const SIZES = [0.88, 0.94, 1.06, 1.14];

/** Page dessinée en niveaux de gris ; les couleurs d'une photo n'aident pas à lire. */
function gray(c: HTMLCanvasElement): Gris {
  const p = c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(c.width * c.height);
  for (let i = 0, k = 0; k < d.length; i += 4, k++) d[k] = (p[i]! * 77 + p[i + 1]! * 150 + p[i + 2]! * 29) >> 8;
  return { w: c.width, h: c.height, d };
}
function canvas(g: Gris, z: Boite = { x0: 0, y0: 0, x1: g.w, y1: g.h }): HTMLCanvasElement {
  const c = document.createElement("canvas"), x = c.getContext("2d")!; c.width = z.x1 - z.x0; c.height = z.y1 - z.y0;
  const im = x.createImageData(c.width, c.height);
  for (let y = z.y0, o = 0; y < z.y1; y++) for (let i = z.x0; i < z.x1; i++, o += 4) { im.data[o] = im.data[o + 1] = im.data[o + 2] = g.d[y * g.w + i]!; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0);
  return c;
}
async function fromPhoto(file: File): Promise<Page> {
  const im = await createImageBitmap(file, { imageOrientation: "from-image" });
  return { native: Math.max(im.width, im.height), draw: async (side) => {
    const k = Math.min(3, side / Math.max(im.width, im.height)), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true })!;
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height);
    return c;
  } };
}

/** Relit des pages en image : nettoyage, mots, puis formules signe par signe. */
async function readImages(pages: Page[], lang: "fr" | "en", tell: (p: Progress) => void): Promise<{ text: string; doubts: Doubt[] }> {
  tell({ kind: "loading" });
  const [{ createWorker, OEM }, P, modele] = await Promise.all([import("tesseract.js"), import("@p2/pedagogy/page"), import("@p2/pedagogy/signes.json")]);
  const lecteur = P.lecteur(P.signes(modele.default as unknown as Modele));
  const w = await createWorker(lang === "en" ? "eng" : "fra", OEM.LSTM_ONLY, { workerPath: `${BASE}/tesseract.worker.js`, corePath: BASE, langPath: BASE, workerBlobURL: false, gzip: true });
  try {
    const lues: Ligne[][] = [], grises: (Gris | null)[] = [];
    for (const [i, page] of pages.entries()) {
      tell({ kind: "page", page: i + 1, pages: pages.length });
      if ("text" in page) { lues.push(page.text.split("\n").map((texte) => ({ texte, doute: false, sur: 1, zone: { x0: 0, y0: 0, x1: 0, y1: 0 } }))); grises.push(null); continue; }
      const side = page.native >= 2400 && page.native <= MAX_SIDE ? page.native : SIDE; let g = gray(await page.draw(side)); const force = P.forces(g);
      if (force.length) g = gray(await page.draw(Math.min(MAX_SIDE, Math.round(1.5 * side))));
      let e = P.preparer(g, force[0]);
      // petites lettres : la page est redessinée plus grand, jusqu'à la taille où les signes se distinguent
      if (e.X < 16 && e.taches.length > 50) { g = gray(await page.draw(Math.min(MAX_SIDE, Math.round((side * 22) / e.X)))); e = P.preparer(g, force[0]); }
      const { data } = await w.recognize(canvas(P.dessiner(e)), {}, { text: true, blocks: true });
      const boite = (b: { bbox: Boite }) => ({ x0: b.bbox.x0, y0: b.bbox.y0, x1: b.bbox.x1, y1: b.bbox.y1 });
      const mots: Mot[] = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words.map((m) => ({ ...boite(m), t: m.text, c: m.confidence, s: m.symbols.map((s) => ({ ...boite(s), t: s.text, c: s.confidence })) })))));
      const lectures = [{ k: 1, lignes: lecteur.lignes(e, mots) }, ...SIZES.map((k, j) => ({ k, lignes: lecteur.lignes(P.preparer(P.agrandir(g, k), force[j + 1]), P.motsA(mots, k)) }))];
      lues.push(P.accorder(lectures, force.length > 0)); grises.push(e.gris);
    }
    const { texte, doutes } = P.texteImage(lues), doubts: Doubt[] = [];
    for (const d of doutes.slice(0, MAX_DOUBTS)) {
      const g = grises[d.page]; if (!g) continue; const m = Math.round(0.35 * (d.zone.y1 - d.zone.y0)) + 6;
      doubts.push({ line: d.texte, picture: canvas(g, { x0: Math.max(0, d.zone.x0 - 2 * m), y0: Math.max(0, d.zone.y0 - m), x1: Math.min(g.w, d.zone.x1 + 2 * m), y1: Math.min(g.h, d.zone.y1 + m) }).toDataURL("image/jpeg", 0.75) });
    }
    return { text: texte, doubts };
  } finally { await w.terminate(); }
}

async function readPdf(file: File, lang: "fr" | "en", tell: (p: Progress) => void): Promise<Read> {
  const [pdfjs, { aRelire, couche }] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), import("@p2/pedagogy/page")]);
  pdfjs.GlobalWorkerOptions.workerSrc = `${BASE}/pdf.worker.js`;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true, wasmUrl: `${BASE}/wasm/`, standardFontDataUrl: `${BASE}/standard_fonts/` } as Parameters<typeof pdfjs.getDocument>[0]);
  let doc: Awaited<typeof task.promise>;
  try { doc = await task.promise; } catch (e) { throw new ReadFailure((e as Error)?.name === "PasswordException" ? "locked" : "failed"); }
  try {
    const n = Math.min(doc.numPages, MAX_PAGES), items: MorceauPdf[][] = [], images: boolean[] = [], natives: number[] = [];
    for (let i = 1; i <= n; i++) {
      tell({ kind: "page", page: i, pages: n });
      const page = await doc.getPage(i), v = page.getViewport({ scale: 1 }), l = (await page.getTextContent()).items.filter((x) => "str" in x) as unknown as MorceauPdf[];
      const c = couche(await page.getOperatorList(), pdfjs.OPS, v.width * v.height);
      items.push(l); natives.push(c.pixels); images.push(aRelire(c, l.map((x) => x.str).join("")));
    }
    const text = textePdf(items), maigre = text.replace(/\s/g, "").length <= 40 * n;
    if (!maigre && !images.some(Boolean)) return { text, source: "PDF", doubts: [] };
    // page numérisée : le texte rangé sous l'image est deviné par le scanner, on relit l'image
    let scans = 0;
    const pages: Page[] = items.flatMap((l, i): Page[] => {
      if (!images[i] && !maigre) return [{ text: textePdf([l]) }];
      if (++scans > MAX_SCANNED) return [];
      return [{ native: natives[i]!, draw: async (side) => {
        const page = await doc.getPage(i + 1), v = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: Math.min(8, side / Math.max(v.width, v.height)) }), c = document.createElement("canvas");
        c.getContext("2d", { willReadFrequently: true }); c.width = Math.round(view.width); c.height = Math.round(view.height);
        await page.render({ canvas: c, viewport: view }).promise;
        return c;
      } }];
    });
    return { ...(await readImages(pages, lang, tell)), source: "PHOTO" };
  } finally { await task.destroy(); }
}

export type Read = { text: string; source: "PDF" | "PHOTO"; doubts: Doubt[] };
export async function readPaper(file: File, lang: "fr" | "en", tell: (p: Progress) => void): Promise<Read> {
  const kind = kindOf(file);
  if (!kind) throw new ReadFailure("kind");
  if (file.size > MAX_FILE) throw new ReadFailure("size");
  try {
    const r: Read = kind === "PDF" ? await readPdf(file, lang, tell) : { ...(await readImages([await fromPhoto(file)], lang, tell)), source: "PHOTO" };
    if (!r.text.trim()) throw new ReadFailure("empty");
    return { ...r, text: r.text.trim() };
  } catch (e) { if (e instanceof ReadFailure) throw e; console.error(e); throw new ReadFailure("failed"); }
}
