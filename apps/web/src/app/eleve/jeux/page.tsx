import Link from "next/link";
import { Alert, Card } from "@/components/ui/card";
import { Icon } from "@/components/icons";
import { BackLink, LessonRow, StarBar, SubjectRow, subjectName } from "@/components/game/arena-parts";
import { GameTile } from "@/components/game/game-tile";
import { OldAnchor } from "@/components/game/old-anchor";
import { SubjectMark } from "@/components/game/subject-mark";
import { getT } from "@/i18n/server";
import { subjectsOf, type SubjectGames } from "@/lib/arena-view";
import { BOSS_PLACE } from "@/lib/game-places";
import { requireUser } from "@/server/auth/session";
import { arena } from "@/server/games/catalog";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.games.pageTitle };
}

const TYPE_ICON = { cartes: "memo", etapes: "aventure", calcul: "astuce" } as const;

/**
 * L'arène se choisit par étapes : la matière (s'il y en a plusieurs), puis la
 * leçon. Aucun exercice ici : chacun est sur la page de sa leçon, pour qu'en
 * faisant défiler on n'entre jamais dans une autre.
 */
export default async function ArenePage({ searchParams }: { searchParams: Promise<{ erreur?: string; matiere?: string | string[] }> }) {
  const [sp, s] = await Promise.all([searchParams, requireUser({ roles: ["STUDENT"] })]);
  const [a, { t: all, locale }] = await Promise.all([arena(s.user.id), getT()]);
  const t = all.games, subjects = subjectsOf(a), many = subjects.length > 1;
  // matière inconnue ou d'une autre classe : on revient au choix
  const subject: SubjectGames | null = many ? subjects.find((x) => x.code === sp.matiere) ?? null : subjects[0] ?? null;
  const bosses = subject ? subject.bosses : subjects.flatMap((x) => x.bosses);
  const pages = Object.fromEntries(a.chapters.map((c) => [c.slug, `/eleve/chapitre/${c.slug}/jeux`]));
  const stars = many && subject ? subject : a;

  return (
    <div className="space-y-8">
      <OldAnchor pages={pages} />
      <header className="space-y-3">
        {many && subject ? <BackLink href="/eleve/jeux">{t.allSubjects}</BackLink> : null}
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="flex w-full max-w-2xl items-center gap-4">
            {many && subject ? <SubjectMark code={subject.code} className="size-16" /> : null}
            <div className="min-w-0">
              {many && subject
                ? <h1 className="text-3xl font-extrabold sm:text-4xl">{subjectName(subject, locale)}</h1>
                : <h1 className="text-3xl font-extrabold sm:text-4xl">{t.arena}{a.levelName ? <span className="text-ndop-500">, {a.levelName}{a.trackCode ? ` ${a.trackCode}` : ""}</span> : null}</h1>}
              {many && subject ? null : <p className="mt-1.5 text-encre-2 sm:text-lg">{a.total ? t.arenaIntro : t.arenaEmpty}</p>}
            </div>
          </div>
          {a.total ? (
            <div className="w-full max-w-sm rounded-2xl border border-trait bg-white p-4 sm:w-80">
              <StarBar stars={stars.stars} max={stars.maxStars} t={t} />
              {many && subject ? null : <p className="mt-1.5 text-sm font-semibold text-encre-3 tabular-nums">{t.arenaWon(a.won, a.total)}</p>}
            </div>
          ) : null}
        </div>
      </header>
      {sp.erreur ? <Alert tone="attention">{String(sp.erreur).slice(0, 200)}</Alert> : null}

      {many && !subject ? (
        <section aria-labelledby="matieres" className="space-y-3">
          <h2 id="matieres" className="text-2xl font-bold">{t.subjectsTitle}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">{subjects.map((x) => <li key={x.code}><SubjectRow s={x} t={t} locale={locale} /></li>)}</ul>
        </section>
      ) : null}

      {subject?.lessons.length ? (
        <section aria-labelledby="lecons" className="space-y-3">
          <div><h2 id="lecons" className="text-2xl font-bold">{t.lessonsTitle}</h2><p className="text-encre-2">{t.lessonsHint}</p></div>
          <ol className="grid gap-3 md:grid-cols-2">{subject.lessons.map((l, i) => <LessonRow key={l.id} l={l} index={i} t={t} />)}</ol>
        </section>
      ) : null}

      {subject?.revision.length ? (
        <section aria-labelledby="reviser" className="space-y-3 rounded-[var(--radius-card)] border-2 border-soleil-300 bg-soleil-100/40 p-4 sm:p-6">
          <div className="max-w-2xl"><h2 id="reviser" className="scroll-mt-24 text-2xl font-bold">{t.reviseTitle}</h2><p className="mt-0.5 text-encre-2">{t.reviseText}</p></div>
          <ul className="grid gap-3 md:grid-cols-3">
            {subject.revision.map((r) => (
              <li key={r.type}>
                <Link href={`/eleve/jeux/${r.type}?matiere=${subject.code}`} className="group flex h-full items-center gap-3.5 rounded-2xl border border-trait bg-white p-3.5 hover:border-ndop-400">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-soleil-300 text-encre"><Icon name={TYPE_ICON[r.type]} /></span>
                  <span className="min-w-0 flex-1"><span className="block font-display text-lg leading-tight font-bold group-hover:text-ndop-700">{t.types[r.type]}</span><span className="block text-sm text-encre-3">{t.exercises(r.games.length)}</span><StarBar stars={r.stars} max={r.maxStars} t={t} className="mt-1" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {bosses.length ? <ul id="boss" className="grid scroll-mt-24 gap-4">{bosses.map(({ game }) => <GameTile key={game.code} g={game} chapter={BOSS_PLACE} t={t} classBoss />)}</ul> : null}
      {a.total ? null : <Card><Link href="/eleve" className="font-semibold text-ndop-600 hover:underline">{all.chapter.back}</Link></Card>}
    </div>
  );
}
