/** Écran d'ajout d'une épreuve : les passages mal lus sont montrés avec leur image, et les vecteurs avec leur flèche. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DoubtfulLines } from "../src/components/epreuve/doubtful-lines";
import { ExamText } from "../src/components/epreuve/exam-text";
import { LocaleProvider } from "../src/i18n/client";

const page = (locale: "fr" | "en", n: number) => renderToStaticMarkup(createElement(LocaleProvider, { locale, children: createElement(DoubtfulLines, { lines: Array.from({ length: n }, (_, id) => ({ id, line: `F = (Te E, ligne ${id}`, picture: "data:image/jpeg;base64,AAAA" })), onChange: () => undefined, onDone: () => undefined }) }));

describe("passages à vérifier", () => {
  it("met l'image de la ligne à côté du texte à corriger", () => {
    const h = page("fr", 2);
    expect(h).toContain("2 passages à vérifier"); expect(h.match(/<img /g)).toHaveLength(2); expect(h.match(/<textarea /g)).toHaveLength(2); expect(h).toContain("F = (Te E, ligne 1");
    expect(page("en", 1)).toContain("1 line to check");
  });
  it("ne montre rien quand tout est sûr", () => { expect(page("fr", 0)).toBe(""); });
});

describe("vecteurs", () => {
  it("dessine la flèche au-dessus des lettres, sans caractère isolé", () => {
    const h = renderToStaticMarkup(createElement(ExamText, { children: "DI\u20d7 · DJ\u20d7 = a^2 et u\u20d7" }));
    expect(h).not.toContain("\u20d7"); expect(h.match(/<svg/g)).toHaveLength(3); expect(h).toContain("<sup"); expect(h).toContain("DI<span");
  });
});
