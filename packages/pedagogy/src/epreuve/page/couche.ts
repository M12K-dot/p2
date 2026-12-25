/**
 * Un PDF numérisé porte souvent, sous l'image, un texte invisible deviné par le
 * scanner. Il paraît lisible mais il est faux dès qu'il y a des formules : on le
 * reconnaît ici, pour lire l'image à la place. Un vrai PDF garde son texte.
 */
import type { Ligne } from "./lecteur";

export type Operations = { fnArray: ArrayLike<number>; argsArray: ArrayLike<unknown> };
export type Couche = { /** Part de la page couverte par la plus grande image. */ image: number; /** Part du texte qui n'est pas visible. */ cache: number; /** Plus grand côté de cette image, en points d'écran ; 0 si inconnu. */ pixels: number };

const fois = (a: readonly number[], b: readonly number[]) => [a[0]! * b[0]! + a[2]! * b[1]!, a[1]! * b[0]! + a[3]! * b[1]!, a[0]! * b[2]! + a[2]! * b[3]!, a[1]! * b[2]! + a[3]! * b[3]!, a[0]! * b[4]! + a[2]! * b[5]! + a[4]!, a[1]! * b[4]! + a[3]! * b[5]! + a[5]!];
const signesDe = (a: unknown): number => (Array.isArray(a) && Array.isArray(a[0]) ? a[0].filter((x) => x && typeof x === "object").length : 1);

/** `code` : numéros des opérations de pdf.js (`OPS`), `aire` : surface de la page en points. */
export function couche(o: Operations, code: Readonly<Record<string, number>>, aire: number): Couche {
  let m = [1, 0, 0, 1, 0, 0], mode = 0, image = 0, vu = 0, cache = 0, pixels = 0; const pile: { m: number[]; mode: number }[] = [];
  const images = new Set(["paintImageXObject", "paintInlineImageXObject", "paintImageMaskXObject"].map((k) => code[k]));
  for (let i = 0; i < o.fnArray.length; i++) {
    const f = o.fnArray[i]!, a = o.argsArray[i];
    if (f === code.save || f === code.paintFormXObjectBegin) { pile.push({ m, mode }); const t = Array.isArray(a) ? a[0] : null; if (f === code.paintFormXObjectBegin && t && (t as number[]).length === 6) m = fois(m, Array.from(t as ArrayLike<number>)); }
    else if (f === code.restore || f === code.paintFormXObjectEnd) { const p = pile.pop(); if (p) { m = p.m; mode = p.mode; } }
    else if (f === code.transform && a) m = fois(m, Array.from(a as ArrayLike<number>));
    else if (f === code.setTextRenderingMode) mode = Number((a as number[] | null)?.[0] ?? 0) & 3;
    else if (images.has(f)) {
      const part = Math.min(1, Math.abs(m[0]! * m[3]! - m[1]! * m[2]!) / Math.max(1, aire)), [, w, h] = Array.isArray(a) ? a : [];
      if (part > image) { image = part; pixels = part > 0.8 && Number(w) > 0 && Number(h) > 0 ? Math.max(Number(w), Number(h)) : 0; }
      if (image > 0.7) { cache = vu; } // ce qui est écrit avant une image de toute la page est dessous
    } else if (f === code.showText) { const n = signesDe(a); vu += n; if (mode === 3) cache += n; }
  }
  return { image, cache: vu ? Math.min(1, cache / vu) : 0, pixels };
}

/** Le texte de la page ne vaut-il pas une relecture de l'image ? */
export function aRelire(c: Couche, texte: string): boolean {
  const t = texte.replace(/\s/g, ""), casse = (t.match(/[\ue000-\uf8ff\ufffd\u0000-\u001f]/g) ?? []).length;
  if (t.length < 40) return c.image > 0.2;
  return (c.image > 0.4 && c.cache > 0.5) || casse > 0.02 * t.length;
}

export type Doute = { /** La ligne telle qu'elle est dans le texte. */ texte: string; page: number; zone: Ligne["zone"] };
const MEUBLE = /^(?:page\s*\d{1,2}(?:\s*(?:\/|sur|of|-)\s*\d{0,2})?|\d{1,2}\s*\/\s*\d{1,2})$/i, ADRESSE = /(?:https?|htt)\s?:|www\.|\w\.(?:com|net|org|cm|fr)\b/i;

/** Lignes lues sur les images → texte de l'épreuve, sans pied de page ni adresse de site, avec les passages à vérifier. */
export function texteImage(pages: readonly (readonly Ligne[])[]): { texte: string; doutes: Doute[] } {
  const doutes: Doute[] = [], net = (s: string) => s.replace(/[^\p{L}\d]/gu, "").toLowerCase();
  const lues = pages.map((p, page) => p.filter((l) => !MEUBLE.test(l.texte.trim()) && !(ADRESSE.test(l.texte) && l.texte.split(/\s+/).length < 5) && !(page > 0 && net(l.texte).length > 12 && pages[0]!.slice(0, 3).some((k) => net(k.texte) === net(l.texte)))).map((l) => { if (l.doute) doutes.push({ texte: l.texte, page, zone: l.zone }); return l.texte; })).flat(); // « 1) » suivi plus bas de « ii) » est un « i) »
  lues.forEach((l, i) => { const m = /^((?:\d{1,2}\s?[.)]\s?)?)[1Il|]\)\s/.exec(l); if (m && lues.slice(i + 1, i + 7).some((x) => /^ii\)/.test(x))) { const n = `${m[1]}i) ${l.slice(m[0].length)}`; for (const d of doutes) if (d.texte === l) d.texte = n; lues[i] = n; } });
  return { texte: lues.join("\n"), doutes };
}
