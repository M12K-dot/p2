import { fighterOf } from "@p2/pedagogy";
import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import Link from "next/link";
import { Alert } from "@/components/ui/card";
import { Icon } from "@/components/icons";
import { Board } from "@/components/figures/board";
import { figureOf } from "@/components/figures/figure-of";
import { Portrait } from "@/components/arena/portrait";
import { MissionList } from "@/components/game/mission-list";
import { Gauge } from "@/components/ui/gauge";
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
import { listSubject } from "@/lib/matieres-courtes";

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
  const level = rewards?.level ?? student.level;

  const stats = [["recompenses", `${d.level} ${level}`], ["serie", d.streakValue(rewards?.streak.current ?? 0)], ["etoile", t.games.stars(jeux.stars, jeux.maxStars)]] as const;

  return (
    <div className="space-y-10">
      <header>
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{d.hello(s.user.displayName)}</h1>
        <p className="mt-2 text-encre-2">{student.academicLevel?.name ?? d.noLevel}{student.track ? ` ${student.track.code}` : ""} · {d.pseudonym} <span className="font-bold">{fighterOf(student.fighterSeed, locale).name}</span>{student.leaderboardOptIn ? null : ` (${d.hidden})`}</p>
        <Link href="/eleve/recompenses" aria-label={`${t.studentNav.rewards} : ${stats.map(([, v]) => v).join(", ")}`} className="mt-3 grid max-w-xl grid-cols-3 divide-x divide-trait rounded-xl border border-trait hover:border-ndop-500">
          {[[String(level), d.level], [String(rewards?.streak.current ?? 0), d.daysInRow], [String(jeux.stars), t.rewards.starsLabel]].map(([v, k], i) => (
            <span key={i} className="flex min-w-0 items-center gap-2 px-2.5 py-2 sm:px-4">
              <span className={i === 1 ? "text-marge" : i === 2 ? "text-soleil-500" : "text-ndop-600"}><Icon name={stats[i]![0]} size={24} /></span>
              <span className="min-w-0"><span className="block font-display text-xl leading-none font-extrabold tabular-nums">{v}</span><span className="block text-xs leading-tight text-encre-2">{k}</span></span>
            </span>
          ))}
        </Link>
      </header>

      {jeux.total ? (
        <div className="grid items-start gap-10 lg:grid-cols-[1.4fr_1fr]">
          {step ? (
            <section aria-labelledby="maintenant" className="tableau rounded-[var(--radius-card)] p-4 sm:p-6">
              <div className="flex gap-4">
                <Board name={step.kind === "review" ? "cartes" : figureOf(step.game.boss ? "boss" : step.game.place, step.game.scene)} className="w-28 shrink-0 self-start rounded-lg border border-craie-blanche/40 sm:w-52" />
                <div className="min-w-0">
                  <p className="text-craie-jaune">{d.now[step.kind]}</p>
                  <h2 id="maintenant" className="text-xl leading-tight font-bold sm:text-3xl">{step.kind === "review" ? d.reviewTitle(step.due) : step.game.name}</h2>
                  <p className="mt-2 leading-snug max-sm:hidden">{step.kind === "review" ? d.reviewText : step.game.pitch}</p>
                </div>
              </div>
              <p className="mt-3 leading-snug sm:hidden">{step.kind === "review" ? d.reviewText : step.game.pitch}</p>
              {step.kind === "review" ? <Link href="/eleve/memo" className={buttonClass("soleil", "lg", "mt-4 max-sm:w-full")}>{d.reviewGo}</Link> : (
                <form action={startGameFormAction} className="mt-4">
                  <input type="hidden" name="code" value={step.game.code} /><input type="hidden" name="chapter" value={step.game.place} />
                  {step.kind === "resume" ? null : <input type="hidden" name="level" value={step.level} />}
                  <button className={buttonClass("soleil", "lg", "max-sm:w-full")}><Icon name="jouer" size={18} />{step.kind === "resume" ? t.games.resume : `${t.games.play}, ${t.games.level(step.level).toLowerCase()}`}</button>
                </form>
              )}
            </section>
          ) : null}
          <section aria-labelledby="missions">
            <h2 id="missions" className="text-2xl font-bold">{t.games.missions}</h2>
            <MissionList list={daily} t={t.rewards} />
            <Link href="/eleve/jeux" className={buttonClass("contour", "md", "mt-4 max-sm:w-full")}><Icon name="jeux" size={22} />{t.games.dashTitle} ({jeux.total})</Link>
          </section>
        </div>
      ) : null}

      {jeux.total ? (
        <Link href="/eleve/tournoi" className="tableau flex items-center gap-4 overflow-hidden rounded-[var(--radius-card)] pr-4 pl-3 hover:bg-tableau-2 sm:gap-6 sm:pl-6">
          <span className="block w-24 shrink-0 self-end pt-3 sm:w-32"><Portrait look={fighterOf(student.fighterSeed, locale).look} aura={2} /></span>
          <span className="min-w-0 flex-1 py-4"><span className="block font-display text-xl leading-tight font-extrabold sm:text-3xl">{t.tournoi.title}</span><span className="mt-1 block leading-snug">{t.tournoi.home.text}</span></span>
          <Icon name="fleche" size={24} className="shrink-0 text-craie-jaune" />
        </Link>
      ) : null}

      {student.consentStatus === "PENDING" && student._count.parentLinks === 0 ? (
        <Alert tone="attention" title={d.consentTitle}>{d.consentText}</Alert>
      ) : null}

      <section aria-labelledby="matieres">
        <h2 id="matieres" className="scroll-mt-20 text-2xl font-bold">{d.subjects}</h2>
        {subjects.length === 0 ? <p className="mt-2 text-encre-2">{d.empty}</p> : subjects.map((sub, i) => {
          const name = listSubject(sub, locale);
          const chapters = (
            <ul className="divide-y divide-trait md:grid md:grid-cols-2 md:gap-x-10">
              {sub.chapters.map((c) => (
                <li key={c.slug}>
                  <Link href={`/eleve/chapitre/${c.slug}`} className="group flex items-center gap-3.5 py-3">
                    <Board name={figureOf(c.slug)} className="w-24 shrink-0 rounded-md" />
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-bold group-hover:text-ndop-700 group-hover:underline">{c.title}</span>
                      <span className="mt-1.5 flex items-center gap-2 text-sm text-encre-2"><Gauge value={c.completed} max={c.lessons} tone="juste" className="w-20 shrink-0" />{d.lessonsDone(c.completed, c.lessons)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          );
          // plusieurs matières : une par volet, la première ouverte, pour ne pas passer de l'une à l'autre en faisant défiler
          return subjects.length > 1
            ? <Fold key={sub.code} className="mt-3" title={<h3>{name}</h3>} aside={sub.chapters.length} open={i === 0}>{chapters}</Fold>
            : <div key={sub.code} className="mt-2"><h3 className="text-lg font-bold">{name}</h3>{chapters}</div>;
        })}
      </section>

      {programmes.length ? (
        <section aria-labelledby="programme">
          <h2 id="programme" className="text-2xl font-bold">{d.programmes}</h2>
          <p className="text-encre-2">{d.programmesIntro}</p>
          <ul className="mt-2 divide-y divide-trait border-y border-trait">
            {programmes.map((p) => (
              <li key={p.code}>
                <Link href={`/eleve/programme/${p.code}`} className="group flex items-center gap-3 py-3">
                  <Icon name="histoire" size={26} className="shrink-0 text-ndop-600" />
                  <span className="min-w-0 flex-1"><span className="block leading-snug font-bold group-hover:underline">{locale === "en" ? p.nameEn ?? p.name : p.name}</span><span className="block text-sm text-encre-2">{d.programmeCount(p.chapters, p.items)}</span></span>
                  <Icon name="fleche" size={20} className="shrink-0 text-ndop-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <aside className="border-t border-trait pt-5">
        {access.premium ? <p className="font-bold text-kola-700">{d.accessFull(until.format(access.until), access.source)}</p> : (
          <>
            <p className="font-bold">{d.accessFree(access.remaining, access.limit, access.subscribed)}</p>
            <Gauge value={access.remaining} max={access.limit} className="mt-2 max-w-md" />
            <p className="mt-1.5 text-sm text-encre-2">{d.accessCount}{access.subscribed ? null : ` ${d.accessFreeHint}`}</p>
          </>
        )}
      </aside>
    </div>
  );
}
