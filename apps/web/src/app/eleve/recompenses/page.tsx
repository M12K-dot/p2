import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { rewardsProfile } from "@/server/gamification/service";
import { withinReach } from "@/lib/within-reach";
import { leaderboardOptInAction } from "@/app/actions/games";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { Gauge } from "@/components/ui/gauge";
import { Icon } from "@/components/icons";
import { MissionList } from "@/components/game/mission-list";
import { BadgeIcon } from "@/components/game/badge-icon";
import { cn } from "@/lib/cn";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.rewards.title };
}

export default async function RecompensesPage() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { locale, t: all } = await getT();
  const t = all.rewards, zone = locale === "en" ? "en-GB" : "fr-CM", tz = "Africa/Douala";
  const fmt = new Intl.DateTimeFormat(zone, { day: "numeric", month: "long", timeZone: tz });
  const fmtDay = new Intl.DateTimeFormat(zone, { dateStyle: "long", timeZone: tz });
  const fmtStamp = new Intl.DateTimeFormat(zone, { day: "numeric", month: "short", timeZone: tz });
  const p = await rewardsProfile(s.user.id, new Date(), locale);
  if (!p) return <Alert tone="erreur">{all.dashboard.profileMissing}</Alert>;
  const won = p.badges.filter((b) => b.awardedAt).sort((a, b) => b.awardedAt!.getTime() - a.awardedAt!.getTime());
  const part = (b: (typeof p.badges)[number]) => (b.progress ? b.progress.done / Math.max(1, b.progress.target) : 0);
  const left = p.badges.filter((b) => !b.awardedAt).sort((a, b) => part(b) - part(a) || a.tier - b.tier);
  const near = withinReach(p.missions, left);
  const toLevel = Math.max(0, p.needed - p.into), answers = Math.ceil(toLevel / Math.max(1, p.rules.exercise.d1));

  return (
    <div className="space-y-10">
      <header>
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-2 max-w-2xl text-encre-2">{t.intro}</p>
      </header>

      {/* Où j'en suis : au tableau */}
      <section aria-label={t.summaryAria} className="tableau rounded-[var(--radius-card)] p-5 sm:p-7">
        <div className="flex items-end gap-5 sm:gap-8">
          <p><span className="block text-sm">{t.levelLabel}</span><span className="block font-display text-7xl leading-[0.85] font-extrabold tabular-nums sm:text-8xl">{p.level}</span></p>
          <div className="min-w-0 flex-1">
            {p.needed ? (
              <>
                <p className="font-display text-xl leading-tight font-bold text-craie-jaune sm:text-2xl">{t.leftTo(toLevel, p.level + 1)}</p>
                <p className="mt-0.5">{t.about(answers)}</p>
              </>
            ) : <p className="font-display text-xl font-bold text-craie-jaune">{t.topLevel}</p>}
          </div>
        </div>
        {p.needed ? <Gauge value={p.into} max={p.needed} tone="craie" className="mt-4 h-4" /> : null}
        <dl className="mt-5 grid grid-cols-3 divide-x divide-craie-blanche/30 border-t border-craie-blanche/30 pt-4">
          {[[t.xpTotal, p.xpTotal], [t.week, p.weekXp], [t.starsLabel, p.stars]].map(([k, v], i) => (
            <div key={i} className={cn("flex flex-col-reverse justify-end", i ? "pl-3 sm:pl-5" : "pr-3")}>
              <dt className="text-sm leading-tight">{k}</dt>
              <dd className="font-display text-2xl leading-tight font-bold tabular-nums sm:text-3xl">{v!.toLocaleString(zone)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Ce qui vient ensuite */}
      {near.length ? (
        <section aria-labelledby="portee">
          <h2 id="portee" className="text-2xl font-bold">{t.near}</h2>
          <ul className="mt-2 divide-y divide-trait border-y border-trait">
            {near.map((n) => (
              <li key={n.key} className="flex items-center gap-3 py-3 sm:gap-4">
                {n.badge ? <BadgeIcon code={n.badge.code} iconKey={n.badge.iconKey} trophy={n.badge.isTrophy} earned={false} size={56} />
                  : <span aria-hidden className="grid size-14 shrink-0 place-items-center text-ndop-600"><Icon name="mission" size={34} /></span>}
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-bold">{n.title.replace(/^(Défi|Challenge)\s*:\s*/, "").replace(/^./, (c) => c.toUpperCase())}</p>
                  <p className="text-sm leading-snug text-encre-2">{t.leftCount(n.target - n.done)}{n.xp ? <> · <span className="font-bold text-laterite-600">+{n.xp} XP</span></> : <> · {t.unlocked(!!n.badge?.isTrophy).toLowerCase()}</>}</p>
                </div>
                <Link href={n.go === "play" ? "/eleve/jeux" : "/eleve#matieres"} className={buttonClass("contour", "sm", "shrink-0")} aria-label={`${n.go === "play" ? t.goPlay : n.go === "learn" ? t.goLearn : t.goDiagnostic} : ${n.title}`}>{n.go === "play" ? t.goPlay : t.goShort}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* La régularité */}
      <section aria-labelledby="semaine">
        <h2 id="semaine" className="text-2xl font-bold">{t.myWeek}</h2>
        <ol className="mt-3 grid max-w-md grid-cols-7">
          {p.week.map((d, i) => (
            <li key={d.day} aria-label={`${fmtDay.format(new Date(`${d.day}T12:00:00Z`))} : ${d.worked ? t.dayWorked : d.today ? t.dayToday : d.past ? t.dayMissed : ""}`}
              className={cn("-ml-px flex h-16 flex-col items-center justify-between border border-trait pt-1 pb-1.5 first:ml-0", d.today && "relative border-2 border-ndop-600")}>
              <span aria-hidden className={cn("text-sm font-bold", d.today ? "text-ndop-700" : "text-encre-3")}>{t.weekDays[i]}</span>
              {d.worked ? <span className="text-marge"><Icon name="juste" size={28} /></span> : <span aria-hidden className="mb-1.5 text-encre-3">{d.past ? "–" : ""}</span>}
            </li>
          ))}
        </ol>
        <p className="mt-2 font-bold">{t.streakNow(p.streak.current)} <span className="font-normal text-encre-2">{p.streak.activeToday ? t.streakToday(p.streak.longest) : t.streakKeep(p.streak.longest)}</span></p>
        {p.nextStreak ? <p className="text-encre-2">{t.nextStreak(p.nextStreak.days - p.streak.current, p.nextStreak.days, p.nextStreak.xp)}</p> : null}
      </section>

      {/* Le cahier de textes : ce qu'il y a à faire */}
      <section aria-labelledby="missions" className="grid gap-8 lg:grid-cols-2">
        <h2 id="missions" className="sr-only">{t.missions}</h2>
        {([[t.daily, "DAILY", t.dailyNote], [t.weekly, "WEEKLY", t.weeklyNote]] as const).map(([title, kind, note]) => {
          const list = p.missions.filter((m) => m.kind === kind);
          return (
            <div key={kind}>
              <h3 className="text-2xl font-bold">{title}</h3>
              <MissionList list={list} t={t} />
              <p className="mt-1.5 text-sm text-encre-3">{note}</p>
            </div>
          );
        })}
      </section>

      {/* La page des cachets */}
      <section aria-labelledby="cachets">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="cachets" className="flex-1 text-2xl font-bold">{t.stamps}</h2>
          <p className="font-bold tabular-nums">{won.length} / {p.badges.length}</p>
        </div>
        <p className="text-encre-2">{won.length ? t.stampsNote : t.stampsNone}</p>
        {won.length ? (
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 rounded-[var(--radius-card)] border border-trait px-2 py-6 sm:grid-cols-3 lg:grid-cols-5">
            {won.map((b) => (
              <li key={b.code} className="flex flex-col items-center text-center">
                <BadgeIcon code={b.code} iconKey={b.iconKey} trophy={b.isTrophy} earned size={112} date={fmtStamp.format(b.awardedAt!)} />
                <p className="mt-2 px-1.5 leading-tight font-bold">{b.name}</p>
                <p className="px-1.5 text-sm leading-snug text-encre-2">{b.description}<span className="sr-only"> {t.got(fmtDay.format(b.awardedAt!))}</span></p>
              </li>
            ))}
          </ul>
        ) : null}
        {left.length ? (
          <Fold className="mt-4" title={<h3>{t.stampsLeft}</h3>} aside={left.length} open={!won.length}>
            <ul className="divide-y divide-trait sm:grid sm:grid-cols-2 sm:gap-x-8">
              {left.map((b) => (
                <li key={b.code} className="flex items-center gap-3 py-3">
                  <BadgeIcon code={b.code} iconKey={b.iconKey} trophy={b.isTrophy} earned={false} size={60} />
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug font-bold">{b.name}</p>
                    <p className="text-sm leading-snug text-encre-2">{b.description}</p>
                    {b.progress ? <p className="mt-1 flex items-center gap-2 text-sm text-encre-2 tabular-nums"><Gauge value={b.progress.done} max={b.progress.target} className="max-w-32 flex-1" />{t.outOf(b.progress.done, b.progress.target)}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </Fold>
        ) : null}
      </section>

      {/* Pourquoi */}
      <section aria-labelledby="origine" className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 id="origine" className="text-2xl font-bold">{t.recent}</h2>
          {p.recent.length ? (
            <ul className="mt-2 divide-y divide-trait border-y border-trait">
              {p.recent.map((r, i) => (
                <li key={i} className="flex items-baseline gap-3 py-2">
                  <span className="min-w-0 flex-1">{t.reason[r.reason] ?? r.reason}</span>
                  <span className="text-sm text-encre-3">{fmt.format(r.at)}</span>
                  <span className="w-14 text-right font-display text-lg font-bold text-ndop-700 tabular-nums">+{r.amount}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-encre-2">{t.recentNone}</p>}
        </div>
        <div>
          <h2 className="text-2xl font-bold">{t.how}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-encre-2 marker:text-marge">
            {t.howList(p.rules.exercise, Math.round(p.rules.hintPenalty * 100), p.rules.softCap, p.rules.star).map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      </section>

      <section aria-labelledby="classements" className="border-t border-trait pt-6">
        <h2 id="classements" className="text-xl font-bold">{t.boards}</h2>
        <p className="mt-1 max-w-2xl text-encre-2">
          {p.leaderboardOptIn
            ? <>{t.boardsIn} <span className="font-bold text-encre">{p.pseudonym}</span>. {t.boardsInEnd}</>
            : <>{t.boardsOut} <span className="font-bold text-encre">{p.pseudonym}</span> {t.boardsOutEnd}</>}
        </p>
        <form action={leaderboardOptInAction} className="mt-3">
          <input type="hidden" name="optIn" value={p.leaderboardOptIn ? "0" : "1"} />
          <input type="hidden" name="back" value="/eleve/recompenses" />
          <button className={buttonClass("contour", "sm")}>{p.leaderboardOptIn ? t.optOut : t.optIn}</button>
        </form>
      </section>
    </div>
  );
}
