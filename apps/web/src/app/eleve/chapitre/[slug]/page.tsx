import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { chapterState, LearningError } from "@/server/learning/service";
import { Alert, Badge, Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { Board } from "@/components/figures/board";
import { figureOf } from "@/components/figures/figure-of";
import { Gauge } from "@/components/ui/gauge";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] });
  const st = await chapterState(s.user.id, (await params).slug).catch(() => null);
  return { title: st?.chapter.title ?? "P2" };
}

const SKILL_TONE = { NOT_STARTED: "gris", LEARNING: "ndop", FRAGILE: "laterite", MASTERED: "kola" } as const;
const LESSON_TONE = { COMPLETED: "kola", IN_PROGRESS: "soleil", AVAILABLE: "ndop", LOCKED: "gris" } as const;

async function load(userId: string, slug: string) {
  try { return await chapterState(userId, slug); }
  catch (e) { if (e instanceof LearningError && e.status === 404) notFound(); throw e; }
}

export default async function ChapitrePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await requireUser({ roles: ["STUDENT"] });
  const st = await load(s.user.id, slug);
  if (st.lessons.length === 0) redirect("/eleve/jeux"); // un boss de classe n'a pas de leçon
  const { t: tt } = await getT();
  const t = tt.chapter;
  const rec = st.recommendation;
  const recSkill = st.skills.find((k) => k.code === rec.skill);
  const done = st.lessons.filter((l) => l.status === "COMPLETED").length;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link href="/eleve" className="text-sm font-semibold text-ndop-600 hover:underline">{t.back}</Link>
        <div className="flex items-start gap-4 max-sm:flex-col-reverse sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{st.chapter.title}</h1>
            {st.chapter.summary ? <p className="mt-2 max-w-2xl text-lg text-encre-2">{st.chapter.summary}</p> : null}
          </div>
          <Board name={figureOf(slug)} className="w-40 shrink-0 rounded-md sm:w-56" />
        </div>
        <p className="text-sm font-semibold text-encre-3">{t.lessonsDone(done, st.lessons.length)}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        {st.diagnostic && !st.diagnostic.last ? (
          <div className="tableau rounded-[var(--radius-card)] p-5">
            <p className="text-sm font-semibold text-craie-jaune">{t.start}</p>
            <h2 className="mt-1 text-2xl font-bold">{t.diagTitle(st.diagnostic.items)}</h2>
            <p className="mt-2 text-white/85">{t.diagPitch}</p>
            <Link href={`/eleve/chapitre/${slug}/diagnostic`} className={cn(buttonClass("soleil", "lg"), "mt-5")}>{t.diagGo}</Link>
          </div>
        ) : (
          <Card className="border-2 border-ndop-700">
            <p className="text-sm font-semibold text-ndop-600">{t.rec[rec.kind]}</p>
            <h2 className="mt-1 text-2xl font-bold">{rec.kind === "done" ? t.allMastered : recSkill?.name ?? t.keepGoing}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-encre-2">{rec.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            {rec.lessonSlug ? <Link href={`/eleve/chapitre/${slug}/lecon/${rec.lessonSlug}`} className={cn(buttonClass("primaire", "lg"), "mt-5")}>{t.continue}</Link> : null}
          </Card>
        )}

        {st.diagnostic ? <Card>
          <h2 className="text-lg font-bold">{t.diagnostic}</h2>
          {st.diagnostic.last ? (
            <>
              <p className="mt-1 text-encre-2">{t.lastResult(Math.round(Number(st.diagnostic.last.score) * 100), st.diagnostic.last.startLevel)}</p>
              <Link href={`/eleve/chapitre/${slug}/diagnostic`} className={cn(buttonClass("contour", "sm"), "mt-3")}>{t.redo}</Link>
            </>
          ) : <p className="mt-1 text-encre-2">{t.notYet}</p>}
        </Card> : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-carreau py-4">
        <div>
          <h2 className="text-xl font-bold">{t.gamesTitle}</h2>
          <p className="text-encre-2">{t.gamesText}</p>
        </div>
        <Link href={`/eleve/chapitre/${slug}/jeux`} className={buttonClass("primaire")}><Icon name="jeux" size={20} />{t.gamesGo}</Link>
      </div>

      <section aria-labelledby="lecons" className="space-y-3">
        <h2 id="lecons" className="text-2xl font-bold">{t.steps(st.lessons.length)}</h2>
        <ol className="marge border-y border-carreau">
          {st.lessons.map((l, i) => {
            const meta = { label: t.lessonStatus[l.status], tone: LESSON_TONE[l.status] };
            const inner = (
              <div className={cn("flex min-h-18 items-center transition-colors", l.status !== "LOCKED" && "group-hover:bg-ndop-50/60")}>
                <span className={cn("flex w-14 shrink-0 justify-center font-display text-xl font-bold",
                  l.status === "COMPLETED" ? "text-kola-600" : l.status === "LOCKED" ? "text-encre-3" : "text-laterite-600")}>
                  {l.status === "COMPLETED" ? <Icon name="juste" size={26} /> : l.status === "LOCKED" ? <Icon name="cadenas" size={20} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1 py-3 pr-2 pl-3">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{l.title}</p><Badge tone={meta.tone}>{meta.label}</Badge></div>
                  <p className="text-sm text-encre-3">{l.status === "LOCKED" ? l.reason : t.toValidate(Math.min(l.correct, l.needed), l.needed)}</p>
                </div>
                {l.status !== "LOCKED" ? <Icon name="fleche" size={20} className="shrink-0 text-ndop-700" /> : null}
              </div>
            );
            return <li key={l.id} className="border-b border-carreau last:border-b-0">{l.status === "LOCKED" ? inner : <Link className="group block" href={`/eleve/chapitre/${slug}/lecon/${l.slug}`}>{inner}</Link>}</li>;
          })}
        </ol>
      </section>

      <section aria-labelledby="competences" className="space-y-3">
        <h2 id="competences" className="text-2xl font-bold">{t.skills}</h2>
        <p className="text-sm text-encre-3">{t.skillsNote}</p>
        <ul className="grid border-t border-carreau sm:grid-cols-2 sm:gap-x-8">
          {st.skills.map((k) => {
            const m = { label: t.skillStatus[k.state.status], tone: SKILL_TONE[k.state.status] };
            return (
              <li key={k.code} className="border-b border-carreau py-3.5">
                <div className="flex items-start justify-between gap-2"><p className="font-semibold">{k.name}</p><Badge tone={m.tone}>{m.label}</Badge></div>
                <div className="mt-2" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k.state.mastery * 100)} aria-label={t.masteryOf(k.name)}>
                  <Gauge value={k.state.mastery} max={1} tone={k.state.status === "MASTERED" ? "juste" : "encre"} />
                </div>
                <p className="mt-1.5 text-xs text-encre-3 tabular-nums">{t.mastery(Math.round(k.state.mastery * 100), k.state.correct, k.state.attempts)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <noscript><Alert tone="info">{t.needsJs}</Alert></noscript>
    </div>
  );
}
