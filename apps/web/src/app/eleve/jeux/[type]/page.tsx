import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alert } from "@/components/ui/card";
import { BackLink, subjectName } from "@/components/game/arena-parts";
import { GameTile } from "@/components/game/game-tile";
import { cn } from "@/lib/cn";
import { subjectsOf } from "@/lib/arena-view";
import { isRevisionType, lessonsPath, revisionPlace } from "@/lib/game-places";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { arena } from "@/server/games/catalog";

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  const [{ type }, { t }] = await Promise.all([params, getT()]);
  return { title: isRevisionType(type) ? t.games.types[type] : t.games.pageTitle };
}

/** Un seul type d'exercice, pour toute une matière : cartes mémo, méthode étape par étape, calcul malin. */
export default async function TypePage({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: Promise<{ erreur?: string; matiere?: string | string[] }> }) {
  const [{ type }, sp, s] = await Promise.all([params, searchParams, requireUser({ roles: ["STUDENT"] })]);
  if (!isRevisionType(type)) notFound();
  const [a, { t: all, locale }] = await Promise.all([arena(s.user.id), getT()]);
  const t = all.games, open = subjectsOf(a).filter((x) => x.revision.some((r) => r.type === type));
  const subject = open.find((x) => x.code === sp.matiere) ?? open[0];
  if (!subject) redirect("/eleve/jeux");
  const games = subject.revision.find((r) => r.type === type)!.games, place = revisionPlace(type, subject.code);
  const groups = [{ title: t.oneLesson, games: games.filter((g) => g.lesson) }, { title: t.manyLessons, games: games.filter((g) => !g.lesson) }].filter((g) => g.games.length);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <BackLink href={lessonsPath(subject.code)}>{subjectName(subject, locale)}</BackLink>
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.types[type]}</h1>
        <p className="max-w-2xl text-encre-2 sm:text-lg">{t.typeText[type]}</p>
      </header>
      {open.length > 1 ? (
        <nav aria-label={t.subjectsNav} className="flex flex-wrap gap-2">
          {open.map((x) => <Link key={x.code} href={`/eleve/jeux/${type}?matiere=${x.code}`} aria-current={x === subject ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-xl border-2 px-4 font-semibold", x === subject ? "border-ndop-700 bg-ndop-700 text-white" : "border-encre-3 bg-white hover:border-ndop-700")}>{subjectName(x, locale)}</Link>)}
        </nav>
      ) : null}
      {sp.erreur ? <Alert tone="attention">{String(sp.erreur).slice(0, 200)}</Alert> : null}
      {groups.map((g) => (
        <section key={g.title} className="space-y-3">
          {groups.length > 1 ? <h2 className="text-2xl font-bold">{g.title}</h2> : null}
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">{g.games.map(({ game, lesson }) => <GameTile key={game.code} g={game} chapter={place} t={t} {...(lesson && !game.name.includes(lesson) ? { note: lesson } : {})} />)}</ul>
        </section>
      ))}
      <noscript><Alert tone="info">{t.needsJs}</Alert></noscript>
    </div>
  );
}
