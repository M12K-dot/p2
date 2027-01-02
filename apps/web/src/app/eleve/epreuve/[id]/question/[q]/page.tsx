import Link from "next/link";
import { notFound } from "next/navigation";
import { ExamText } from "@/components/epreuve/exam-text";
import { PracticePlayer } from "@/components/epreuve/practice";
import { QuestionEditor, ReportAnswer, SkillPicker } from "@/components/epreuve/question-tools";
import { Icon } from "@/components/icons";
import { FigureView } from "@/components/learning/figure";
import { LessonContent } from "@/components/learning/lesson-content";
import { MathText } from "@/components/learning/math-text";
import { Alert, Card } from "@/components/ui/card";
import { Fold } from "@/components/ui/fold";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { questionView } from "@/server/epreuve/service";
import { refused, when } from "../../../gate";

export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: (await getT()).t.epreuve.title }; }

const Steps = ({ steps }: { steps: string[] }) => (
  <ol className="space-y-2">{steps.map((x, i) => <li key={i} className="flex gap-3"><span className="w-6 shrink-0 text-right font-display text-lg font-bold text-marge">{i + 1}</span><span className="min-w-0 pt-0.5 leading-relaxed break-words"><MathText>{x}</MathText></span></li>)}</ol>
);

/** Une question de l'épreuve : le corrigé quand il est sûr, sinon la méthode ; puis le cours, puis des exercices du même genre. */
export default async function QuestionPage({ params }: { params: Promise<{ id: string; q: string }> }) {
  const { id, q: qid } = await params, s = await requireUser({ roles: ["STUDENT"] }), { t: all, locale } = await getT(), T = all.epreuve, t = T.question;
  let q: Awaited<ReturnType<typeof questionView>>;
  try { q = await questionView(s.user.id, qid); } catch (e) { return refused(e, T); }
  if (q.paper.id !== id) notFound();
  const lang = q.paper.lang, ex = q.method?.exemple;
  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <Link href={`/eleve/epreuve/${id}`} className="text-sm font-semibold text-ndop-600 hover:underline">{T.toPaper}</Link>
        <h1 className="souligne text-2xl font-extrabold break-words sm:text-3xl" lang={lang}>{q.label}</h1>
      </header>

      <section className="space-y-3 border-l-2 border-marge pl-4 sm:pl-6">
        {q.statement ? <ExamText lang={lang} className="text-encre-2">{q.statement}</ExamText> : null}
        <ExamText lang={lang} className="text-lg font-semibold">{q.body}</ExamText>
        <QuestionEditor paperId={id} questionId={q.id} body={q.body} statement={q.statement} />
      </section>

      <section aria-labelledby="lecon" className="space-y-2">
        <h2 id="lecon" className="text-sm font-semibold text-encre-3">{t.lesson}</h2>
        {q.skillName ? <p className="font-display text-2xl leading-tight font-bold text-ndop-700" lang={lang}>{q.skillName}</p> : null}
        {t.sure[q.confidence] ? <p className="text-encre-2">{t.sure[q.confidence]}</p> : null}
        <SkillPicker key={q.skill ?? "-"} paperId={id} questionId={q.id} current={q.skill} candidates={q.candidates} all={q.allSkills} open={q.confidence === "UNKNOWN" || q.confidence === "UNSURE"} />
      </section>

      {q.answer === "wait" ? <Alert>{t.wait(when(q.answersAt, locale))}</Alert> : q.answer ? (
        <section aria-labelledby="corrige" className="space-y-4">
          <h2 id="corrige" className="text-2xl font-bold">{t.answer}</h2>
          <Card className="space-y-4 sm:p-6" lang={lang}>
            <Steps steps={q.answer.steps} />
            <p className="w-fit max-w-full border-b-2 border-marge pb-1 text-lg font-bold break-words" data-reponse><span className="text-marge" lang={locale}>{t.result} : </span><MathText>{q.answer.answer}</MathText></p>
            {q.answer.partial ? <p className="text-encre-2" lang={locale}>{t.partial}</p> : null}
          </Card>
          <ReportAnswer questionId={q.id} done={q.reported} />
        </section>
      ) : q.skill ? <Alert title={t.noAnswer}>{t.noAnswerText}</Alert> : null}

      {q.method && (q.method.astuces.length || ex) ? (
        <section aria-labelledby="methode" className="space-y-4">
          <h2 id="methode" className="text-2xl font-bold">{t.method}</h2>
          {q.method.astuces.length ? <ul className="grid gap-3 md:grid-cols-2" lang={lang}>{q.method.astuces.map((a) => <li key={a.titre + a.texte} className="rounded-xl border-2 border-soleil-400 bg-soleil-100 px-4 py-3"><p className="text-sm font-semibold text-soleil-700">{a.titre}</p><p className="mt-0.5 leading-snug font-semibold"><MathText>{a.texte}</MathText></p></li>)}</ul> : null}
          {ex ? (
            <div className="tableau rounded-[var(--radius-card)] p-5 sm:p-6">
              <h3 className="text-xl font-bold text-craie-jaune">{t.example}</h3><p className="text-craie-blanche/80">{t.exampleNote}</p>
              <div lang={lang}>
                {ex.enonce ? <p className="mt-3 text-lg"><MathText>{ex.enonce}</MathText></p> : null}
                {ex.figure ? <div className="mt-3 rounded-lg bg-white p-2 text-encre"><FigureView figure={ex.figure} /></div> : null}
                <p className="mt-1 text-lg font-semibold"><MathText>{ex.question}</MathText></p>
                <details className="mt-4" open={q.answer === null}><summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 font-bold text-craie-jaune" lang={locale}><Icon name="etapes" size={20} />{t.showExample}</summary>
                  <ol className="mt-2 space-y-2">{ex.etapes.map((x, i) => <li key={i} className="flex gap-3"><span className="w-6 shrink-0 text-right font-display text-lg font-bold text-craie-jaune">{i + 1}</span><span className="min-w-0 pt-0.5 leading-relaxed"><MathText>{x}</MathText></span></li>)}</ol>
                </details>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {q.course ? (
        <section aria-labelledby="cours">
          <h2 id="cours" className="sr-only">{t.course}</h2>
          <Fold title={<><span className="text-marge">{t.course} : </span><span lang={lang}>{q.course.title}</span></>} aside={q.course.level ? t.courseFrom(q.course.level) : undefined}><div className="pt-3" lang={lang}><LessonContent explanation={q.course.explanation} example={q.course.example} t={all.lesson} /></div></Fold>
        </section>
      ) : null}

      {q.skill ? (
        <section aria-labelledby="atoi" className="space-y-4 border-t-2 border-encre pt-6">
          <div><h2 id="atoi" className="text-2xl font-bold">{t.practice}</h2><p className="mt-1 max-w-2xl text-encre-2">{q.practice.available ? t.practiceText : t.noPractice}</p></div>
          {q.practice.available ? <PracticePlayer key={q.skill} questionId={q.id} done={q.practice.done} total={q.practice.total} /> : null}
        </section>
      ) : null}

      <nav className="flex flex-wrap justify-between gap-3 border-t border-trait pt-4 font-semibold text-ndop-700">
        {q.previous ? <Link href={`/eleve/epreuve/${id}/question/${q.previous}`} className="inline-flex min-h-11 items-center gap-2 hover:underline"><Icon name="retour" size={20} />{t.previous}</Link> : <span />}
        {q.next ? <Link href={`/eleve/epreuve/${id}/question/${q.next}`} className="inline-flex min-h-11 items-center gap-2 hover:underline">{t.next}<Icon name="fleche" size={20} /></Link> : null}
      </nav>
    </div>
  );
}
