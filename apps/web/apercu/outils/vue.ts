/** Ce que le serveur envoie d'un exercice, sans sa réponse : même règle que `viewOf` du site. */
import { anyBoardOf, inputFor, isBoard, isLab, labView, type Instance } from "../../../../packages/pedagogy/src/index";
import { hintsOf } from "../../src/server/learning/review";
import type { ExerciseView } from "../../src/server/learning/service";
export function vueDe(i: Instance & { lang: "fr" | "en" }): ExerciseView {
  const v: ExerciseView = { token: "", statement: i.statement, question: i.question, input: i.input, difficulty: i.difficulty, hints: hintsOf(i), lang: i.lang };
  if (i.figure) v.figure = i.figure; if (i.layout) v.layout = i.layout; if (i.spec.type === "ORDER") v.choices = i.spec.items; if (i.spec.type === "POINT") v.grid = i.spec.grid; if (isBoard(i.spec)) v.board = anyBoardOf(i.spec); if (isLab(i.spec)) v.lab = labView(i.spec);
  if (i.spec.type === "MULTIPLE_CHOICE") v.choices = i.spec.options; if (i.spec.type === "MULTI_STEP") v.parts = i.spec.parts.map((p) => ({ id: p.id, label: p.label, input: inputFor(p.spec), ...(p.spec.type === "MULTIPLE_CHOICE" ? { choices: p.spec.options } : {}) }));
  return v;
}
