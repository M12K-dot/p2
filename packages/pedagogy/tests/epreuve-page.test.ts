/** Lecture d'une page scannée : un vrai sujet du Probatoire (série C/E, 2025) sert de référence. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { analyser, decouper } from "../src/epreuve";
import { type Mot, type Modele, accorder, agrandir, aRelire, couche, forces, lecteur, motsA, preparer, signes, texteImage } from "../src/epreuve/page";
import { malFormee, redresser } from "../src/epreuve/page/forme";

const lire = (f: string) => readFileSync(path.resolve(__dirname, f), "utf8");
const V = "\u20d7", sujet = lire("fixtures/probatoire-ce-2025.txt"), C = { locale: "fr" as const, classe: { curriculum: "CM-FR", level: "PREMIERE", track: "C" }, matiere: "MATH" as const };

describe("page scannée", () => {
  type Boite4 = [number, number, number, number, string, number];
  const f = JSON.parse(lire("fixtures/page-exercice.json")) as { w: number; h: number; bits: string; mots: [...Boite4, Boite4[]][] };
  const b = gunzipSync(Buffer.from(f.bits, "base64")), W = Math.ceil(f.w / 8), g = { w: f.w, h: f.h, d: Uint8Array.from({ length: f.w * f.h }, (_, i) => ((b[Math.floor(i / f.w) * W + ((i % f.w) >> 3)]! >> (7 - ((i % f.w) & 7))) & 1 ? 0 : 255)) };
  const mot = ([x0, y0, x1, y1, t, c]: readonly [number, number, number, number, string, number]) => ({ x0, y0, x1, y1, t, c }), mots: Mot[] = f.mots.map(([a, d, e, h, t, c, s]) => ({ ...mot([a, d, e, h, t, c]), s: s.map(mot) }));
  const l = lecteur(signes(JSON.parse(lire("../src/epreuve/page/signes.json")) as Modele)), lignes = accorder([1, 0.88, 0.94, 1.06, 1.14].map((k) => ({ k, lignes: l.lignes(preparer(agrandir(g, k)), motsA(mots, k)) })));
  const texte = lignes.map((x) => x.texte).join("\n");

  it("lit vecteurs, ensembles et barèmes de l'exercice 1", () => {
    expect(texte).toContain(`f(xi${V} + yj${V}) = (x + y)i${V} + (x - y)j${V}`);
    expect(texte).toContain(`F = {u${V} ∈ E, f(u${V}) = 3u${V}} est un sous-espace vectoriel de E`);
    expect(texte).toContain(`B = (i${V};j${V})`);
    expect(decouper(texte).map((q) => [q.repere, q.points])).toEqual([["Exercice 1, 1.", 1], ["Exercice 1, 2.", 0.5], ["Exercice 1, 3. i)", 0.5], ["Exercice 1, 3. ii)", 0.25], ["Exercice 1, 4.", 0.75]]);
  });
  it("donne la place de chaque ligne, pour la montrer à côté du texte", () => { for (const x of lignes) { expect(x.zone.y1).toBeGreaterThan(x.zone.y0); expect(x.zone.x1).toBeLessThanOrEqual(f.w); } });
});

describe("tableaux, matrices et scans flous", () => {
  const f = JSON.parse(lire("fixtures/page-tableau.json")) as { w: number; h: number; bits: string }, b = gunzipSync(Buffer.from(f.bits, "base64")), W = Math.ceil(f.w / 8);
  const g = { w: f.w, h: f.h, d: Uint8Array.from({ length: f.w * f.h }, (_, i) => ((b[Math.floor(i / f.w) * W + ((i % f.w) >> 3)]! >> (7 - ((i % f.w) & 7))) & 1 ? 0 : 255)) };
  const l = lecteur(signes(JSON.parse(lire("../src/epreuve/page/signes.json")) as Modele));
  it("lit un tableau case par case, signes moins compris", () => {
    const e = preparer(g), rangs = l.lignes(e, []).filter((x) => x.rangee).map((x) => x.texte.split(" | ").slice(1));
    expect(e.tableaux.map((t) => t.map((r) => r.length))).toEqual([[4, 4]]); expect(rangs).toEqual([["[40;45[", "50", "-15,2"], ["16", "20", "24"]]);
  });
  it("lit une matrice rangée par rangée", () => { expect(l.lignes(preparer(g), []).map((x) => x.texte).join("\n")).toContain("(2 1 ; 5 4)"); });
  it("accentue un scan flou, laisse une page nette", () => {
    const bave = { ...g, d: new Uint8Array(g.d) }; for (let t = 0; t < 3; t++) { const s = Uint8Array.from(bave.d); for (let y = 2; y < g.h - 2; y++) for (let x = 2; x < g.w - 2; x++) { let n = 0; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) n += s[(y + v) * g.w + x + u]!; bave.d[y * g.w + x] = n / 25; } }
    expect(forces(g)).toEqual([]); expect(forces(bave)).toHaveLength(5);
  });
  it("corrige le signe d'une constante connue, signale un autre écart", () => {
    expect(redresser("h = 6,62. 10^34 J.s")).toBe("h = 6,62. 10^(-34) J.s"); expect(redresser("a = 6,5 × 10^34")).toBe("a = 6,5 × 10^34");
    expect(malFormee("il y a 6,02 × 10^13 molécules")).toBe(true); expect(malFormee("il y a 6,02 × 10^(23) molécules")).toBe(false);
  });
  it("suit les déliés d'une encre pâle sans épaissir une encre grasse", () => {
    const w = 900, h = 1200, trait = (v: number, fond = 255) => { const d = new Uint8Array(w * h).fill(fond); for (let k = 0; k < 40; k++) for (let y = 0; y < 60; y++) for (let x = 0; x < 12; x++) { const X = 40 + (k % 10) * 80 + x, Y = 100 + Math.floor(k / 10) * 200 + y, bord = Math.min(x, 11 - x); d[Y * w + X] = y > 25 && y < 35 ? (bord < 5 ? 240 : v) : bord < 3 ? 150 : 40; } return { w, h, d }; };
    const morceaux = (f: number) => preparer(trait(195), f).taches.length; expect(morceaux(-1)).toBeLessThan(morceaux(0));
  });
  it("corrige les restes d'un trait cassé, sans toucher une écriture juste", () => {
    expect(redresser("On a g(.x) = .x^3 - .x sur ]l,+∞[")).toBe("On a g(x) = x^3 - x sur ]1;+∞["); expect(redresser("la fonction /1 définie par /1(x) = 2x")).toBe("la fonction h définie par h(x) = 2x");
    expect(redresser("la suite (U ; n) définie pour tout n de N")).toBe("la suite (U_n) définie pour tout n de ℕ"); expect(redresser("le repère (0;1,J).")).toBe("le repère (O;I,J)."); expect(redresser("est I = 0,25 A. (2P^t}")).toBe("est I = 0,25 A. (2pt)"); expect(redresser("la nature ? [0,5pt]")).toBe("la nature ? [0,5pt]");
    expect(redresser("m, = 250 g et m_2 = 300 g")).toBe("m_1 = 250 g et m_2 = 300 g"); expect(malFormee("la chaleur θ, = 18 °C")).toBe(true); expect(redresser("Le point A(2, 1) et la note 3 /1 pt")).toBe("Le point A(2, 1) et la note 3 /1 pt");
  });
  it("remet barèmes, ions, unités et intégrales dans l'écriture d'usage", () => {
    expect(redresser("Calculer la fem E.    1p_t")).toBe("Calculer la fem E.    1pt"); expect(redresser("0 ≤ F(x) ≤ √2.    0,(5pt)")).toBe("0 ≤ F(x) ≤ √2.    0,5pt"); expect(redresser("F(x) = J_1^xf(t) dt.")).toBe("F(x) = ∫_1^xf(t) dt.");
    expect(redresser("Ag+ + Sn → Ag + Sn^2+ + X")).toBe("Ag^+ + Sn → Ag + Sn^(2+) + X"); expect(redresser("C_0 = 0,1 mol,L^(-I)")).toBe("C_0 = 0,1 mol.L^(-1)"); expect(malFormee("Démontrer que lim g(x) = +∞")).toBe(true); expect(malFormee("lim_(x→+∞) g(x) = 0 sur ]1;+∞[")).toBe(false);
  });
  it("donne à chaque réponse son propre barème", () => {
    expect(decouper("Exercice 1\n1. En déduire que la suite u est :\ni) décroissante ; 0,5 pt\nii) convergente. 0,5 pt").map((q) => q.points)).toEqual([0.5, 0.5]);
    expect(decouper("Exercice 1\n1. Résoudre les inéquations suivantes :\ni) f'(x) ≤ 0\nii) f(x) ≥ 6. 2 × 0,5 pt").map((q) => q.points)).toEqual([0.5, 0.5]);
  });
  it("numérote un exercice dont le numéro est mal imprimé", () => { expect(decouper("Exercice 1 : savoirs\n1. Définir un photon. (1pt)\nExercice : application\n1. Calculer la puissance. (2pt)").map((q) => [q.repere, q.points])).toEqual([["Exercice 1, 1.", 1], ["Exercice 2, 1.", 2]]); });
  it("remet le point-virgule d'un intervalle et la parenthèse d'une base", () => { expect(redresser("[2:3[")).toBe("[2;3["); expect(redresser(`la base √u, v${V})`)).toBe(`la base (u${V}, v${V})`); });
});

describe("texte caché sous un scan", () => {
  const code = { save: 1, restore: 2, transform: 3, setTextRenderingMode: 4, showText: 5, paintImageXObject: 6, paintFormXObjectBegin: 7, paintFormXObjectEnd: 8 };
  const ops = (l: [number, unknown][]) => ({ fnArray: l.map((x) => x[0]), argsArray: l.map((x) => x[1]) }), page: [number, unknown] = [3, [600, 0, 0, 800, 0, 0]], mots: [number, unknown] = [5, [[{}, {}, {}, 12, {}]]];
  const long = "un texte assez long pour une page entière d'épreuve de maths";
  it("relit l'image d'un scan, garde le texte d'un vrai PDF", () => {
    const scan = couche(ops([[1, null], page, [6, ["i", 2513, 3251]], [2, null], [4, [3]], mots]), code, 480_000);
    expect(scan).toEqual({ image: 1, cache: 1, pixels: 3251 }); expect(aRelire(scan, long)).toBe(true);
    expect(aRelire(couche(ops([mots, [1, null], page, [6, ["i", 10, 10]], [2, null]]), code, 480_000), long)).toBe(true);
    expect(aRelire(couche(ops([[1, null], page, [6, ["fond", 100, 100]], [2, null], mots]), code, 480_000), long)).toBe(false);
    expect(aRelire(couche(ops([[1, null], [3, [60, 0, 0, 60, 0, 0]], [6, ["logo", 90, 90]], [2, null], mots]), code, 480_000), long)).toBe(false);
  });
  it("relit aussi une page sans texte ou au texte illisible", () => { expect(aRelire({ image: 0.9, cache: 0, pixels: 0 }, "")).toBe(true); expect(aRelire({ image: 0, cache: 0, pixels: 0 }, "")).toBe(false); expect(aRelire({ image: 0, cache: 0, pixels: 0 }, `${long}\ue001\ue002\ue003\ue004`)).toBe(true); });
});

describe("formules mal formées", () => {
  it("signale ce qui ne peut pas être une formule", () => {
    for (const s of [`F = (Te E, f(u${V}) = 3u${V}} est un sous-espace`, `f(xt${V} + yg${V}) = (x -F y)i${V} + (x - y)}.`, "h = 6,63 × 10^(-M) J.s", "x = = 3", "(1/)", "suite (v_(II))", "un taux d'int4r4t"]) expect(malFormee(s), s).toBe(true);
  });
  it("laisse passer les écritures justes", () => {
    for (const s of sujet.split("\n").filter(Boolean)) expect(malFormee(s), s).toBe(false);
    for (const s of ["1. a) Résoudre dans ]0 ; +∞[ : x^2 = 4", "4. ii) f(x) = (x^2-2x+2)/(x-1)", "[Cr2O7]^(2-) + 14H^+", "2) b- Calculer U_1"]) expect(malFormee(s), s).toBe(false);
  });
  it("remet les écritures d'usage", () => {
    expect(redresser("1n(x) + s1n x")).toBe("ln(x) + sin x"); expect(redresser(`(0, i${V}, J${V})`)).toBe(`(O, i${V}, j${V})`); expect(redresser("U_I = 3 et U_2 = 5")).toBe("U_1 = 3 et U_2 = 5");
    expect(redresser("C = 2,510^(-3) mol/L")).toBe("C = 2,5·10^(-3) mol/L"); expect(redresser("P(X = 2) et x > 0")).toBe("P(X = 2) et x > 0"); expect(redresser("Le courant I = 2 A")).toBe("Le courant I = 2 A");
  });
});

describe("accord entre plusieurs lectures", () => {
  const zone = { x0: 0, y0: 0, x1: 100, y1: 20 }, dit = (t: string[], doute = false) => accorder(t.map((texte) => ({ k: 1, lignes: [{ texte, doute, zone, sur: 1 }] })))[0]!;
  it("vote signe par signe et signale un désaccord", () => {
    expect(dit(["f(x) = 2x + 3", "f(x) = 2x + 3", "f(x) = 2x + 3"])).toMatchObject({ texte: "f(x) = 2x + 3", doute: false });
    expect(dit(["f(x) = 2z + 3", "f(x) = 2x + 3", "f(x) = 2x + 8", "f(x) = 2x + 3", "f(z) = 2x + 3"])).toMatchObject({ texte: "f(x) = 2x + 3", doute: true });
    expect(dit(["Calculer la norme", "Calculer la norme", "Calculer 1a norme", "Calculer la norme", "Calculer la norme"])).toMatchObject({ texte: "Calculer la norme", doute: false }); // une phrase tolère une voix de travers, une formule non
    expect(dit(["f(x) = 2z + 3", "f(x) = 2x + 3", "f(x) = 2z + 3", "f(x) = 2x + 3", "f(x) = 2x + 3"])).toMatchObject({ texte: "f(x) = 2x + 3", doute: true });
    expect(dit(["(Te E, 3u}", "(Te E, 3u}", "(Te E, 3u}"]).doute).toBe(true);
  });
  it("retire pied de page et adresse de site, et garde les passages à vérifier", () => {
    const l = (texte: string, doute = false) => ({ texte, doute, zone, sur: 1 }), r = texteImage([[l("4. 1) Justifier. 1 pt"), l("ii) Déterminer.", true), l("Page 1 sur 2"), l(",http://un-site.com")], [l("Exercice 4")]]);
    expect(r.texte).toBe("4. i) Justifier. 1 pt\nii) Déterminer.\nExercice 4"); expect(r.doutes.map((d) => [d.texte, d.page])).toEqual([["ii) Déterminer.", 0]]);
  });
});

describe("Probatoire C/E 2025, transcrit d'après l'image", () => {
  const q = analyser(sujet, C), rep = (r: string) => q.find((x) => x.repere === r)?.corrige?.reponse ?? null;
  it("retrouve les 24 questions et le barème entier", () => {
    expect(q).toHaveLength(24); expect(q.reduce((s, x) => s + (x.points ?? 0), 0)).toBe(20);
    expect(q.map((x) => x.repere).filter((r) => r.startsWith("Exercice 3"))).toEqual(["Exercice 3, 1.", "Exercice 3, 2.", "Exercice 3, 3.", "Exercice 3, 4. i)", "Exercice 3, 4. ii)"]);
    for (const x of q) expect(x.enonce).not.toMatch(/Série|Epreuve :/);
  });
  it("ne donne que des réponses vérifiées", () => {
    expect(rep("Exercice 2, 2. a)")).toBe("ℝ \\ {1}"); expect(rep("Exercice 4, 2.")).toBe("tan π/6 = √3/3"); expect(rep("Exercice 4, 3. a)")).toBe("S = {π/6}");
    expect(rep("Exercice 2, 2. b)")).toBe("x = 1 ; y = x − 1"); expect(rep("Exercice 2, 2. e)")).toContain("décroissante sur ]0 ; 1[ et sur ]1 ; 2[");
    // la clôture suit l'ensemble des points M (cercle de rayon 3,9 m), pas le bord du ring (31,2 m)
    expect(rep("PARTIE B, 3.")).toBe("24,49 m");
  });
  it("ne prend pas un endomorphisme pour une suite", () => { expect(q[0]!.candidats[0]?.competence).not.toBe("suite-terme"); });
});
