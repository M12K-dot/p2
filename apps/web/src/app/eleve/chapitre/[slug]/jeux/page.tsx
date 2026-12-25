import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { gamesForChapter } from "@/server/games/service";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { BackLink, StarBar, subjectName } from "@/components/game/arena-parts";
import { GameTile } from "@/components/game/game-tile";
import { byType, type LessonGames } from "@/lib/arena-view";
import { BOSS_PLACE, lessonsPath, placePath, revisionPlace } from "@/lib/game-places";
import { Board } from "@/components/figures/board";
import { figureOf } from "@/components/figures/figure-of";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.games.chapterTitle };
}

/** Les exercices d'une seule leçon, rangés par type. Une autre leçon ne s'ouvre que si l'élève la choisit, tout en bas. */
export default async function JeuxPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const s = await requireUser({ roles: ["STUDENT"] });
  const data = await gamesForChapter(s.user.id, slug).catch((e) => {
    if (e instanceof LearningError && e.status === 404) notFound();
    throw e;
  });
  const error = sp.erreur ? String(sp.erreur).slice(0, 200) : undefined;
  if (data.kind === "boss") redirect(placePath(BOSS_PLACE, error ? { error } : {}));
  // anciennes pages « Cartes mémo » et « Méthode et calcul malin »
  if (data.kind === "extra") redirect(data.memo ? placePath(revisionPlace("cartes", data.subject), error ? { error } : {}) : `${lessonsPath(data.subject)}${error ? `&erreur=${encodeURIComponent(error)}` : ""}#reviser`);
  const { t: { games: t }, locale } = await getT();
  if (data.kind === "empty") return (
    <div className="space-y-4">
      <BackLink href={`/eleve/chapitre/${slug}`}>{data.title}</BackLink>
      <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.chapterTitle}</h1>
      <Alert tone="info">{t.none}</Alert>
    </div>
  );
  const { lesson, before, after } = data, sections = byType(lesson.games);
  const step = (l: LessonGames, next: boolean) => (
    <Link href={`/eleve/chapitre/${l.slug}/jeux`} className={cn(buttonClass(next ? "primaire" : "contour", "lg"), "h-auto min-h-14 min-w-0 justify-between gap-3 py-2.5 text-left", next ? "sm:col-start-2" : "")}>
      {next ? null : <Icon name="retour" size={20} className="shrink-0" />}
      <span className="min-w-0 flex-1"><span className={cn("block text-sm", next ? "text-white/75" : "text-encre-3")}>{next ? t.after : t.before}</span><span className="block leading-tight">{l.title}</span></span>
      {next ? <Icon name="fleche" size={20} className="shrink-0" /> : null}
    </Link>
  );

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <BackLink href={lessonsPath(data.subject.code, slug)}>{data.subjects > 1 ? subjectName(data.subject, locale) : t.backLessons}</BackLink>
        <p className="text-sm font-semibold text-laterite-600">{t.lessonOf(data.index + 1, data.count)}</p>
        <div lang={lesson.games[0]?.lang} className="flex items-start gap-4 max-sm:flex-col-reverse sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{lesson.title}</h1>
            {lesson.summary ? <p className="mt-2 max-w-2xl text-encre-2 sm:text-lg">{lesson.summary}</p> : null}
          </div>
          <Board name={figureOf(slug)} className="w-40 shrink-0 rounded-md sm:w-56" />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <StarBar stars={lesson.stars} max={lesson.maxStars} t={t} className="w-56" />
          {lesson.lessons ? <Link className="inline-flex min-h-11 items-center font-semibold text-ndop-600 underline-offset-2 hover:underline" href={`/eleve/chapitre/${slug}`}>{t.methodSheet(lesson.lessonsDone, lesson.lessons)}</Link> : null}
        </div>
        <p className="flex items-center gap-2 text-encre-2"><Icon name="etoile" size={18} className="shrink-0 text-ndop-700" />{t.chooseLevel}</p>
      </header>
      {error ? <Alert tone="attention">{error}</Alert> : null}

      {sections.map((x) => (
        <section key={x.type} aria-labelledby={`type-${x.type}`} className="space-y-3">
          <h2 id={`type-${x.type}`} className="flex items-baseline gap-2 text-2xl font-bold">{t.types[x.type]}{x.type === "boss" ? null : <span className="text-base font-semibold text-encre-3 tabular-nums">{x.games.length}</span>}</h2>
          <ul className={cn("grid gap-3 sm:grid-cols-2 sm:gap-4", x.games.length > 2 && x.games.length !== 4 && "lg:grid-cols-3")}>{x.games.map((g) => <GameTile key={g.code} g={g} chapter={slug} t={t} />)}</ul>
        </section>
      ))}

      <nav aria-label={t.lessonEnd} className="space-y-4 border-t-[3px] border-marge pt-5">
        <p className="font-display text-xl font-bold">{t.lessonEnd}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {after ? step(after, true) : null}
          {before ? <div className="grid sm:col-start-1 sm:row-start-1">{step(before, false)}</div> : null}
        </div>
      </nav>
      <noscript><Alert tone="info">{t.needsJs}</Alert></noscript>
    </div>
  );
}
