import Link from "next/link";
import type { Messages } from "@/i18n/messages";
import type { MemoSkill } from "@/server/memo/service";
import { WAY_ICON } from "@/lib/memo-ways";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/card";
import { LessonLinks } from "@/components/memo/flash-deck";
import { MathText } from "@/components/learning/math-text";

/** Les techniques d'une compétence, et ses cartes à cacher avec la main. */
export function MemoTips({ tips }: { tips: MemoSkill["tips"] }) {
  return (
    <ul className="space-y-2.5">
      {tips.map((x) => (
        <li key={x.text} className="flex gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-soleil-300 text-encre"><Icon name={x.kind} size={20} /></span>
          <p className="min-w-0 leading-snug"><span className="block text-sm font-semibold text-soleil-700">{x.label}</span><MathText>{x.text}</MathText></p>
        </li>
      ))}
    </ul>
  );
}

export function MemoSkillCard({ skill, t, due }: { skill: Pick<MemoSkill, "id" | "name" | "tips" | "cards" | "lesson">; t: Messages["memo"]; due: boolean }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-[var(--radius-card)] border border-trait bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3"><h4 className="font-display text-lg leading-tight font-bold">{skill.name}</h4>{due ? <Badge tone="laterite">{t.dueBadge}</Badge> : null}</div>
      <MemoTips tips={skill.tips} />
      <details className="mt-auto border-t border-trait pt-2">
        <summary className="cursor-pointer py-1 font-semibold text-ndop-700">{t.seeCards(skill.cards.length)}</summary>
        <dl className="mt-2 divide-y divide-trait">
          {skill.cards.map((c) => <div key={c.id} className="grid grid-cols-2 gap-3 py-2 leading-snug"><dt className="min-w-0 break-words text-encre-2">{c.label ? <span className={`block text-xs font-semibold ${c.kind === "p" ? "text-laterite-700" : "text-soleil-700"}`}>{c.label}</span> : null}<MathText>{c.q}</MathText></dt><dd className="min-w-0 break-words font-semibold text-ndop-800"><MathText>{c.a}</MathText></dd>{c.why ? <dd className="col-span-2 text-sm text-encre-3"><MathText>{c.why}</MathText></dd> : null}</div>)}
        </dl>
      </details>
      {skill.lesson ? <LessonLinks lesson={skill.lesson} /> : null}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`${t.workOn} : ${skill.name}`}>
        {(["tester", "expliquer", "chemin"] as const).map((w) => (
          <Link key={w} href={`/eleve/memo/${w}?lecon=${skill.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-trait px-3 text-sm font-semibold hover:border-ndop-400"><span className="text-ndop-600"><Icon name={WAY_ICON[w]} size={18} /></span>{t.ways.short[w]}</Link>
        ))}
      </div>
    </article>
  );
}
