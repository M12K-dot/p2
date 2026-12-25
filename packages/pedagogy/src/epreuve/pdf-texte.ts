/**
 * Texte d'une page de PDF remis en lignes, avec les exposants, les indices et
 * les fractions que la mise en page exprime par la position des caractères.
 * Fonction pure : le PDF est lu dans le navigateur de l'élève et n'en sort pas.
 */
export type MorceauPdf = { str: string; transform: readonly number[]; width: number };
type B = { s: string; x: number; y: number; w: number; h: number; frac?: boolean };

const mediane = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return t[t.length >> 1] ?? 0; };
const fin = (b: B) => b.x + b.w;
const groupe = (s: string) => (/^[\w,.]$|^\d+$/.test(s) ? s : `(${s})`);
const quotient = (s: string) => (/^[\p{L}\d,.]+$/u.test(s) ? s : `(${s})`);

export function lignesPdf(items: readonly MorceauPdf[]): string[] {
  const tous: B[] = items.filter((i) => i.str.trim()).map((i) => {
    const [, , c = 0, d = 0, e = 0, f = 0] = i.transform;
    return { s: i.str, x: e, y: f, w: i.width, h: Math.hypot(c, d) || 1 };
  });
  if (!tous.length) return [];
  const H = mediane(tous.flatMap((b) => Array<number>(Math.min(40, b.s.length)).fill(b.h)));

  // Rangées de même ligne de base.
  const rangs: { y: number; bs: B[] }[] = [];
  for (const b of [...tous].sort((p, q) => q.y - p.y || p.x - q.x)) {
    const r = rangs.find((k) => Math.abs(k.y - b.y) < 0.12 * H && k.bs.some((z) => Math.abs(z.h - b.h) < 0.35 * H));
    if (r) r.bs.push(b); else rangs.push({ y: b.y, bs: [b] });
  }

  // Exposants et indices : plus petits, collés à droite d'un texte normal, un peu plus haut ou plus bas.
  const pris = new Set<B>(), apres = new Map<B, { haut: boolean; b: B }[]>();
  for (const r of rangs) for (const b of r.bs) {
    if (b.h > 0.86 * H) continue;
    let but: B | null = null, ecart = Infinity;
    for (const k of rangs) for (const z of k.bs) {
      if (z.h <= b.h * 1.12 || z === b) continue;
      const dy = b.y - z.y, dx = b.x - fin(z);
      if (dy > 0.75 * z.h || dy < -0.45 * z.h || Math.abs(dy) < 0.06 * z.h || dx < -0.2 * z.h || dx > 0.35 * z.h + (apres.get(z) ?? []).reduce((a, t) => a + t.b.w, 0)) continue;
      if (Math.abs(dx) < ecart) { ecart = Math.abs(dx); but = z; }
    }
    if (but) { pris.add(b); apres.set(but, [...(apres.get(but) ?? []), { haut: b.y > but.y, b }]); }
  }
  const texte = (b: B): B => {
    const l = (apres.get(b) ?? []).sort((p, q) => p.b.x - q.b.x); if (!l.length) return b;
    const bas = l.filter((t) => !t.haut).map((t) => t.b.s.trim()).join(""), haut = l.filter((t) => t.haut).map((t) => t.b.s.trim()).join("");
    // « H⁺ », « Fe²⁺ » : même écriture que le reste de P2.
    return { ...b, s: `${b.s.trimEnd()}${bas ? `_${groupe(bas)}` : ""}${haut ? `^${groupe(haut)}` : ""}`, w: Math.max(b.w, ...l.map((t) => fin(t.b) - b.x)) };
  };
  const lignes = rangs.map((r) => ({ y: r.y, bs: r.bs.filter((b) => !pris.has(b)).map(texte).sort((p, q) => p.x - q.x) })).filter((r) => r.bs.length);

  // Fractions : un numérateur au-dessus et un dénominateur au-dessous d'un trou de la ligne.
  const blocs = (r: { y: number; bs: B[] }): B[] => r.bs.reduce<B[]>((o, b) => {
    const d = o[o.length - 1];
    if (d && b.x - fin(d) < 0.7 * H) { d.s += `${b.x - fin(d) > 0.12 * H && !/\s$/.test(d.s) ? " " : ""}${b.s}`; d.w = fin(b) - d.x; } else o.push({ ...b });
    return o;
  }, []);
  const vides = new Set<object>();
  for (const m of lignes) {
    const hauts = lignes.filter((r) => r !== m && r.y > m.y + 0.25 * H && r.y < m.y + 1.15 * H), basses = lignes.filter((r) => r !== m && r.y < m.y - 0.25 * H && r.y > m.y - 1.35 * H);
    for (const u of hauts) for (const v of basses) for (const a of blocs(u)) for (const b of blocs(v)) {
      const g = Math.max(a.x, b.x), d = Math.min(fin(a), fin(b)); if (d - g < 0.6 * Math.min(a.w, b.w)) continue;
      const x0 = Math.min(a.x, b.x), x1 = Math.max(fin(a), fin(b));
      if (m.bs.some((z) => z.x < x1 - 0.1 * H && fin(z) > x0 + 0.1 * H) || !m.bs.some((z) => Math.abs(z.x - x1) < 1.6 * H || Math.abs(x0 - fin(z)) < 1.6 * H)) continue;
      if (a.s.length > 40 || b.s.length > 40) continue;
      m.bs.push({ s: `${quotient(a.s.trim())}/${quotient(b.s.trim())}`, x: x0, y: m.y, w: x1 - x0, h: H, frac: true }); m.bs.sort((p, q) => p.x - q.x);
      for (const [r, k] of [[u, a], [v, b]] as const) { r.bs = r.bs.filter((z) => z.x < k.x - 0.05 * H || fin(z) > fin(k) + 0.05 * H); if (!r.bs.length) vides.add(r); }
    }
  }

  return lignes.filter((r) => !vides.has(r) && r.bs.length).sort((p, q) => q.y - p.y).map((r) => r.bs.reduce((o, b, i) => {
    if (!i) return b.s;
    if (r.bs[i - 1]!.frac) {
      // « 1/2 » collé à « u_n » se lit (1/2)u_n ; devant un mot ou un signe, il faut une espace.
      const facteur = /^\s?(?:[a-zA-Zα-ω](?![a-zA-Zà-ÿ])|\(|√|\d)/.test(b.s), q = `${r.bs[i - 1]!.s}`;
      return facteur ? `${o.slice(0, o.length - q.length)}(${q})${b.s.trimStart()}` : `${o}${/^[.,;:)\]]/.test(b.s) ? "" : " "}${b.s.trimStart()}`;
    }
    if (b.frac && /[=+×÷−-]$/.test(o)) return `${o} ${b.s}`;
    const t = b.x - fin(r.bs[i - 1]!), sep = t > 2.2 * H ? "    " : t > 0.14 * H ? " " : "";
    return o + (/\s$/.test(o) || /^\s/.test(b.s) ? (sep.length > 1 ? sep : "") : sep) + b.s;
  }, "").replace(/\s+$/, "").replace(/^\s+/, ""));
}

/** Pages d'un PDF → texte de l'épreuve, sans numéros de page ni en-têtes répétés. */
export function textePdf(pages: readonly (readonly MorceauPdf[])[]): string {
  const l = pages.map(lignesPdf), vu = new Map<string, number>();
  for (const p of l) for (const x of new Set(p)) vu.set(x, (vu.get(x) ?? 0) + 1);
  return l.map((p, i) => p.filter((x) => !/^(?:page\s*)?\d{1,2}(?:\s*(?:\/|sur|of|-)\s*\d{1,2})?$/i.test(x) && !(i > 0 && l.length > 1 && vu.get(x) === l.length && x.length > 6)).join("\n")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
