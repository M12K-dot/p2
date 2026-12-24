import Link from "next/link";
import { Alert, Card } from "@/components/ui/card";
import { Icon } from "@/components/icons";
import { GameTile } from "@/components/game/game-tile";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { arena, type ArenaChapter } from "@/server/games/catalog";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.games.pageTitle };
}

const tally = (c: ArenaChapter) => ({ stars: c.games.reduce((n, g) => n + g.stars, 0), max: c.games.reduce((n, g) => n + g.maxStars, 0) });

/** L'arène : les jeux de la classe, chapitre par chapitre, puis les cartes mémo et la méthode, et le boss au bout. */
export default async function ArenePage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const [sp, s] = await Promise.all([searchParams, requireUser({ roles: ["STUDENT"] })]);
  const [a, { t: all }] = await Promise.all([arena(s.user.id), getT()]);
  const t = all.games;
  const programme = a.chapters.filter((c) => c.kind === "lesson"), extras = a.chapters.filter((c) => c.kind !== "lesson");
  const boss = a.bosses.flatMap((b) => b.games)[0];

  const chapter = (c: ArenaChapter, i: number | null) => {
    const { stars, max } = tally(c);
    return (
      <li key={c.id} id={c.slug} className="scroll-mt-32">
        <div className="flex items-start gap-3" lang={c.games[0]?.lang}>
          <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl font-display font-bold", stars === max ? "bg-soleil-400 text-encre" : stars > 0 ? "bg-laterite-500 text-white" : "bg-ndop-700 text-white")}>{i ?? <Icon name={c.kind === "memo" ? "memo" : "astuce"} />}</span>
          <div className="min-w-0 flex-1">
            <h3 className="text-xl leading-tight font-bold sm:text-2xl">{c.title}</h3>
            {c.summary ? <p className="mt-0.5 leading-snug text-encre-2">{c.summary}</p> : null}
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm font-semibold tabular-nums">
              <span className="text-soleil-700">{t.stars(stars, max)}</span>
              {c.lessons ? <Link className="text-ndop-600 underline-offset-2 hover:underline" href={`/eleve/chapitre/${c.slug}`}>{t.openLessons} ({c.lessonsDone}/{c.lessons})</Link> : null}
            </p>
          </div>
        </div>
        <ul className={cn("mt-3 grid gap-3 sm:grid-cols-2 sm:gap-4", c.games.length !== 2 && "lg:grid-cols-3")}>{c.games.map((g) => <GameTile key={g.code} g={g} chapter={c.slug} t={t} />)}</ul>
      </li>
    );
  };

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold sm:text-4xl">{t.arena}{a.levelName ? <span className="text-ndop-500">, {a.levelName}{a.trackCode ? ` ${a.trackCode}` : ""}</span> : null}</h1>
            <p className="mt-1.5 text-encre-2 sm:text-lg">{a.total ? t.arenaIntro : t.arenaEmpty}</p>
          </div>
          {a.total ? (
            <div className="w-full max-w-sm rounded-2xl border border-trait bg-white p-4 sm:w-80">
              <p className="flex justify-between gap-2 text-sm font-semibold tabular-nums"><span className="flex items-center gap-1.5 text-soleil-700"><Icon name="etoile" size={18} />{t.stars(a.stars, a.maxStars)}</span><span className="text-encre-3">{t.arenaWon(a.won, a.total)}</span></p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-craie-2" aria-hidden><div className="h-full rounded-full bg-soleil-400" style={{ width: `${a.maxStars ? Math.max(a.stars ? 3 : 0, (a.stars / a.maxStars) * 100) : 0}%` }} /></div>
            </div>
          ) : null}
        </div>
        {a.total ? <p className="flex items-center gap-2 font-semibold text-ndop-700"><Icon name="etoile" />{t.chooseLevel}</p> : null}
      </header>
      {sp.erreur ? <Alert tone="attention">{sp.erreur.slice(0, 200)}</Alert> : null}

      {a.chapters.length > 2 ? (
        <nav aria-label={t.jumpTo} className="sans-barre sticky top-[3.875rem] z-10 -mx-4 flex gap-2 overflow-x-auto border-b border-trait bg-craie/95 px-4 py-2.5 backdrop-blur md:top-[4.375rem]">
          {[...programme, ...extras].map((c) => {
            const { stars, max } = tally(c);
            return <a key={c.id} href={`#${c.slug}`} className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border-2 bg-white px-3 py-1.5 text-sm font-semibold hover:border-ndop-400", c.kind === "lesson" ? "border-trait" : "border-soleil-400")}>{c.kind === "memo" ? <Icon name="memo" size={16} /> : null}{c.title}<span className="text-xs text-encre-3 tabular-nums">{stars}/{max}</span></a>;
          })}
          {boss ? <a href="#boss" className="inline-flex shrink-0 items-center rounded-full bg-ndop-800 px-3 py-1.5 text-sm font-semibold text-white">{boss.name}</a> : null}
        </nav>
      ) : null}

      <ol className="space-y-10">{programme.map((c, i) => chapter(c, i + 1))}</ol>

      {extras.length ? (
        <section aria-labelledby="autrement" className="space-y-6 rounded-[var(--radius-card)] border-2 border-soleil-300 bg-soleil-100/40 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl"><h2 id="autrement" className="text-2xl font-bold sm:text-3xl">{t.otherWays}</h2><p className="mt-1 text-encre-2">{t.otherWaysText}</p></div>
            <Link href="/eleve/memo" className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-ndop-700 px-4 font-semibold text-white hover:bg-ndop-600"><Icon name="memo" size={20} />{t.openMemo}</Link>
          </div>
          <ul className="space-y-8">{extras.map((c) => chapter(c, null))}</ul>
        </section>
      ) : null}

      {a.bosses.length ? <ul id="boss" className="grid scroll-mt-32 gap-4">{a.bosses.flatMap((b) => b.games.map((g) => <GameTile key={g.code} g={g} chapter={b.slug} t={t} classBoss />))}</ul> : null}
      {a.total ? <noscript><Alert tone="info">{t.needsJs}</Alert></noscript> : <Card><Link href="/eleve" className="font-semibold text-ndop-600 hover:underline">{all.chapter.back}</Link></Card>}
    </div>
  );
}
