import Link from "next/link";
import { Alert, Card } from "@/components/ui/card";
import { GameTile } from "@/components/game/game-tile";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { arena } from "@/server/games/catalog";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.games.pageTitle };
}

/** L'arène : tous les jeux de la classe de l'élève, chapitre par chapitre, et le boss au bout. */
export default async function ArenePage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const [sp, s] = await Promise.all([searchParams, requireUser({ roles: ["STUDENT"] })]);
  const [a, { t: all }] = await Promise.all([arena(s.user.id), getT()]);
  const t = all.games;
  const pct = a.maxStars ? Math.round((a.stars / a.maxStars) * 100) : 0;

  return (
    <div className="space-y-8">
      <header className="motif-ndop overflow-hidden rounded-[var(--radius-card)] p-6 text-white sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-soleil-300">{a.levelName}{a.trackCode ? ` · ${a.trackCode}` : ""}</p>
        <h1 className="mt-1 text-4xl font-extrabold">{t.arena}</h1>
        <p className="mt-2 max-w-2xl text-lg text-white/85">{a.total ? t.arenaIntro : t.arenaEmpty}</p>
        {a.total ? (
          <div className="mt-5 max-w-xl">
            <div className="flex flex-wrap justify-between gap-2 font-semibold tabular-nums"><span className="text-soleil-300">{t.stars(a.stars, a.maxStars)}</span><span className="text-white/80">{t.arenaWon(a.won, a.total)}</span></div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-ndop-950/60" aria-hidden><div className="h-full rounded-full bg-soleil-400" style={{ width: `${pct}%` }} /></div>
          </div>
        ) : null}
      </header>
      {sp.erreur ? <Alert tone="attention">{sp.erreur.slice(0, 200)}</Alert> : null}

      {/* Le fil relie les chapitres jusqu'au boss, comme les étapes d'un tissage. */}
      <ol className="relative space-y-10 before:absolute before:top-6 before:bottom-6 before:left-[1.35rem] before:w-1 before:rounded-full before:bg-ndop-200 max-sm:before:hidden">
        {a.chapters.map((c, i) => {
          const stars = c.games.reduce((n, g) => n + g.stars, 0), max = c.games.reduce((n, g) => n + g.maxStars, 0);
          return (
            <li key={c.id} className="relative sm:pl-16">
              <span aria-hidden className={`absolute top-0 left-0 hidden size-12 place-items-center border-4 border-craie font-display text-lg font-bold sm:grid ${stars === max ? "bg-soleil-400 text-encre" : stars > 0 ? "bg-laterite-500 text-white" : "bg-ndop-700 text-white"}`} style={{ borderRadius: "0.9rem", rotate: "45deg" }}><span style={{ rotate: "-45deg" }}>{i + 1}</span></span>
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1" lang={c.games[0]?.lang}>
                <div>
                  <h2 className="text-2xl font-bold">{c.title}</h2>
                  {c.summary ? <p className="text-encre-2">{c.summary}</p> : null}
                </div>
                <p className="text-sm font-semibold text-soleil-700 tabular-nums">{t.stars(stars, max)}</p>
              </div>
              {c.lessons ? <p className="mt-1 text-sm text-encre-3">{t.lessons(c.lessonsDone, c.lessons)} · <Link className="font-semibold text-ndop-600 hover:underline" href={`/eleve/chapitre/${c.slug}`}>{t.openLessons}</Link></p> : null}
              <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{c.games.map((g) => <GameTile key={g.code} g={g} chapter={c.slug} t={t} />)}</ul>
            </li>
          );
        })}
      </ol>

      {a.bosses.length ? <ul className="grid gap-4">{a.bosses.flatMap((b) => b.games.map((g) => <GameTile key={g.code} g={g} chapter={b.slug} t={t} classBoss />))}</ul> : null}
      {a.total ? <Alert tone="info">{t.needsJs}</Alert> : <Card><Link href="/eleve" className="font-semibold text-ndop-600 hover:underline">{all.chapter.back}</Link></Card>}
    </div>
  );
}
