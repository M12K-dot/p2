import Link from "next/link";
import { notFound } from "next/navigation";
import { MockForm } from "@/components/epreuve/mock-form";
import { MathText } from "@/components/learning/math-text";
import { Mark } from "@/components/learning/correction";
import { QuestionText } from "@/components/learning/question-fields";
import { Alert, Card } from "@/components/ui/card";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { mockView } from "@/server/epreuve/service";
import { refused } from "../../../gate";

export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: (await getT()).t.epreuve.mock.title }; }

/** L'épreuve blanche : la copie à remplir, puis la note et le corrigé question par question. */
export default async function BlanchePage({ params }: { params: Promise<{ id: string; m: string }> }) {
  const { id, m } = await params, s = await requireUser({ roles: ["STUDENT"] }), { t: all, locale } = await getT(), T = all.epreuve, t = T.mock;
  let v: Awaited<ReturnType<typeof mockView>>;
  try { v = await mockView(s.user.id, m); } catch (e) { return refused(e, T); }
  if (v.paper.id !== id) notFound();
  const num = (n: number) => String(Math.round(n * 100) / 100).replace(".", locale === "en" ? "." : ",");
  return (
    <div className="space-y-8">
      <header className="space-y-1"><Link href={`/eleve/epreuve/${id}`} className="text-sm font-semibold text-ndop-600 hover:underline">{T.toPaper}</Link><h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1><p className="pt-1 text-encre-2">{v.paper.title}</p></header>
      {!v.finished ? (v.expired ? <Alert tone="attention">{t.expired}</Alert> : <><p className="text-encre-2">{t.kept}</p><MockForm paperId={id} mockId={v.id} items={v.items} startedAt={v.startedAt.getTime()} minutes={v.minutes} /></>) : (
        <>
          <section className="tableau rounded-[var(--radius-card)] p-6" aria-labelledby="note">
            <h2 id="note" className="text-craie-jaune">{t.score}</h2>
            <p className="font-display text-6xl leading-none font-extrabold tabular-nums" data-note>{num(v.score)}<span className="text-3xl"> / 20</span></p>
            <p className="mt-3 text-lg">{t.comment(v.score)}</p>
          </section>
          <ol className="space-y-4">
            {v.results.map((r, i) => (
              <li key={i}><Card className="space-y-3 sm:p-6">
                <div className="flex items-center gap-3"><Mark correct={r.correct} score={r.score} size={34} /><p className="min-w-0 flex-1 font-bold">{t.question(i + 1)} · {r.correct ? t.right : r.score > 0 ? t.partly : r.answered ? t.wrong : t.blank}</p><span className="text-sm text-encre-2 tabular-nums">{num(r.score * r.points)} / {num(r.points)}</span></div>
                <QuestionText q={r.exercise} />
                <details open={!r.correct}><summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold text-ndop-700 underline decoration-2 underline-offset-4">{t.solution}</summary>
                  <ol className="mt-1 space-y-1.5" lang={v.paper.lang}>{r.solution.map((x, j) => <li key={j} className="flex gap-3"><span className="w-5 shrink-0 text-right font-display font-bold text-marge">{j + 1}</span><span className="min-w-0 leading-relaxed"><MathText>{x}</MathText></span></li>)}</ol>
                </details>
                {!r.correct && r.question ? <Link href={`/eleve/epreuve/${id}/question/${r.question}`} className="inline-flex min-h-11 items-center font-semibold text-ndop-700 underline underline-offset-4">{t.rework}{r.skill ? <span lang={v.paper.lang}> : {r.skill}</span> : null}</Link> : null}
              </Card></li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
