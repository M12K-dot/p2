import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import Link from "next/link";
import { Alert, Card } from "@/components/ui/card";
import { Icon } from "@/components/icons";
import { SceneArt } from "@/components/game/scene-art";
import { startGameFormAction } from "@/app/actions/games";
import { buttonClass } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { nextStep } from "@/server/learning/next-step";
import { arena } from "@/server/games/catalog";
import { dueCount } from "@/server/memo/service";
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
  const [subjects, programmes, access, jeux, rewards, due] = await Promise.all([
    studentChapters(s.user.id), studentSyllabi(s.user.id), accessFor(system("droits d'accès de l'élève connecté"), s.user.id),
    arena(s.user.id), rewardsProfile(s.user.id, new Date(), locale), dueCount(s.user.id),
  ]);
  // même ordre de matières que dans l'arène : celle du programme de la classe d'abord
  const rank = new Map([...jeux.chapters].reverse().map((c, i) => [c.subject.code, i]));
  subjects.sort((x, y) => (rank.get(y.code) ?? -1) - (rank.get(x.code) ?? -1));
  const daily = rewards?.missions.filter((m) => m.kind === "DAILY") ?? [];
  const until = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });
  const step = nextStep(jeux, due);
  const sceneOf = new Map(jeux.chapters.map((c) => [c.slug, c.games[0]?.scene ?? "portes"]));
  const level = rewards?.level ?? student.level, into = rewards?.into ?? 0, needed = rewards?.needed ?? 1;

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{d.hello(s.user.displayName)}</h1>
          <p className="mt-0.5 text-encre-2">{student.academicLevel?.name ?? d.noLevel}{student.track ? ` ${student.track.code}` : ""} · {d.pseudonym} <span className="font-semibold">{student.pseudonym}</span>{student.leaderboardOptIn ? null : ` (${d.hidden})`}</p>
        </div>
        <dl className="flex w-full items-stretch gap-2 sm:w-auto" aria-label={d.progress}>
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-trait bg-white px-3 py-2 sm:min-w-56">
            <span aria-hidden className="grid size-11 shrink-0 rotate-45 place-items-center rounded-xl bg-ndop-700 font-display text-lg font-extrabold text-white"><span className="-rotate-45">{level}</span></span>
            <div className="min-w-0 flex-1 pl-1">
              <dt className="text-sm font-semibold">{d.level} {level}</dt>
              <dd><span className="block h-2 overflow-hidden rounded-full bg-craie-2"><span className="block h-full rounded-full bg-soleil-400" style={{ width: `${Math.min(100, (into / Math.max(1, needed)) * 100)}%` }} /></span><span className="text-xs text-encre-3 tabular-nums">{into} / {needed} XP</span></dd>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-2xl border border-trait bg-white px-3 py-2 text-laterite-600"><Icon name="flamme" /><div><dt className="sr-only">{d.streak}</dt><dd className="font-display text-lg leading-none font-bold tabular-nums">{d.streakValue(rewards?.streak.current ?? 0)}</dd></div></div>
          <div className="flex items-center gap-1.5 rounded-2xl border border-trait bg-white px-3 py-2 text-soleil-700"><Icon name="etoile" /><div><dt className="sr-only">{t.rewards.starsLabel}</dt><dd className="font-display text-lg leading-none font-bold tabular-nums">{jeux.stars}</dd></div></div>
        </dl>
      </section>

      {jeux.total ? (
        <div className="grid gap-4 lg:grid-cols-[1.700fr_1fr]">
          {step ? (
            <section aria-labelledby="maintenant" className="flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-ndop-800 text-white sm:flex-row">
              <SceneArt scene={step.kind === "review" ? "cartes" : step.game.boss ? "boss" : step.game.scene} className="h-36 w-full shrink-0 sm:h-auto sm:w-64" />
              <div className="flex flex-1 flex-col items-start gap-2 p-5 sm:p-6">
                <p className="text-sm font-semibold text-soleil-300">{d.now[step.kind]}</p>
                <h2 id="maintenant" className="text-2xl leading-tight font-bold sm:text-3xl">{step.kind === "review" ? d.reviewTitle(step.due) : step.game.name}</h2>
                <p className="leading-snug text-white/85">{step.kind === "review" ? d.reviewText : step.game.pitch}</p>
                {step.kind === "review" ? <Link href="/eleve/memo" className={buttonClass("soleil", "lg", "mt-auto")}>{d.reviewGo}</Link> : (
                  <form action={startGameFormAction} className="mt-auto pt-2">
                    <input type="hidden" name="code" value={step.game.code} /><input type="hidden" name="chapter" value={step.game.place} />
                    {step.kind === "resume" ? null : <input type="hidden" name="level" value={step.level} />}
                    <button className={buttonClass("soleil", "lg")}>{step.kind === "resume" ? t.games.resume : `${t.games.play}, ${t.games.level(step.level).toLowerCase()}`}</button>
                  </form>
                )}
              </div>
            </section>
          ) : null}
          <Card className="flex flex-col gap-4">
            <h2 className="text-lg font-bold">{t.games.missions}</h2>
            {daily.length ? (
              <ul className="space-y-3">
                {daily.map((m) => (
                  <li key={m.code} className="flex items-start gap-3">
                    <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 ${m.done ? "border-kola-500 bg-kola-500 text-white" : "border-trait bg-craie"}`}>{m.done ? <Icon name="juste" size={13} /> : null}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block leading-snug font-semibold ${m.done ? "text-kola-700" : ""}`}>{m.title}</span>
                      <span className="mt-1 flex items-center gap-2 text-xs text-encre-3 tabular-nums"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-craie-2"><span className="block h-full rounded-full bg-kola-500" style={{ width: `${Math.min(100, (m.progress / Math.max(1, m.target)) * 100)}%` }} /></span>{Math.min(m.progress, m.target)} / {m.target} · +{m.rewardXp} XP</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-encre-2">{t.rewards.noMission}</p>}
            <Link href="/eleve/jeux" className={buttonClass("contour", "md", "mt-auto")}><Icon name="jeux" size={20} />{t.games.dashTitle} ({jeux.total})</Link>
          </Card>
        </div>
      ) : null}

      {access.premium ? (
        <p className="rounded-2xl border border-kola-500 bg-kola-50 px-4 py-3 text-sm font-semibold text-kola-700">{d.accessFull(until.format(access.until), access.source)}</p>
      ) : (
        <div className="rounded-2xl border border-trait bg-white px-4 py-3">
          <p className="font-semibold">{d.accessFree(access.remaining, access.limit, access.subscribed)}</p>
          <div className="mt-2 h-2 max-w-md rounded-full bg-craie-2" aria-hidden>
            <div className="h-full rounded-full bg-soleil-400" style={{ width: `${access.limit ? Math.round((access.remaining / access.limit) * 100) : 0}%` }} />
          </div>
          <p className="mt-2 text-sm text-encre-3">{d.accessCount}{access.subscribed ? null : ` ${d.accessFreeHint}`}</p>
        </div>
      )}

      {student.consentStatus === "PENDING" && student._count.parentLinks === 0 ? (
        <Alert tone="attention" title={d.consentTitle}>{d.consentText}</Alert>
      ) : null}

      <section aria-labelledby="matieres" className="space-y-5">
        <h2 id="matieres" className="text-2xl font-bold">{d.subjects}</h2>
        {subjects.length === 0 ? <Card><p className="text-encre-2">{d.empty}</p></Card> : subjects.map((sub, i) => {
          const name = locale === "en" ? sub.nameEn ?? sub.name : sub.name;
          const chapters = (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sub.chapters.map((c) => {
                const pct = c.lessons ? Math.round((c.completed / c.lessons) * 100) : 0;
                return (
                  <li key={c.slug}>
                    <Link href={`/eleve/chapitre/${c.slug}`} className="group flex h-full overflow-hidden rounded-[var(--radius-card)] border border-trait bg-white shadow-[var(--shadow-relief)] transition-colors hover:border-ndop-400">
                      <SceneArt scene={sceneOf.get(c.slug) ?? "portes"} className="w-20 shrink-0" />
                      <span className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5">
                        <span className="leading-tight font-semibold group-hover:text-ndop-700">{c.title}</span>
                        <span>
                          <span className="block h-2 overflow-hidden rounded-full bg-craie-2" aria-hidden><span className="block h-full rounded-full bg-kola-500" style={{ width: `${pct}%` }} /></span>
                          <span className="mt-1 block text-xs text-encre-3">{d.lessonsDone(c.completed, c.lessons)}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          );
          // plusieurs matières : une par volet, la première ouverte, pour ne pas passer de l'une à l'autre en faisant défiler
          return subjects.length > 1
            ? <Fold key={sub.code} title={<h3>{name}</h3>} aside={sub.chapters.length} open={i === 0}>{chapters}</Fold>
            : <div key={sub.code}><h3 className="mb-3 text-lg font-bold text-encre-2">{name}</h3>{chapters}</div>;
        })}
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
