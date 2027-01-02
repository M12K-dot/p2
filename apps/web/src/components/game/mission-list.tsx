import { Icon } from "@/components/icons";
import { Gauge } from "@/components/ui/gauge";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/cn";

type Mission = { code: string; title: string; kind: "DAILY" | "WEEKLY"; rewardXp: number; progress: number; target: number; done: boolean };

/** Les missions comme dans un cahier de textes : les points dans la marge, ce qu'il y a à faire sur la ligne. */
export function MissionList({ list, t }: { list: readonly Mission[]; t: Messages["rewards"] }) {
  if (!list.length) return <p className="mt-2 text-encre-2">{t.noMission}</p>;
  return (
    <ul className="marge mt-2 border-y border-carreau">
      {list.map((m) => (
        <li key={m.code} className="flex min-h-16 border-b border-carreau last:border-b-0">
          <span className={cn("flex w-14 shrink-0 items-center justify-center font-display text-lg font-bold tabular-nums", m.done ? "text-kola-600" : "text-laterite-600")}>
            {m.done ? <Icon name="juste" size={26} /> : <><span aria-hidden>+{m.rewardXp}</span><span className="sr-only">+{m.rewardXp} XP</span></>}
          </span>
          <div className="min-w-0 flex-1 self-center py-2.5 pl-3">
            {/* le titre de la rubrique dit déjà que ce sont des défis */}
            <p className={cn("leading-snug font-bold first-letter:uppercase", m.done && "text-kola-700")}>{m.title.replace(/^(Défi|Challenge)\s*:\s*/, "")}</p>
            {m.done
              ? <p className="text-sm text-encre-2">{t.done}, +{m.rewardXp} XP</p>
              : <p className="mt-1 flex items-center gap-2 text-sm text-encre-2 tabular-nums"><Gauge value={m.progress} max={m.target} className="max-w-40 flex-1" />{t.outOf(Math.min(m.progress, m.target), m.target)}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
