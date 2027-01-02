import Link from "next/link";
import { ExamText } from "@/components/epreuve/exam-text";
import { MockButton, PaperTools } from "@/components/epreuve/paper-tools";
import { buttonClass } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/card";
import { Gauge } from "@/components/ui/gauge";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { MOCK, STEPS, paperView } from "@/server/epreuve/service";
import { refused, when } from "../gate";

export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: (await getT()).t.epreuve.title }; }

/** Une épreuve : par où commencer, les leçons qu'elle demande, son texte, puis l'épreuve blanche. */
export default async function EpreuvePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, s = await requireUser({ roles: ["STUDENT"] }), { t: all, locale } = await getT(), T = all.epreuve, t = T.paper;
  let p: Awaited<ReturnType<typeof paperView>>;
  try { p = await paperView(s.user.id, id); } catch (e) { return refused(e, T); }
  const next = p.plan.find((k) => !k.ready), day = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" });
  const url = (q: string) => `/eleve/epreuve/${p.id}/question/${q}`, pts = (n: number) => t.points(String(Math.round(n * 100) / 100).replace(".", locale === "en" ? "." : ","));
  const waiting = !p.answersOpen && p.exercises.some((x) => x.questions.some((q) => q.answered)), openMock = p.mocks.find((m) => !m.finishedAt && Date.now() - m.startedAt.getTime() < MOCK.openMs);
  return (
    <div className="space-y-10">
      <header>
        <Link href="/eleve/epreuve" className="text-sm font-semibold text-ndop-600 hover:underline">{T.back}</Link>
        <h1 className="souligne mt-1 text-3xl font-extrabold break-words sm:text-4xl">{p.title}</h1>
        <p className="mt-2 text-encre-2">{T.subjects[p.subject]}</p>
      </header>

      {p.plan.length ? (
        <section aria-labelledby="ici" className="tableau rounded-[var(--radius-card)] p-5 sm:p-7">
          <h2 id="ici" className="text-craie-jaune">{next ? t.first : t.allReady}</h2>
          <p className="text-2xl leading-tight font-bold sm:text-3xl" lang={p.lang}>{next ? next.name : t.allReadyText}</p>
          {next ? <><p className="mt-2">{t.firstText(next.questions.map((q) => q.label).join(" ; "))}</p><Link href={url(next.questions[0]!.id)} data-travailler className={buttonClass("soleil", "lg", "mt-4 max-sm:w-full")}>{t.go}</Link></> : null}
        </section>
      ) : null}

      {waiting ? <Alert>{t.answersAt(when(p.answersAt, locale))}</Alert> : null}

      {p.plan.length ? (
        <section aria-labelledby="lecons">
          <h2 id="lecons" className="text-2xl font-bold">{t.plan}</h2><p className="mt-1 max-w-2xl text-encre-2">{t.planText}</p>
          <ul className="mt-3 divide-y divide-trait border-y border-trait" lang={p.lang}>
            {p.plan.map((k) => (
              <li key={k.skill}><Link href={url(k.questions[0]!.id)} className="group flex flex-wrap items-center gap-x-6 gap-y-1.5 py-3">
                <span className="min-w-0 flex-1 basis-56 leading-snug"><b className="group-hover:text-ndop-700 group-hover:underline">{k.name}</b>{k.points ? <span className="ml-2 text-sm text-laterite-600 tabular-nums">{pts(k.points)}</span> : null}</span>
                {k.ready ? <Badge tone="kola">{t.readyTag}</Badge> : <span className="flex items-center gap-2 text-sm text-encre-2 tabular-nums"><Gauge value={k.done} max={STEPS.length} tone="juste" className="w-24 shrink-0" />{t.done(k.done, STEPS.length)}</span>}
              </Link></li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="copie">
        <h2 id="copie" className="text-2xl font-bold">{t.sheet}</h2>
        <div className="mt-3 space-y-8 border-l-2 border-marge pl-4 sm:pl-6" lang={p.lang}>
          {p.exercises.map((x, i) => (
            <div key={i} className="space-y-3">
              {x.statement ? <ExamText className="text-encre-2">{x.statement}</ExamText> : null}
              <ol className="space-y-2">
                {x.questions.map((q) => (
                  <li key={q.id}><Link href={url(q.id)} data-question className="group block rounded-xl border border-trait bg-white px-4 py-3 hover:border-ndop-700">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-display text-sm font-bold text-laterite-600">{q.label}</span>{q.points !== null ? <span className="text-sm text-encre-3 tabular-nums">{pts(q.points)}</span> : null}</span>
                    <ExamText className="mt-0.5">{q.body}</ExamText>
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-sm" lang={locale}>
                      <Badge tone={!q.skill ? "laterite" : q.answered ? "ndop" : "gris"}>{!q.skill ? t.status.unknown : q.answered ? t.status.answered : t.status.method}</Badge>
                      {q.skillName ? <span className="text-encre-2" lang={p.lang}>{q.skillName}</span> : null}{q.understood ? <Badge tone="kola">{t.readyTag}</Badge> : null}
                    </span>
                  </Link></li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="blanche" className="space-y-4 border-t-2 border-encre pt-6">
        <div><h2 id="blanche" className="text-2xl font-bold">{t.mock}</h2><p className="mt-1 max-w-2xl text-encre-2">{p.canMock ? t.mockText : t.mockNo}</p></div>
        <MockButton paperId={p.id} resume={!!openMock} disabled={!p.canMock} />
        {p.mocks.length ? <ul className="max-w-xl divide-y divide-trait border-y border-trait">{p.mocks.map((m) => (
          <li key={m.id}><Link href={`/eleve/epreuve/${p.id}/blanche/${m.id}`} className="flex items-center justify-between gap-4 py-2.5 hover:underline"><span>{day.format(m.startedAt)}</span><b className="tabular-nums">{m.score !== null ? t.mockScore(String(m.score).replace(".", locale === "en" ? "." : ",")) : m.id === openMock?.id ? t.mockResume : t.mockOld}</b></Link></li>
        ))}</ul> : null}
      </section>

      <footer className="border-t border-trait pt-4"><PaperTools paperId={p.id} title={p.title} /></footer>
    </div>
  );
}
