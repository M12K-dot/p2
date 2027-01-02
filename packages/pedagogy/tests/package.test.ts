import { describe, expect, it } from "vitest";
import { ChapterPackage, describePackageErrors, eq2Package, grade, normalizeText } from "../src/index";

/** Paquet minimal d'une autre matière : anglais, réponses courtes et QCM. */
function englishPackage() {
  return {
    format: "p2.chapter/1",
    curriculum: "CM-FR", level: "SIXIEME", subject: "ANGLAIS", slug: "simple-past", title: "Simple past", order: 1,
    skills: [{ code: "EN6_PAST_REGULAR", name: "Regular verbs", order: 1 }, { code: "EN6_PAST_IRREGULAR", name: "Irregular verbs", order: 2, prerequisites: ["EN6_PAST_REGULAR"] }],
    lessons: [{
      slug: "irregular", title: "Irregular verbs", order: 1, skill: "EN6_PAST_IRREGULAR",
      explanation: { intro: "Some verbs change form.", blocks: [{ kind: "rule", title: "go", text: "go → went" }], completion: { correctNeeded: 2 } },
      workedExample: { statement: "Yesterday I (go) to school.", steps: ["go is irregular: went"], answer: "Yesterday I went to school." },
      exercises: [
        { kind: "static", key: "go", skill: "EN6_PAST_IRREGULAR", difficulty: 1,
          statement: { kind: "static", statement: "Yesterday she (go) to the market.", question: "Past form of go?", input: "text" },
          answerSpec: { type: "SHORT_TEXT", accepted: ["went"], explanations: [{ answer: "goed", text: "go is irregular: went." }] },
          solution: { steps: ["go → went"] }, hints: [] },
        { kind: "static", key: "see", skill: "EN6_PAST_IRREGULAR", difficulty: 1,
          statement: { kind: "static", statement: "Choose the past of see.", question: "Past of see?", input: "choice" },
          answerSpec: { type: "MULTIPLE_CHOICE", options: [{ id: "a", label: "saw" }, { id: "b", label: "seed" }], correct: "a" },
          solution: { steps: ["see → saw"] }, hints: [] },
      ],
    }],
  };
}

describe("format de chapitre p2.chapter/1", () => {
  it("le chapitre de maths existant s'exprime dans le format, sans erreur", () => {
    const r = ChapterPackage.safeParse(JSON.parse(JSON.stringify(eq2Package())));
    expect(r.success ? [] : describePackageErrors(r.error)).toEqual([]);
  });

  it("accepte une autre matière que les maths", () => {
    expect(ChapterPackage.safeParse(englishPackage()).success).toBe(true);
  });

  it("refuse un paquet incohérent avec un message qui dit où chercher", () => {
    const p = englishPackage();
    p.skills[1]!.prerequisites = ["EN6_PAST_IRREGULAR"];
    p.lessons[0]!.exercises[0]!.statement.input = "number";
    (p.lessons[0]!.exercises[1] as { answerSpec: { correct: string } }).answerSpec.correct = "z";
    p.lessons[0]!.exercises[1]!.key = "go";
    const r = ChapterPackage.safeParse(p);
    expect(r.success).toBe(false);
    const msgs = describePackageErrors(r.error!).join("\n");
    expect(msgs).toContain("skills.1.prerequisites : une compétence ne peut pas se prérequérir");
    expect(msgs).toContain("lessons.0.exercises.0 : saisie « number » incompatible");
    expect(msgs).toContain("la bonne réponse n'est pas parmi les propositions");
    expect(msgs).toContain("clé d'exercice en double : go");
  });

  it("refuse une boucle de prérequis et un générateur dont la compétence manque", () => {
    const p = englishPackage();
    p.skills[0]!.prerequisites = ["EN6_PAST_IRREGULAR"];
    (p.lessons[0]!.exercises as unknown[]).push({ kind: "generated", key: "gen", generator: "racines.v1", difficulty: 1 });
    const msgs = describePackageErrors(ChapterPackage.safeParse(p).error!).join("\n");
    expect(msgs).toContain("boucle");
    expect(msgs).toContain("EQ2_RACINES, absente du chapitre");
  });
});

describe("réponse courte (SHORT_TEXT)", () => {
  const spec = { type: "SHORT_TEXT", accepted: ["went"], explanations: [{ answer: "goed", text: "go is irregular: went." }] };
  it("ignore casse, espaces et ponctuation finale", () => {
    expect(grade(spec, "  Went. ")).toMatchObject({ status: "graded", correct: true });
  });
  it("explique une erreur fréquente, refuse le reste", () => {
    expect(grade(spec, "goed")).toMatchObject({ correct: false, feedback: "go is irregular: went." });
    expect(grade(spec, "gone")).toMatchObject({ correct: false, score: 0 });
    expect(grade(spec, "")).toMatchObject({ status: "unreadable" });
  });
  it("accents ignorés par défaut, évalués si l'orthographe compte", () => {
    expect(grade({ type: "SHORT_TEXT", accepted: ["Yaoundé"] }, "yaounde")).toMatchObject({ correct: true });
    const strict = { type: "SHORT_TEXT", accepted: ["élève"], strictAccents: true };
    expect(grade(strict, "Élève")).toMatchObject({ correct: true });
    expect(grade(strict, "eleve")).toMatchObject({ correct: false, score: 0.5 });
    expect(normalizeText("L’été !", false)).toBe("l'ete");
  });
});
