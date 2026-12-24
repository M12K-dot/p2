import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import Link from "next/link";
import { Alert, Badge, Card, Stat } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { arena } from "@/server/games/catalog";
import { rewardsProfile } from "@/server/gamification/service";
import { studentChapters } from "@/server/learning/service";
import { studentSyllabi } from "@/server/content/programmes";
import { getT } from "@/i18n/server";
import { system } from "@/server/db";
import { accessFor } from "@/server/billing/entitlements";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.dashboard.title };
}

export default async function EleveAccueil() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { locale, t } = await getT();
  const d = t.dashboard;
  const student = await asUser(s.user.id, (tx) =>
    tx.student.findUnique({
      where: { userId: s.user.id },
      include: {
        academicLevel: { select: { name: true } }, track: { select: { code: true } },
        _count: { select: { classes: { where: { status: "ACTIVE" } }, parentLinks: { where: { status: "ACTIVE" } } } },
      },
    }),
  );
  if (!student) return <Alert tone="erreur">{d.profileMissing}</Alert>;
  const [subjects, programmes, access, jeux, rewards] = await Promise.all([
    studentChapters(s.user.id), studentSyllabi(s.user.id), accessFor(system("droits d'accès de l'élève connecté"), s.user.id),
    arena(s.user.id), rewardsProfile(s.user.id, new Date(), locale),
  ]);
  const daily = rewards?.missions.filter((m) => m.kind === "DAILY") ?? [];
  const until = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-encre-3">{student.academicLevel?.name ?? d.noLevel}{student.track ? ` · ${student.track.code}` : ""}</p>
          <h1 className="text-4xl font-extrabold">{d.hello(s.user.displayName)}</h1>
          <p className="mt-1 text-encre-2">{d.pseudonym} <span className="font-mono font-semibold">{student.pseudonym}</span></p>
        </div>
        <Badge tone={student.leaderboardOptIn ? "kola" : "gris"}>{student.leaderboardOptIn ? d.visible : d.hidden}</Badge>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={d.progress}>
        <Stat label={d.level} value={student.level} tone="ndop" />
        <Stat label={d.xp} value={student.xpTotal} tone="soleil" />
        <Stat label={d.streak} value={d.streakValue(rewards?.streak.current ?? 0)} hint={d.record(student.longestStreak)} tone="laterite" />
        <Stat label={d.classes} value={student._count.classes} tone="kola" />
      </section>

      {jeux.total ? (
        <section aria-labelledby="arene" className="motif-ndop grid gap-6 rounded-[var(--radius-card)] p-6 text-white lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 id="arene" className="text-2xl font-bold">{t.games.dashTitle}</h2>
            <p className="mt-1 text-white/85">{t.games.dashText(jeux.total)}</p>
            <p className="mt-3 font-semibold text-soleil-300 tabular-nums">{t.games.stars(jeux.stars, jeux.maxStars)}</p>
            <Link href="/eleve/jeux" className={buttonClass("soleil", "lg", "mt-4")}>{t.games.dashGo}</Link>
          </div>
          {daily.length ? (
            <div className="rounded-2xl bg-ndop-950/45 p-4">
              <h3 className="font-bold">{t.games.missions}</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {daily.map((m) => (
                  <li key={m.code} className="flex items-center justify-between gap-3">
                    <span className={m.done ? "text-white/60 line-through" : ""}>{m.title}</span>
                    <span className="shrink-0 font-semibold text-soleil-300 tabular-nums">{Math.min(m.progress, m.target)} / {m.target}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {access.premium ? (
        <p className="rounded-2xl border border-kola-500 bg-kola-50 px-4 py-3 text-sm font-semibold text-kola-700">{d.accessFull(until.format(access.until), access.source === "school")}</p>
      ) : (
        <div className="rounded-2xl border border-trait bg-white px-4 py-3">
          <p className="font-semibold">{d.accessFree(access.remaining, access.limit)}</p>
          <div className="mt-2 h-2 max-w-md rounded-full bg-craie-2" aria-hidden>
            <div className="h-full rounded-full bg-soleil-400" style={{ width: `${access.limit ? Math.round((access.remaining / access.limit) * 100) : 0}%` }} />
          </div>
          <p className="mt-2 text-sm text-encre-3">{d.accessFreeHint}</p>
        </div>
      )}

      {student.consentStatus === "PENDING" && student._count.parentLinks === 0 ? (
        <Alert tone="attention" title={d.consentTitle}>{d.consentText}</Alert>
      ) : null}

      <section aria-labelledby="matieres" className="space-y-4">
        <h2 id="matieres" className="text-2xl font-bold">{d.subjects}</h2>
        {subjects.length === 0 ? <Card><p className="text-encre-2">{d.empty}</p></Card> : subjects.map((sub) => (
          <Card key={sub.code}>
            <h3 className="text-lg font-bold">{locale === "en" ? sub.nameEn ?? sub.name : sub.name}</h3>
            <ul className="mt-3 divide-y divide-trait">
              {sub.chapters.map((c) => (
                <li key={c.slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{c.title}</p>
                    <p className="text-sm text-encre-3">{d.lessonsDone(c.completed, c.lessons)}</p>
                    <div className="mt-1.5 h-2 w-48 max-w-full rounded-full bg-craie-2" aria-hidden>
                      <div className="h-full rounded-full bg-kola-500" style={{ width: `${c.lessons ? Math.round((c.completed / c.lessons) * 100) : 0}%` }} />
                    </div>
                  </div>
                  <Link href={`/eleve/chapitre/${c.slug}`} className={buttonClass("primaire", "sm")}>{d.open}</Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>
      {programmes.length ? (
        <section aria-labelledby="programme" className="space-y-3">
          <div>
            <h2 id="programme" className="text-2xl font-bold">{d.programmes}</h2>
            <p className="text-encre-2">{d.programmesIntro}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {programmes.map((p) => (
              <li key={p.code}>
                <Card className="flex h-full flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{locale === "en" ? p.nameEn ?? p.name : p.name}</h3>
                    <p className="text-sm text-encre-3">{d.programmeCount(p.chapters, p.items)}</p>
                  </div>
                  <Link href={`/eleve/programme/${p.code}`} className={buttonClass("contour", "sm", "self-start")}>{d.programmeLink}</Link>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
