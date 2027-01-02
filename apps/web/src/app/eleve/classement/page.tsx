import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { leaderboards, periodStart, type Period } from "@/server/gamification/leaderboard";
import { loadRewardRules } from "@/server/gamification/service";
import { leaderboardOptInAction } from "@/app/actions/games";
import { Portrait } from "@/components/arena/portrait";
import { Icon } from "@/components/icons";
import { Alert, Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.leaderboard.title };
}

export default async function ClassementPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const sp = await searchParams;
  const period: Period = sp.periode === "total" ? "ALL_TIME" : "WEEKLY";
  const s = await requireUser({ roles: ["STUDENT"] });
  const now = new Date();
  const { locale, t: all } = await getT();
  const t = all.leaderboard, fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { timeStyle: "short", timeZone: "Africa/Douala" });
  const [{ boards, optIn }, rules] = await Promise.all([leaderboards(s.user.id, period, now, locale), loadRewardRules()]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="max-w-2xl text-lg text-encre-2">
          {t.intro}
        </p>
      </header>

      <Link href="/eleve/tournoi" className="tableau group flex items-center gap-4 rounded-[var(--radius-card)] px-4 py-3 hover:bg-tableau-2">
        <span className="text-craie-jaune"><Icon name="tournoi" size={34} /></span>
        <span className="min-w-0 flex-1"><span className="block font-display text-xl leading-tight font-bold">{all.tournoi.title}</span><span className="block text-sm leading-snug">{all.tournoi.home.text}</span></span>
        <Icon name="fleche" size={22} className="shrink-0" />
      </Link>

      <nav aria-label={t.period} className="inline-flex border-b-2 border-trait">
        {([["WEEKLY", t.week, "/eleve/classement"], ["ALL_TIME", t.all, "/eleve/classement?periode=total"]] as const).map(([p, label, href]) => (
          <Link key={p} href={href} aria-current={period === p ? "page" : undefined}
            className={cn("-mb-0.5 border-b-[3px] px-4 py-2 font-semibold", period === p ? "border-marge" : "border-transparent text-encre-2 hover:border-encre-3")}>
            {label}
          </Link>
        ))}
      </nav>

      {!optIn ? (
        <Alert tone="info" title={t.outTitle}>
          <form action={leaderboardOptInAction} className="mt-1 flex flex-wrap items-center gap-3">
            <span>{t.outText}</span>
            <input type="hidden" name="optIn" value="1" />
            <button className={buttonClass("primaire", "sm")}>{t.join}</button>
          </form>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {boards.map((b) => (
          <Card key={b.id}>
            <h2 className="text-lg font-bold">{b.title}</h2>
            <p className="text-sm text-encre-3">{period === "WEEKLY" ? t.weekOf(new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${periodStart(rules, now)}T00:00:00Z`))) : t.sinceStart}{b.computedAt ? t.computed(fmt.format(b.computedAt)) : ""}</p>
            {b.entries.length ? (
              <ol className="mt-3 space-y-1">
                {b.entries.map((e, i) => (
                  <li key={i} className={cn("flex items-center gap-3 border-b border-carreau py-1.5 pr-2 last:border-b-0", e.me && "bg-soleil-100 font-bold")}>
                    <span className={cn("w-9 shrink-0 text-center font-display text-xl font-bold tabular-nums",
                      e.rank <= 3 ? "text-laterite-600" : "text-encre-2")}>{e.rank}</span>
                    <Portrait look={e.look} className="w-11 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{e.displayName}{e.me ? t.you : ""}</span>
                    <span className="tabular-nums">{e.score} XP</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-3 text-encre-2">{t.empty}</p>}
            {optIn && !b.entries.some((e) => e.me) ? (
              <p className="mt-3 font-semibold">{b.me.rank !== null ? t.beyond(b.me.rank, Math.max(b.me.rank, b.total), b.me.score) : t.first}</p>
            ) : null}
            {b.total > 1 ? <p className="mt-2 text-sm text-encre-3">{t.ranked(b.total)}</p> : null}
          </Card>
        ))}
      </div>
      {boards.length === 0 ? <Alert tone="info">{t.none}</Alert> : null}

      {optIn ? (
        <form action={leaderboardOptInAction}>
          <input type="hidden" name="optIn" value="0" />
          <button className="text-sm font-semibold text-encre-3 underline hover:text-encre">{t.leave}</button>
        </form>
      ) : null}
    </div>
  );
}
