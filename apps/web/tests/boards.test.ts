/**
 * Précision des plateaux, au doigt : on fait vivre chaque plateau à la largeur
 * d'un téléphone et on lui envoie les gestes d'un élève.
 */
import { createElement, act, useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { boardOf, grade, solutionOf, type Board, type BoardSpec } from "@p2/pedagogy";
import { MiniNode, SCREEN, dispatch, installDom } from "./mini-dom";

const { doc, body } = installDom();
const { createRoot } = await import("react-dom/client");
const { BoardAnswer, boardStart } = await import("@/components/learning/boards");
const { MIN_NOTCH, settle, travel } = await import("@/components/learning/board-kit");
const { curvePath } = await import("@/components/learning/figure");
const { LocaleProvider } = await import("@/i18n/client");

let root: ReturnType<typeof createRoot> | null = null, box: MiniNode, value = "";
const spec = (s: unknown) => s as BoardSpec;
function mount(s: BoardSpec, o: { lang?: "fr" | "en"; review?: string } = {}) {
  if (root) act(() => root!.unmount());
  body.textContent = ""; box = doc.createElement("div"); body.appendChild(box);
  root = createRoot(box as never);
  const board: Board = boardOf(s), lang = o.lang ?? "fr";
  value = o.review ?? boardStart(board);
  const review = o.review === undefined ? undefined : { correct: (grade(s, o.review) as { correct: boolean }).correct, solution: solutionOf(s) };
  function Host() { const [v, setV] = useState(value); return createElement(BoardAnswer, { board, value: v, onChange: (x: string) => { value = x; setV(x); }, disabled: !!review, lang, ...(review ? { review } : {}) }); }
  act(() => root!.render(createElement(LocaleProvider, { locale: lang, children: createElement(Host) } as never)));
}
const svg = () => box.all((n) => n.getAttribute("data-jeu") !== null)[0]!;
const lens = () => box.all((n) => n.getAttribute("data-loupe") !== null).length;
const down = (x: number, y: number) => act(() => { dispatch(svg(), "pointerdown", { clientX: x, clientY: y }); });
const move = (x: number, y: number) => act(() => { dispatch(svg(), "pointermove", { clientX: x, clientY: y }); });
const up = (x = 0, y = 0) => act(() => { dispatch(svg(), "pointerup", { clientX: x, clientY: y }); });
const button = (label: string) => { const b = box.all((n) => n.nodeName === "BUTTON" && (n.getAttribute("aria-label") === label || n.textContent === label))[0]; if (!b) throw new Error(`bouton « ${label} » absent`); act(() => { dispatch(b, "click"); }); };
/** Écran ← coordonnées du plateau (340 unités de large). */
const px = (u: number) => (u * SCREEN.width) / 340;

const G = { xmin: -6, xmax: 6, ymin: -6, ymax: 6 }, cell = px(26), at = (x: number, y: number): [number, number] => [px(14 + (x + 6) * 26), px(14 + (6 - y) * 26)];
const LINE = spec({ type: "CURVE", family: "line", grid: G, start: [{ x: 0, y: 0 }, { x: 2, y: 1 }], lockFirst: false, readout: false, backdrop: [], marks: [], target: { kind: "equals", coeffs: ["1", "2", "0"] } });
const THIRDS = spec({ type: "INTERVAL", axis: { min: -8, max: 8, ticks: 3 }, expected: [{ lo: "5/3", hi: "+inf", loClosed: false, hiClosed: false }] });

describe("règles de déplacement", () => {
  it("un cran serré demande toujours assez de chemin au doigt, et l'autre bout reste à portée d'un geste", () => {
    for (const notch of [3, 5, 9, 15]) { expect(travel(MIN_NOTCH - 1, notch)).toBeLessThan(1); expect(travel(MIN_NOTCH * 3, notch)).toBeCloseTo(3); expect(travel(290, notch)).toBeGreaterThan(16); }
    expect(travel(46, 23)).toBe(2); expect(travel(-46, 23)).toBe(-2);
  });
  it("un doigt qui tremble entre deux crans ne fait pas clignoter la pièce", () => { expect(settle(1.55, 1)).toBe(1); expect(settle(1.65, 1)).toBe(2); expect(settle(1.45, 2)).toBe(2); });
});

describe("courbe, au doigt", () => {
  beforeEach(() => mount(LINE));
  it("poser le doigt à côté d'une poignée ne la fait pas sauter", () => {
    const [x, y] = at(0, 0); down(x + 14, y + 12); expect(value).toBe("0;0|2;1");
    move(x + 17, y + 13); expect(value).toBe("0;0|2;1"); // simple tremblement
    up(); expect(value).toBe("0;0|2;1");
  });
  it("tirée depuis à côté, elle avance d'un carreau par carreau de doigt, et la loupe s'ouvre puis se ferme", () => {
    const [x, y] = at(0, 0); down(x + 14, y + 12); expect(lens()).toBe(1);
    move(x + 14 + 2 * cell, y + 12 - 3 * cell); expect(value).toBe("2;3|2;1");
    up(); expect(lens()).toBe(0);
    move(x, y); expect(value).toBe("2;3|2;1"); // plus rien ne bouge une fois le doigt levé
  });
  it("lever le doigt ne déplace rien ; toucher la grille amène la poignée choisie", () => {
    const [x, y] = at(-4, 3); down(x + 3, y - 3); up(x + 9, y - 8); expect(value).toBe("-4;3|2;1");
  });
  it("les coordonnées sont affichées, et les flèches avancent d'un cran", () => {
    expect(box.textContent).toContain("(2 ; 1)"); button("Vers le haut"); expect(value).toBe("0;1|2;1"); expect(box.textContent).toContain("(0 ; 1)");
    mount(LINE, { lang: "en" }); expect(box.textContent).toContain("(2, 1)");
  });
  it("clavier : une flèche, un cran, sans sortir de la grille", () => {
    const h = box.all((n) => n.getAttribute("role") === "slider")[1]!;
    for (let i = 0; i < 9; i++) act(() => { dispatch(h, "keydown", { key: "ArrowRight" }); });
    expect(value).toBe("0;0|6;1");
  });
  it("grille deux fois plus dense : un carreau reste visable", () => {
    mount(spec({ ...LINE, grid: { xmin: -12, xmax: 12, ymin: -12, ymax: 12 } }));
    const c = px(312 / 24), x = px(14 + 12 * 13), y = x; expect(c).toBeLessThan(12);
    down(x, y); move(x + 9, y); expect(value).toBe("0;0|2;1"); move(x + MIN_NOTCH, y); expect(value).toBe("1;0|2;1"); up();
  });
});

describe("droite graduée en tiers", () => {
  const step = px(280 / 48), X = (k: number) => px(30) + (k + 24) * step, y = px(76);
  it("avant : un cran valait moins de 6 pixels ; le doigt en parcourt maintenant 16", () => {
    expect(step).toBeLessThan(6); mount(THIRDS);
    down(X(0), y); up(); expect(value).toBe("[-2;2]"); // premier toucher : un morceau, sans mode d'emploi
    down(X(-6), y); move(X(-6) + 9, y); expect(value).toBe("[-2;2]");
    move(X(-6) + 16, y); expect(value).toBe("[-5/3;2]"); move(X(-6) + 32, y); expect(value).toBe("[-4/3;2]"); up();
    expect(box.textContent).toContain("−4/3");
  });
  it("toucher une borne tourne son crochet, sans la déplacer ; la pousser au bout l'envoie à l'infini", () => {
    mount(THIRDS); down(X(0), y); up(); down(X(6) + 5, y); up(); expect(value).toBe("[-2;2[");
    down(X(6), y); move(X(6) + 290, y); up(); expect(value).toBe("[-2;+inf[");
    down(X(24) + px(18), y); move(X(24) + px(18) - 40, y); up(); expect(value).toMatch(/^\[-2;(22|23)\/3[[\]]$/); // et elle en revient
  });
  it("atteint exactement 5/3 et gagne", () => {
    mount(THIRDS); down(X(5), y); up(); // [−1/3 ; 11/3]
    down(X(-1), y); move(X(-1) + 3 * 16, y); up(); // +3 crans
    down(X(2), y); up(); expect(value.startsWith("]2/3")).toBe(true);
    for (let i = 0; i < 3; i++) button("Vers la droite");
    button("borne droite"); button("Infini"); expect(value).toBe("]5/3;+inf["); expect(grade(THIRDS, value)).toMatchObject({ correct: true });
  });
});

describe("cercle et barres", () => {
  const S = SCREEN.width, C = S / 2, R = (122 * S) / 320, on = (deg: number, r = R): [number, number] => [C + r * Math.cos((deg * Math.PI) / 180), C - r * Math.sin((deg * Math.PI) / 180)];
  it("plusieurs points : on vise en glissant, le point se pose au lever du doigt", () => {
    mount(spec({ type: "ANGLES", step: 15, expected: [60, 300], many: true }));
    down(...on(45)); expect(value).toBe(""); move(...on(62)); up(); expect(value).toBe("60");
    down(...on(300)); up(); expect(value).toBe("60,300"); down(...on(300)); up(); expect(value).toBe("60");
  });
  it("un seul point : il passe le zéro sans faire un tour", () => {
    mount(spec({ type: "ANGLES", step: 15, expected: [330], many: false }));
    down(...on(15)); move(...on(359)); move(...on(331, R * 1.2)); up(); expect(value).toBe("330");
  });
  it("barres serrées : le haut de la barre ne saute pas, et chaque unité se règle", () => {
    const B = spec({ type: "BARS", labels: ["a", "b"], expected: [17, 23], given: [false, false], min: 0, max: 40, step: 1 });
    mount(B); const x = px(38 + 73), y0 = px(216), n = px(192 / 40); expect(n).toBeLessThan(5);
    down(x, y0 - 17 * n); expect(value).toBe("17,0"); up();
    down(x, y0 - 17 * n + 8); expect(value).toBe("17,0"); move(x, y0 - 17 * n + 8 - 16); expect(value).toBe("18,0"); move(x, y0 - 17 * n + 8); expect(value).toBe("17,0"); up();
  });
});

describe("la correction se voit sur le plateau", () => {
  const good = () => box.all((n) => n.hasAttribute("data-bonne")).length;
  it("faux : la bonne réponse se dessine par-dessus ; juste : pas de seconde réponse", () => {
    mount(LINE, { review: "0;0|2;1" }); expect(good()).toBe(1); expect(box.textContent).toContain("La droite coupe l'axe des ordonnées en 1."); expect(box.textContent).toContain("pente 2"); button("Revoir le mouvement");
    mount(LINE, { review: "0;1|1;3" }); expect(good()).toBe(0);
    mount(THIRDS, { review: "[0;1]" }); expect(good()).toBe(1); expect(box.textContent).toContain("5/3");
    mount(spec({ type: "ANGLES", step: 15, expected: [60, 300], many: true }), { review: "60" }); expect(good()).toBe(1);
    mount(spec({ type: "BARS", labels: ["a", "b"], expected: [1, 2], given: [true, false], min: 0, max: 4, step: 1 }), { review: "1,3" }); expect(good()).toBe(1);
  });
  it("le plateau corrigé ne bouge plus", () => { mount(LINE, { review: "0;0|2;1" }); const v = value; down(...at(0, 0)); move(200, 20); up(); expect(value).toBe(v); });
});

describe("courbes dessinées jusqu'au bord", () => {
  const id = (x: number) => x, ends = (poly: number[]) => curvePath(poly, G, id, id).split("M").filter(Boolean).map((p) => { const q = p.split("L"); return [q[0]!, q.at(-1)!].map((s) => s.split(" ").map(Number)); });
  it("une cubique raide sort par le haut et par le bas, pas avant", () => { for (const [a, b] of ends([0, -9, 0, 3])) { expect(Math.abs(a![1]!)).toBeCloseTo(6, 1); expect(Math.abs(b![1]!)).toBeCloseTo(6, 1); } });
  it("une droite presque verticale est tracée", () => { const [e] = ends([0, 40]); expect(e![0]![1]).toBeCloseTo(-6, 0); expect(e![1]![1]).toBeCloseTo(6, 0); });
});
