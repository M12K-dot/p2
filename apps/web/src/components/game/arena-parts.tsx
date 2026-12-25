import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/card";
import type { Messages } from "@/i18n/messages";
import type { LessonGames, SubjectGames } from "@/lib/arena-view";
import { cn } from "@/lib/cn";
import { lessonsPath } from "@/lib/game-places";
import { SubjectMark } from "./subject-mark";

type T = Messages["games"];
export const subjectName = (s: { name: string; nameEn: string | null }, locale: string) => (locale === "en" ? s.nameEn ?? s.name : s.name);

/** Étoiles gagnées, en barre et en chiffres. */
export function StarBar({ stars, max, t, className }: { stars: number; max: number; t: T; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 text-sm font-semibold tabular-nums", className)}>
      <span className="h-2 min-w-12 flex-1 overflow-hidden rounded-full bg-craie-2" aria-hidden><span className="block h-full rounded-full bg-soleil-400" style={{ width: `${max ? Math.max(stars ? 4 : 0, (stars / max) * 100) : 0}%` }} /></span>
      <span className="flex shrink-0 items-center gap-1 text-soleil-700"><Icon name="etoile" size={15} /><span aria-hidden>{stars}/{max}</span><span className="sr-only">{t.stars(stars, max)}</span></span>
    </span>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 font-semibold text-ndop-600 hover:underline"><Icon name="fleche" size={18} className="rotate-180" />{children}</Link>;
}

const row = "group flex items-center gap-3.5 rounded-[var(--radius-card)] border border-trait bg-white p-3.5 shadow-[var(--shadow-relief)] transition-colors hover:border-ndop-400 sm:p-4";

/** Une matière à choisir. */
export function SubjectRow({ s, t, locale }: { s: SubjectGames; t: T; locale: string }) {
  return (
    <Link href={lessonsPath(s.code)} className={cn(row, "h-full")}>
      <SubjectMark code={s.code} className="size-16" />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl leading-tight font-bold group-hover:text-ndop-700">{subjectName(s, locale)}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-encre-3">{t.lessonCount(s.lessons.length)} · {t.exercises(s.total)}{s.inProgress ? <Badge tone="kola">{t.inProgress}</Badge> : null}</span>
        <StarBar stars={s.stars} max={s.maxStars} t={t} className="mt-1.5" />
      </span>
    </Link>
  );
}

/** Une leçon à choisir : son titre et son avancement, jamais ses exercices. */
export function LessonRow({ l, index, t }: { l: LessonGames; index: number; t: T }) {
  return (
    <li id={`lecon-${l.slug}`} className="scroll-mt-20 md:scroll-mt-24">
      <Link href={`/eleve/chapitre/${l.slug}/jeux`} className={cn(row, "h-full")}>
        <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold", l.maxStars && l.stars === l.maxStars ? "bg-soleil-400 text-encre" : l.stars > 0 ? "bg-laterite-500 text-white" : "bg-ndop-700 text-white")}>{index + 1}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight font-bold group-hover:text-ndop-700" lang={l.games[0]?.lang}>{l.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-encre-3">{t.exercises(l.games.length)}{l.inProgress ? <Badge tone="kola">{t.inProgress}</Badge> : null}</span>
          <StarBar stars={l.stars} max={l.maxStars} t={t} className="mt-1" />
        </span>
        <Icon name="fleche" size={20} className="shrink-0 text-ndop-500" />
      </Link>
    </li>
  );
}
