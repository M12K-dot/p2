import { requireUser } from "@/server/auth/session";
import { rewardsProfile } from "@/server/gamification/service";
import { leaderboardOptInAction } from "@/app/actions/games";
import { Alert, Badge, Card, Stat } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { BadgeIcon } from "@/components/game/badge-icon";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.rewards.title };
}


function Bar({ value, max, tone }: { value: number; max: number; tone: string }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-craie-2">
      <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </div>
  );
}

export default async function RecompensesPage() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { locale, t: all } = await getT();
  const t = all.rewards, zone = locale === "en" ? "en-GB" : "fr-CM";
  const fmt = new Intl.DateTimeFormat(zone, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
  const fmtDay = new Intl.DateTimeFormat(zone, { dateStyle: "long", timeZone: "Africa/Douala" });
  const p = await rewardsProfile(s.user.id, new Date(), locale);
  if (!p) return <Alert tone="erreur">{all.dashboard.profileMissing}</Alert>;
  const trophies = p.badges.filter((b) => b.isTrophy);
  const badges = p.badges.filter((b) => !b.isTrophy);
  const owned = p.badges.filter((b) => b.awardedAt).length;
  const daily = p.missions.filter((m) => m.kind === "DAILY");
  const weekly = p.missions.filter((m) => m.kind === "WEEKLY");

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-extrabold">{t.title}</h1>
        <p className="max-w-2xl text-lg text-encre-2">{t.intro}</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label={t.summaryAria}>
        <Card className="p-4 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-encre-3">{t.levelLabel}</p>
          <p className="mt-1 font-display text-3xl font-bold text-ndop-700 tabular-nums">{p.level}</p>
          <div className="mt-2" aria-hidden><Bar value={p.into} max={p.needed} tone="bg-soleil-500" /></div>
          <p className="mt-1 text-sm text-encre-3 tabular-nums">{t.toNext(p.into, p.needed, p.level + 1)}</p>
        </Card>
        <Stat label={t.xpTotal} value={p.xpTotal} hint={t.thisWeek(p.weekXp)} tone="soleil" />
        <Stat label={t.starsLabel} value={p.stars} hint={t.starsHint} tone="kola" />
        <Stat label={t.streak} value={t.streakValue(p.streak.current)} hint={p.streak.activeToday ? t.streakToday(p.streak.longest) : t.streakKeep(p.streak.longest)} tone="laterite" />
      </section>

      <section aria-labelledby="missions" className="grid gap-4 lg:grid-cols-2">
        <h2 id="missions" className="sr-only">{t.missions}</h2>
        {[{ title: t.daily, list: daily, note: t.dailyNote }, { title: t.weekly, list: weekly, note: t.weeklyNote }].map((grp) => (
          <Card key={grp.title}>
            <h3 className="text-lg font-bold">{grp.title}</h3>
            <p className="text-sm text-encre-3">{grp.note}</p>
            <ul className="mt-3 space-y-3">
              {grp.list.map((m) => (
                <li key={m.code}>
                  <div className="flex items-start justify-between gap-3">
                    <p className={cn("font-semibold", m.done && "text-kola-700")}>{m.title}</p>
                    {m.done ? <Badge tone="kola">{t.done}</Badge> : <span className="shrink-0 text-sm font-semibold text-soleil-700">+{m.rewardXp} XP</span>}
                  </div>
                  <div className="mt-1.5" aria-label={t.outOf(Math.min(m.progress, m.target), m.target)}><Bar value={m.progress} max={m.target} tone={m.done ? "bg-kola-500" : "bg-ndop-500"} /></div>
                  <p className="mt-0.5 text-xs text-encre-3 tabular-nums">{Math.min(m.progress, m.target)} / {m.target}</p>
                </li>
              ))}
              {grp.list.length === 0 ? <li className="text-sm text-encre-3">{t.noMission}</li> : null}
            </ul>
          </Card>
        ))}
      </section>

      <section aria-labelledby="trophees" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="trophees" className="text-2xl font-bold">{t.badges}</h2>
          <p className="text-sm font-semibold text-encre-3">{t.owned(owned, p.badges.length)}</p>
        </div>
        {[trophies, badges].map((list, k) => (
          <ul key={k} className={cn("grid gap-3", k === 0 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3")}>
            {list.map((b) => (
              <li key={b.code} className={cn("flex items-center gap-3 rounded-[var(--radius-card)] border p-4", b.awardedAt ? "border-soleil-300 bg-white shadow-[var(--shadow-relief)]" : "border-trait bg-craie")}>
                <BadgeIcon iconKey={b.iconKey} trophy={b.isTrophy} earned={!!b.awardedAt} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-sm text-encre-2">{b.description}</p>
                  {b.awardedAt ? (
                    <p className="mt-1 text-xs font-semibold text-kola-700">{t.got(fmtDay.format(b.awardedAt))}</p>
                  ) : b.progress ? (
                    <div className="mt-1.5">
                      <Bar value={b.progress.done} max={b.progress.target} tone="bg-ndop-400" />
                      <p className="mt-0.5 text-xs text-encre-3 tabular-nums">{Math.min(b.progress.done, b.progress.target)} / {b.progress.target}</p>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">{t.recent}</h2>
          {p.recent.length ? (
            <ul className="mt-2 divide-y divide-trait">
              {p.recent.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span><span className="font-semibold">{t.reason[r.reason] ?? r.reason}</span> <span className="text-encre-3">· {fmt.format(r.at)}</span></span>
                  <span className="font-semibold tabular-nums text-soleil-700">+{r.amount}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-encre-2">{t.recentNone}</p>}
        </Card>
        <Card>
          <h2 className="text-lg font-bold">{t.how}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-encre-2">
            {t.howList(p.rules.exercise, Math.round(p.rules.hintPenalty * 100), p.rules.softCap, p.rules.star).map((x) => <li key={x}>{x}</li>)}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-bold">{t.boards}</h2>
        <p className="mt-1 text-encre-2">
          {p.leaderboardOptIn
            ? <>{t.boardsIn} <span className="font-mono font-semibold">{p.pseudonym}</span>. {t.boardsInEnd}</>
            : <>{t.boardsOut} <span className="font-mono font-semibold">{p.pseudonym}</span> {t.boardsOutEnd}</>}
        </p>
        <form action={leaderboardOptInAction} className="mt-3">
          <input type="hidden" name="optIn" value={p.leaderboardOptIn ? "0" : "1"} />
          <input type="hidden" name="back" value="/eleve/recompenses" />
          <button className={buttonClass(p.leaderboardOptIn ? "contour" : "primaire", "sm")}>{p.leaderboardOptIn ? t.optOut : t.optIn}</button>
        </form>
      </Card>
    </div>
  );
}
