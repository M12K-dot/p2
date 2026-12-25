/**
 * Lecture complète d'un chapitre pour la relecture : leçons telles que l'élève
 * les verra, puis chaque exercice avec sa réponse attendue et sa correction.
 * Les exercices générés sont montrés par des exemples tirés du moteur.
 */
import {
  AnswerSpec, GameRules, LessonExplanation, StaticExercise, WorkedExample, anySolutionOf, curveText, generate, grade, gradeLab, idealLab, intervalText, isBoard, isGeneratorKey, isLab, isPlus, radText, ratOf, segOf,
  type BoardSpec, type Coeffs, type Difficulty, type PlusSpec, type SimpleSpec,
} from "@p2/pedagogy";
import { LessonContent } from "@/components/learning/lesson-content";
import { FigureView } from "@/components/learning/figure";
import { MathText } from "@/components/learning/math-text";
import { Badge, Card } from "@/components/ui/card";

type ExRow = { id: string; contentKey: string | null; type: string; difficulty: number; generator: string | null; statement: unknown; answerSpec: unknown; solution: unknown; hints: unknown };

function simple(spec: SimpleSpec): string {
  switch (spec.type) {
    case "MULTIPLE_CHOICE": return `bonne proposition : ${spec.options.find((o) => o.id === spec.correct)?.label ?? spec.correct}`;
    case "SHORT_TEXT": return `réponses acceptées : ${spec.accepted.map((x) => `« ${x} »`).join(", ")}${spec.strictAccents ? " (accents exigés)" : ""}`;
    case "NUMERIC": return `valeur : ${spec.expected}`;
    case "ROOT_SET": return spec.expected.length ? `solutions : ${spec.expected.join(" ; ")}` : "aucune solution réelle";
    case "COEFFICIENTS": return `a = ${spec.expected.a}, b = ${spec.expected.b}, c = ${spec.expected.c}`;
    case "ORDER": return `ordre : ${spec.expected.map((id) => spec.items.find((i) => i.id === id)?.label ?? id).join(" → ")}`;
    case "POINT": return `point (${spec.x} ; ${spec.y})`;
    case "EXPRESSION": return `expression : ${spec.expected}`;
  }
}

/** Plateaux de manipulation : la position attendue, en clair. */
function board(spec: BoardSpec): string {
  switch (spec.type) {
    case "CURVE": return spec.target.kind === "equals" ? `courbe : ${curveText(spec.target.coeffs.map(ratOf) as Coeffs)}` : `courbe passant par ${spec.target.points.map((p) => `(${p.x} ; ${p.y})`).join(", ")}`;
    case "INTERVAL": return `ensemble : ${intervalText(spec.expected.map(segOf))}`;
    case "ANGLES": return `points du cercle : ${spec.expected.map(radText).join(" ; ")}`;
    case "BARS": return `barres : ${spec.labels.map((l, i) => `${l} = ${spec.expected[i]}`).join(" ; ")}`;
  }
}

/** Plateaux de recherche : on fait corriger la bonne réponse, et on montre comment le correcteur l'écrit. */
function plus(spec: PlusSpec): string {
  const s = anySolutionOf(spec);
  const raw = s.kind === "shape" ? s.at.map((p) => `${p.x};${p.y}`).join("|") : s.kind === "spots" || s.kind === "area" ? s.at.map((x) => (Number.isInteger(x) ? String(x) : `${x * 2}/2`)).join(s.kind === "area" ? ";" : ",")
    : s.kind === "signs" ? s.rows.map((r) => r.join("")).join("/") : s.kind === "region" ? s.signs : s.kind === "tree" ? s.probs.join(",") : s.kind === "witness" ? (s.truth ? "vrai" : s.sample.join(";")) : "";
  const r = grade(spec, raw);
  return r.status === "graded" && r.correct ? r.given : "réponse de référence refusée par le correcteur : à corriger avant toute publication";
}

export function expectedAnswer(specInput: unknown): string {
  const spec = AnswerSpec.parse(specInput);
  if (isBoard(spec)) return isPlus(spec) ? plus(spec) : board(spec);
  if (isLab(spec)) { const g = gradeLab(spec, idealLab(spec), false); return "expected" in g ? g.expected : ""; }
  if (spec.type === "MULTI_STEP") return spec.parts.map((p) => `${p.label} → ${simple(p.spec)}`).join(" · ");
  return simple(spec);
}

function Exercise({ ex, n }: { ex: ExRow; n: number }) {
  if (ex.generator && isGeneratorKey(ex.generator)) {
    const samples = [11, 23].map((seed) => generate(ex.generator as Parameters<typeof generate>[0], seed, ex.difficulty as Difficulty));
    return (
      <li className="rounded-2xl border border-trait bg-white p-4">
        <p className="flex flex-wrap items-center gap-2 text-sm text-encre-2">
          <span className="font-semibold text-encre">Exercice {n}</span>
          <Badge tone="kola">généré</Badge><span>difficulté {ex.difficulty}</span><span className="font-mono text-xs">{ex.generator}</span>
        </p>
        <p className="mt-1 text-sm text-encre-3">Énoncés et réponses calculés par le moteur à chaque tirage. Deux exemples :</p>
        <ol className="mt-2 space-y-2">
          {samples.map((s, i) => (
            <li key={i} className="rounded-xl bg-craie-2 px-3 py-2 text-[0.95rem]">
              <p><MathText>{s.statement}</MathText></p>{s.figure ? <FigureView figure={s.figure} /> : null}<p className="font-semibold"><MathText>{s.question}</MathText></p>
              <p className="mt-1 text-sm text-ndop-800">Attendu : <MathText>{expectedAnswer(s.spec)}</MathText></p>
            </li>
          ))}
        </ol>
      </li>
    );
  }
  const parsed = StaticExercise.safeParse({ statement: ex.statement, answerSpec: ex.answerSpec, solution: ex.solution, hints: ex.hints });
  if (!parsed.success) {
    return <li className="rounded-2xl border-2 border-piment-300 bg-piment-50 p-4 text-piment-700">Exercice {n} illisible : contenu invalide en base, à corriger avant toute publication.</li>;
  }
  const e = parsed.data;
  return (
    <li className="rounded-2xl border border-trait bg-white p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm text-encre-2">
        <span className="font-semibold text-encre">Exercice {n}</span>
        <Badge tone="gris">{ex.type}</Badge><span>difficulté {ex.difficulty}</span>
        {ex.contentKey ? <span className="font-mono text-xs">{ex.contentKey}</span> : null}
      </p>
      <p className="mt-2">{e.statement.statement}</p>
      <p className="font-semibold">{e.statement.question}</p>
      <p className="mt-2 rounded-xl bg-ndop-50 px-3 py-2 text-sm text-ndop-900">Attendu : {expectedAnswer(e.answerSpec)}</p>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-encre-2">Correction et indices</summary>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5">{e.solution.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        {e.hints.length ? <ul className="mt-2 list-disc space-y-0.5 pl-5 text-encre-2">{e.hints.map((h, i) => <li key={i}>Indice : {h}</li>)}</ul> : null}
      </details>
    </li>
  );
}

export type ReviewChapter = {
  title: string; summary: string | null; version: number;
  academicLevel: { name: string; curriculum: { name: string } }; subject: { name: string };
  tracks: { track: { code: string; name: string } }[];
  skills: { code: string; name: string; description: string | null }[];
  lessons: { id: string; title: string; explanation: unknown; workedExample: unknown; skill: { name: string } | null; exercises: ExRow[] }[];
  diagnostics: { title: string; items: { exercise: ExRow }[] }[];
  games: { code: string; name: string; rules: unknown; config: unknown }[];
  exercises: ExRow[];
};

export function ChapterReview({ ch }: { ch: ReviewChapter }) {
  return (
    <div className="space-y-8">
      <Card>
        <p className="text-sm text-encre-2">{ch.academicLevel.curriculum.name} · {ch.academicLevel.name} · {ch.subject.name}
          {ch.tracks.length ? ` · séries ${ch.tracks.map((t) => t.track.code).join(", ")}` : " · toutes séries"} · version {ch.version}</p>
        {ch.summary ? <p className="mt-2">{ch.summary}</p> : null}
        <h2 className="mt-4 text-sm font-semibold uppercase tracking-[0.14em] text-encre-3">Compétences</h2>
        <ul className="mt-1 space-y-0.5">{ch.skills.map((s) => <li key={s.code}><span className="font-mono text-xs text-encre-3">{s.code}</span> {s.name}</li>)}</ul>
      </Card>
      {ch.lessons.map((l, i) => {
        const ex = LessonExplanation.safeParse(l.explanation);
        const we = WorkedExample.safeParse(l.workedExample);
        return (
          <section key={l.id} className="space-y-4" aria-labelledby={`l-${l.id}`}>
            <h2 id={`l-${l.id}`} className="text-2xl font-extrabold">Leçon {i + 1} · {l.title}</h2>
            {l.skill ? <p className="text-sm text-encre-2">Compétence : {l.skill.name}</p> : null}
            {ex.success && we.success ? <LessonContent explanation={ex.data} example={we.data} />
              : <p className="rounded-2xl bg-piment-50 p-4 text-piment-700">Contenu de leçon invalide en base, à corriger avant toute publication.</p>}
            <ol className="space-y-3">{l.exercises.map((x, j) => <Exercise key={x.id} ex={x} n={j + 1} />)}</ol>
          </section>
        );
      })}
      {ch.diagnostics.map((d) => (
        <section key={d.title} className="space-y-3">
          <h2 className="text-2xl font-extrabold">{d.title}</h2>
          <ol className="space-y-3">{d.items.map((it, j) => <Exercise key={it.exercise.id} ex={it.exercise} n={j + 1} />)}</ol>
        </section>
      ))}
      {ch.games.length ? (
        <section className="space-y-3" aria-labelledby="jeux">
          <h2 id="jeux" className="text-2xl font-extrabold">Jeux</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {ch.games.map((g) => {
              const rules = GameRules.safeParse(g.rules), pitch = String((g.config as { pitch?: unknown } | null)?.pitch ?? "");
              return (
                <li key={g.code} className="rounded-2xl border border-trait bg-white p-4">
                  <p className="font-bold">{g.name}</p>
                  <p className="text-sm text-encre-2">{pitch}</p>
                  {rules.success ? <p className="mt-2 text-sm text-encre-3">{rules.data.boss ? `Boss, ${rules.data.boss.maxRounds} manches au plus` : `${rules.data.rounds.length} manches`}, {rules.data.lives} cœurs. {[...new Set(rules.data.rounds.map((r) => r.generator))].join(", ")}</p>
                    : <p className="mt-2 text-sm text-piment-700">Règles invalides : ce jeu ne sera pas montré aux élèves.</p>}
                </li>
              );
            })}
          </ul>
          {ch.exercises.length ? (
            <details className="rounded-2xl border border-trait bg-craie p-4">
              <summary className="cursor-pointer font-semibold">Questions propres aux jeux ({ch.exercises.length}), avec deux exemples chacune</summary>
              <ol className="mt-3 space-y-3">{ch.exercises.map((x, j) => <Exercise key={x.id} ex={x} n={j + 1} />)}</ol>
            </details>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
