/**
 * Plateaux de recherche, copies et quêtes, joués comme un élève : chaque
 * exercice de la bibliothèque est monté à la largeur d'un téléphone, gagné par
 * des gestes, puis regardé une fois corrigé.
 */
import { createElement, act, useState } from "react";
import { describe, expect, it } from "vitest";
import { JUGE_NAMES, PLATEAU_NAMES, QUETE_NAMES, anyBoardOf, anySolutionOf, arcadeKey, generate, grade, isBoard, isPlus, type Difficulty, type PlusBoard, type PlusSpec } from "@p2/pedagogy";
import { idealBoard, wrongBoard } from "../../../packages/pedagogy/tests/board-answers";
import { MiniNode, SCREEN, dispatch, installDom } from "./mini-dom";

const { doc, body } = installDom();
const { createRoot } = await import("react-dom/client");
const { PlusAnswer, plusFilled, plusStart, regionsOf } = await import("@/components/learning/boards-plus");
const { QuestionFields, allFilled, initialValues } = await import("@/components/learning/question-fields");
const { LocaleProvider } = await import("@/i18n/client");

type Any = ReturnType<typeof JSON.parse>;
let root: ReturnType<typeof createRoot> | null = null, box: MiniNode, value = "";
const el = (h: Any, lang: string) => { if (root) act(() => root!.unmount()); body.textContent = ""; box = doc.createElement("div"); body.appendChild(box); root = createRoot(box as never); act(() => root!.render(createElement(LocaleProvider, { locale: lang, children: h } as never))); };
function mount(s: PlusSpec, o: { lang?: "fr" | "en"; review?: string } = {}) {
  const board = anyBoardOf(s) as PlusBoard, lang = o.lang ?? "fr"; value = o.review ?? plusStart(board);
  const review = o.review === undefined ? undefined : { correct: (grade(s, o.review) as { correct: boolean }).correct, solution: anySolutionOf(s) as Any };
  function Host() { const [v, setV] = useState(value); return createElement(PlusAnswer, { board, value: v, onChange: (x: string) => { value = x; setV(x); }, disabled: !!review, lang, ...(review ? { review } : {}) }); }
  el(createElement(Host), lang); return board;
}
const svg = () => box.all((n) => n.getAttribute("data-jeu") !== null)[0]!;
const ev = (type: string, x: number, y: number) => act(() => { dispatch(svg(), type, { clientX: x, clientY: y }); });
const down = (x: number, y: number) => ev("pointerdown", x, y), move = (x: number, y: number) => ev("pointermove", x, y), up = () => ev("pointerup", 0, 0);
const attr = (k: string, v?: string) => box.all((n) => (v === undefined ? n.hasAttribute(k) : n.getAttribute(k) === v));
const click = (n: MiniNode | undefined, what: string) => { if (!n) throw new Error(`${what} absent`); act(() => { dispatch(n, "click"); }); };
const button = (label: string) => click(box.all((n) => n.nodeName === "BUTTON" && (n.getAttribute("aria-label") === label || n.textContent === label))[0], `bouton « ${label} »`);
const px = (u: number) => (u * SCREEN.width) / 340;
/** Écran ← coordonnées du plan (340 unités de large, marge 14). */
const at = (g: Any, x: number, y: number): [number, number] => { const u = 312 / (g.xmax - g.xmin), H = Math.min(340, u * (g.ymax - g.ymin) + 28), v = (H - 28) / (g.ymax - g.ymin); return [px(14 + (x - g.xmin) * u), px(14 + (g.ymax - y) * v)]; };
const readRat = (s: string) => { const [n, d] = s.split("/").map(Number); return n! / (d ?? 1); };
const curveY = (c: Any, x: number): number => { if (c.poly) return c.poly.reduceRight((s: number, k: number) => s * x + k, 0); const i = c.path.findIndex((p: Any, k: number) => k > 0 && p.x >= x), a = c.path[i - 1], b = c.path[i]; return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x); };

/** Les gestes qui mènent à une réponse donnée, pour chaque plateau. */
const PLAY: Record<PlusBoard["kind"], (b: Any, want: string) => void> = {
  shape: (b, want) => { const start = plusStart(b).split("|"); want.split("|").forEach((p, i) => { const [x0, y0] = start[i]!.split(";").map(Number), [x, y] = p.split(";").map(Number); if (start[i] === p) return; down(...at(b.grid, x0!, y0!)); const a = at(b.grid, x0!, y0!), z = at(b.grid, x!, y!); move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2); move(...z); up(); }); },
  // on touche la courbe près du bon endroit, puis on finit à la flèche du clavier
  spots: (b, want) => want.split(",").forEach((t, i) => { const x = readRat(t); button("Ajouter un repère"); for (let k = 0; k < 60 && readRat(value.split(",")[i]!) !== x; k++) act(() => { dispatch(attr("role", "slider")[i]!, "keydown", { key: readRat(value.split(",")[i]!) < x ? "ArrowRight" : "ArrowLeft" }); }); }),
  area: (b, want) => want.split(";").forEach((t, i) => { if (b.lock && i === 0) return; const x = readRat(t); for (let k = 0; k < 60 && readRat(value.split(";")[i]!) !== x; k++) act(() => { dispatch(attr("role", "slider")[i]!, "keydown", { key: readRat(value.split(";")[i]!) < x ? "ArrowRight" : "ArrowLeft" }); }); }),
  // la case suivante se choisit toute seule : on ne touche que les symboles
  signs: (b, want) => { const w = want.split("/"); b.rows.forEach((r: Any, i: number) => r.cells.forEach((c: string | null, k: number) => { if (c === null) click(attr("data-signe", w[i]![k]!)[0], `symbole ${w[i]![k]}`); })); },
  region: (_b, want) => click(attr("data-region", want)[0], "région"),
  tree: (b, want) => want.split(",").forEach((v, i) => { if (b.fixed[i] !== null) return; const k = b.tiles.findIndex((x: Any) => x.v === v); const X = px(10 + 26 + (k % 5) * 66), Y = px(262 + 28 + Math.floor(k / 5) * 44); down(X, Y); up(); }),
  witness: (b, want) => { if (want !== "vrai") want.split(";").forEach((t, i) => { const names = b.start.length === 2 ? "ab" : b.claim.kind === "poly" ? "x" : "n", read = () => Number(/= (−?\d+)/.exec(box.all((n) => n.nodeName === "SPAN" && n.textContent.startsWith(`${names[i]} = `))[0]!.textContent)![1]!.replace("−", "-")); for (let k = 0; k < 70 && read() !== Number(t); k++) button(`${names[i]} ${read() < Number(t) ? "+" : "−"}`); }); click(attr("data-verdict", want === "vrai" ? "vrai" : "faux")[0], "verdict"); },
};
const LIB = [...PLATEAU_NAMES, ...JUGE_NAMES, ...QUETE_NAMES];

describe.each(LIB.map((n) => [n] as const))("%s", (name) => {
  it("se gagne par des gestes, aux trois niveaux, et la correction se lit", () => {
    for (const d of [1, 2, 3] as Difficulty[]) for (const seed of [11, 4242]) {
      const g = generate(arcadeKey(name, "fr"), seed, d), s = g.spec, at0 = `${name} d${d} graine ${seed}`;
      if (!isBoard(s) || !isPlus(s)) continue;
      const b = mount(s), want = idealBoard(s), sent = JSON.stringify(b);
      expect(sent, `${at0} : la réponse part avec l'énoncé`).not.toMatch(/"(expected|target|truth|sample|rules|pitfalls|given|probs|why)"/);
      expect((grade(s, value || "?") as { correct?: boolean }).correct, `${at0} : gagné sans rien faire`).not.toBe(true);
      PLAY[b.kind](b, want);
      expect(grade(s, value), `${at0} : ${value} au lieu de ${want}`).toMatchObject({ correct: true });
      expect(plusFilled(b.kind, value)).toBe(true);
      expect(box.textContent).not.toMatch(/undefined|NaN|\[object/);
      mount(s, { review: value }); expect(attr("data-bonne"), `${at0} : juste, rien à corriger`).toHaveLength(0);
      const no = wrongBoard(s); mount(s, { review: no }); expect(attr("data-bonne").length + (b.kind === "witness" && s.type === "WITNESS" && s.truth ? 1 : 0), `${at0} : faux, la bonne réponse se dessine`).toBeGreaterThan(0);
      const v = value; down(150, 150); move(200, 90); up(); expect(value, "corrigé, il ne bouge plus").toBe(v);
      expect(box.textContent).not.toMatch(/undefined|NaN|\[object/);
    }
  });
});

const gen = (n: string, seed: number, d: Difficulty) => generate(arcadeKey(n as Any, "fr"), seed, d);
describe("au doigt", () => {
  it("figure : le doigt posé à côté ne fait rien sauter, la loupe s'ouvre, le point suit d'un carreau à la fois", () => {
    const s = gen("figure-milieu", 11, 1).spec as Any, b = mount(s) as Any, p = b.points.find((q: Any) => q.free), [x, y] = at(b.grid, p.x, p.y), start = value, cell = px(312 / (b.grid.xmax - b.grid.xmin)), dir = p.x < b.grid.xmax ? 1 : -1;
    down(x + 12, y + 10); expect(value).toBe(start); expect(attr("data-loupe")).toHaveLength(1); move(x + 15, y + 11); expect(value).toBe(start);
    move(x + 12 + dir * cell, y + 10); expect(value).toBe(`${p.x + dir};${p.y}`); up(); expect(attr("data-loupe")).toHaveLength(0);
  });
  it("repères : toucher la courbe en pose un, le glisser le règle, on peut le retirer", () => {
    const s = gen("repere-antecedent", 11, 1).spec as Any, b = mount(s) as Any; const y = (v: number) => Math.max(b.grid.ymin, Math.min(b.grid.ymax, curveY(b.curve, v)));
    down(...at(b.grid, 1, y(1))); up(); expect(value).toBe("1");
    const [X, Y] = at(b.grid, 1, y(1)); down(X + 6, Y); expect(value).toBe("1"); move(X + 6 + 2 * px(312 / (b.grid.xmax - b.grid.xmin)), Y); up(); expect(readRat(value)).toBeGreaterThan(1);
    down(...at(b.grid, -4, y(-4))); up(); expect(value.split(",")).toHaveLength(2); button("Retirer ce repère"); expect(value.split(",")).toHaveLength(1);
  });
  it("aire : une borne ne traverse jamais l'autre", () => {
    const s = gen("aire-integrale", 11, 1).spec as Any, b = mount(s) as Any, [a, z] = value.split(";").map(readRat);
    down(...at(b.grid, a!, 0)); move(at(b.grid, z!, 0)[0] + 200, at(b.grid, 0, 0)[1]); up();
    const [p, q] = value.split(";").map(readRat); expect(p!).toBeLessThan(q!); expect(q).toBe(z);
  });
  it("arbre : on tire une étiquette sur une branche ; lâchée ailleurs, elle revient", () => {
    const s = gen("arbre-tirage", 11, 1).spec as Any, b = mount(s) as Any, slot = [{ x: 52, y: 97 }, { x: 52, y: 165 }, { x: 207, y: 50 }, { x: 207, y: 90 }, { x: 207, y: 172 }, { x: 207, y: 212 }], open = b.fixed.map((v: Any, i: number) => (v === null ? i : -1)).filter((i: number) => i >= 0), last = open.at(-1);
    down(px(36), px(290)); move(px(120), px(200)); move(px(slot[last]!.x + 8), px(slot[last]!.y + 30)); up(); expect(value.split(",")[last]).toBe(b.tiles[0].v);
    down(px(slot[last]!.x), px(slot[last]!.y)); move(px(330), px(300)); up(); expect(value.split(",")[last]).toBe("");
    expect(plusFilled("tree", value)).toBe(false);
  });
  it("tableau : une case vide retient la réponse ; une case se corrige, au doigt comme au clavier", () => {
    const s = gen("tableau-quotient", 11, 2).spec as Any, b = mount(s) as Any; expect(plusFilled("signs", value)).toBe(false);
    PLAY.signs(b, idealBoard(s)); const good = value, first = attr("data-case")[0]!; click(first, "case"); const c = good[Number(first.getAttribute("data-case")!.split(".")[1])]!, other = c === "+" ? "-" : "+";
    act(() => { dispatch(first, "keydown", { key: other }); }); expect(value).not.toBe(good); act(() => { dispatch(first, "keydown", { key: c }); }); expect(value).toBe(good);
  });
  it("régions : tout le cadre est couvert, sans recouvrement, et chaque morceau se touche", () => {
    for (const n of ["region-systeme", "quete-couture-2"]) for (const d of [1, 2, 3] as Difficulty[]) for (let k = 1; k < 30; k++) {
      const s = gen(n, k * 97, d).spec as Any, cells = regionsOf(s.grid, s.lines), area = (ps: Any[]) => Math.abs(ps.reduce((t, p, i) => { const q = ps[(i + 1) % ps.length]; return t + p.x * q.y - q.x * p.y; }, 0)) / 2, right = cells.find((c) => c.signs === idealBoard(s))!;
      expect(cells.reduce((t, c) => t + area(c.poly), 0)).toBeCloseTo((s.grid.xmax - s.grid.xmin) * (s.grid.ymax - s.grid.ymin), 6);
      expect(area(right.poly), `${n} d${d} ${k} : région trop petite pour un doigt`).toBeGreaterThan(2.5);
    }
  });
});

describe("copie à corriger", () => {
  it("chaque ligne et le tampon se choisissent ; corrigée, la copie montre la ligne fausse et sa raison", () => {
    for (const lang of ["fr", "en"] as const) for (const seed of [3, 8, 21, 34, 55]) {
      const g = generate(arcadeKey("copie-developper", lang), seed, 2), s = g.spec as Any, q = { statement: g.statement, question: g.question, input: "choice", layout: "copy", choices: s.options, lang } as Any; let vals = initialValues(q);
      const show = (reviewed?: Any) => el(createElement(QuestionFields, { q, values: vals, onChange: (v: Any) => { vals = v; }, disabled: !!reviewed, reviewed }), lang);
      show(); expect(allFilled(q, vals)).toBe(false); expect(attr("data-choix").map((n) => n.getAttribute("data-choix"))).toEqual(s.options.map((o: Any) => o.id)); expect(box.all((n) => n.nodeName === "INPUT")).toHaveLength(s.options.length);
      vals = { _: s.options[0].id }; expect(allFilled(q, vals)).toBe(true);
      show({ options: s.options.map((o: Any) => ({ id: o.id, label: o.label, correct: o.id === s.correct, why: s.explanations[o.id] })) }); expect(box.textContent).toContain(s.explanations[s.correct === s.options.at(-1).id ? s.options[0].id : s.correct]);
    }
  });
});
