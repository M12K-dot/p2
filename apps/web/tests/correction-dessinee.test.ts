/**
 * L'élève qui se trompe voit la bonne construction dessinée sur son plateau.
 * Ce test passe tous les plateaux de la bibliothèque, un type de question
 * après l'autre : un plateau ajouté demain sans sa correction le fait échouer.
 */
import { createElement, act } from "react";
import { describe, expect, it } from "vitest";
import { ARCADE_NAMES, LAB_TYPES, anyBoardOf, arcadeKey, generate, grade, idealLab, inputFor, isBoard, isLab, labView, type AnswerSpec, type Difficulty } from "@p2/pedagogy";
import { idealBoard, wrongBoard } from "../../../packages/pedagogy/tests/board-answers";
import { wrongLab } from "../../../packages/pedagogy/tests/lab-answers";
import { MiniNode, installDom } from "./mini-dom";

const { doc, body } = installDom();
const { createRoot } = await import("react-dom/client");
const { QuestionFields } = await import("@/components/learning/question-fields");
const { reviewedOf } = await import("@/components/learning/correction");
const { reviewOf } = await import("@/server/learning/review");
const { shiftFor } = await import("@/lib/show-correction");
const { LocaleProvider } = await import("@/i18n/client");

type Any = ReturnType<typeof JSON.parse>;
type Lang = "fr" | "en";
/** Le plateau tel que le navigateur le reçoit : jamais la réponse avec. */
const viewOf = (s: AnswerSpec, lang: Lang): Any => ({ lang, statement: "", question: "", input: inputFor(s), ...(isBoard(s) ? { board: anyBoardOf(s) } : isLab(s) ? { lab: labView(s) } : { grid: (s as Any).grid }) });
type Seen = { good: number; html: string; text: string };
/** Tout ce qui se voit : balises, attributs et textes, à plat. */
const flat = (n: MiniNode): string => (n.nodeType === 3 ? n.data : `<${n.nodeName} ${[...n.attrs].filter(([k]) => k !== "id").map(([k, v]) => `${k}=${v}`).join(" ")}>${n.childNodes.map(flat).join("")}</>`);
function show(q: Any, value: string, reviewed: Any, lang: Lang): Seen {
  const box = doc.createElement("div"); body.appendChild(box);
  const root = createRoot(box as never);
  act(() => root.render(createElement(LocaleProvider, { locale: lang, children: createElement(QuestionFields, { q, values: { _: value }, onChange: () => undefined, disabled: !!reviewed, reviewed }) } as never)));
  const seen = { good: box.all((n) => n.hasAttribute("data-bonne")).length, html: flat(box), text: box.textContent };
  act(() => root.unmount()); body.removeChild(box);
  return seen;
}
const drawable = (s: AnswerSpec) => isBoard(s) || isLab(s) || s.type === "POINT";
const idealOf = (s: Any): string => (isLab(s) ? idealLab(s) : s.type === "POINT" ? `${s.x};${s.y}` : idealBoard(s));
const wrongOf = (s: Any): string => (isLab(s) ? wrongLab(s) : s.type === "POINT" ? `${s.x === s.grid.xmax ? s.x - 1 : s.x + 1};${s.y}` : wrongBoard(s));
/** Rien à dessiner en plus : l'affirmation est toujours vraie, ou l'élève a seulement posé des points en trop (ils se marquent en rouge). */
const nothingMore = (s: Any, w: string) => (s.type === "WITNESS" && idealOf(s) === "vrai") || (s.type === "INTERVAL" && idealOf(s) === "∅") || (["ANGLES", "SPOTS"].includes(s.type) && idealOf(s).split(",").every((x) => w.split(",").includes(x)));

const PARTS = 4, seenTypes = new Set<string>();
describe.each(Array.from({ length: PARTS }, (_, k) => [k] as const))("bonne construction dessinée, lot %i", (part) => {
  it("absente avant la réponse, dessinée après une erreur, et rien à corriger quand c'est juste", { timeout: 120_000 }, () => {
    let boards = 0;
    const faults: string[] = [], must = (ok: boolean, what: string) => { if (!ok) faults.push(what); };
    for (const [i, name] of ARCADE_NAMES.entries()) {
      if (i % PARTS !== part) continue;
      let wrongs = 0, any = false;
      for (const [d, seed, lang] of [[1, 11, "fr"], [2, 4242, "en"], [3, 77, "fr"]] as [Difficulty, number, Lang][]) {
        const key = arcadeKey(name, lang), g = generate(key, seed, d), s = g.spec, at = `${name} niveau ${d} ${lang}`;
        if (!drawable(s)) continue;
        any = true; seenTypes.add(s.type);
        const q = viewOf(s, lang), marked = (v: string) => { const r = grade(s, v, lang) as Any; return r.status === "unreadable" ? null : reviewedOf(r, reviewOf(s, g.solution, key, lang, 0)); };
        const good = idealOf(s), bad = wrongOf(s), after = bad ? marked(bad) : null;
        // avant : rien n'est montré, même avec la mauvaise réponse déjà posée
        must(show(q, bad || good, undefined, lang).good === 0, `${at} : la bonne réponse se voit avant de valider`);
        const ok = show(q, good, marked(good), lang);
        must(ok.good === 0, `${at} : une réponse juste n'a rien à corriger`);
        must(/kola/.test(ok.html), `${at} : rien n'est vert quand c'est juste`);
        if (!after) continue;
        wrongs++;
        const seen = show(q, bad, after, lang);
        if (!nothingMore(s, bad)) {
          must(seen.good > 0, `${at} : après « ${bad} », le bon schéma ne se voit pas`);
          must(/kola/.test(seen.html), `${at} : rien n'est écrit en vert`);
        }
        must(seen.html !== show(q, bad, undefined, lang).html, `${at} : la correction ne change rien au dessin`);
        // ce qui est dessiné est bien la solution : une autre solution donnerait un autre dessin
        if (isLab(s)) must(seen.html !== show(q, bad, { ...after, lab: { correct: false, solution: bad } }, lang).html, `${at} : le dessin ne dépend pas de la solution`);
        must(!/NaN(?!O)|undefined|Infinity/.test(seen.html), `${at} : dessin cassé`);
      }
      if (any) { boards++; must(wrongs > 0, `${name} : aucune mauvaise réponse essayée`); }
    }
    expect(faults).toEqual([]);
    expect(boards).toBeGreaterThan(50);
  });
});

it("aucun type de plateau n'est resté de côté", () => {
  for (const t of [...LAB_TYPES, "CURVE", "INTERVAL", "ANGLES", "BARS", "SHAPE", "SPOTS", "AREA", "REGION", "SIGNS", "TREE", "WITNESS", "POINT"]) expect(seenTypes, t).toContain(t);
});

it("le bon schéma arrive entre l'en-tête et la barre du bas, même sur un petit téléphone", () => {
  const screen = 640, bar = 74 + 64; // téléphone de 360 sur 640, barre de la question et onglets
  for (const top of [-900, -200, 0, 500, 1400]) for (const height of [160, 300, 380, 420]) {
    const y = top - shiftFor({ top, height }, screen, bar);
    expect(y, `${top} ${height}`).toBeGreaterThanOrEqual(72);
    if (height <= screen - bar - 72) expect(y + height).toBeLessThanOrEqual(screen - bar);
  }
});
