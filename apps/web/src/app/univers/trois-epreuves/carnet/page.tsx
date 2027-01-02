import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS } from "@p2/pedagogy/client";
import { Candidat, Lanternes, Sceau } from "@/components/univers/trois-epreuves/art";
import { getE } from "@/i18n/trois-epreuves-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const HOME = "/univers/trois-epreuves";
/** Le carnet de route : rang, mérite, lanternes par étape et sceaux des maîtres. */
export default async function Carnet() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getE();
  const h = await universeHub(s.user.id, "trois-epreuves", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const next = h.to ? t.ranks[h.rank + 1]! : null, tile = new Map(h.modes.map((m) => [m.code, m])), seals = h.modes.filter((m) => h.items.includes(m.code));
  return (
    <main className="mx-auto max-w-3xl px-5 pt-3 pb-14">
      <Link href={HOME} className="galet nuit petit">{t.name}</Link>
      <h1 className="mt-7 text-6xl sm:text-7xl">{t.file.title}</h1>
      <div className="rouleau mt-7 [--fond:#fffaf0]">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3"><Candidat look={h.me.look} pose="assis" className="w-36" /><div className="min-w-52 flex-1"><p className="text-lg font-bold">{h.me.name}</p><p className="pinceau text-5xl text-[#a93f14]">{t.ranks[h.rank]}</p><p className="mt-1 font-bold">{t.file.points(h.points)}</p></div></div>
        <ol className="mt-5 flex gap-1.5" aria-label={t.file.title}>{FURTIF_RANKS.map((from, i) => { const to = FURTIF_RANKS[i + 1] ?? from, part = i < h.rank ? 1 : i > h.rank ? 0 : to > from ? (h.points - from) / (to - from) : 1; return <li key={from} className="flex-1"><span className="block h-4 overflow-hidden rounded-full border-2 border-encre bg-white"><span className="block h-full bg-[var(--kaki)]" style={{ width: `${part * 100}%` }} /></span><span className={cn("mt-1 block text-[0.68rem] leading-tight font-bold", i === h.rank ? "" : "max-sm:sr-only")}>{t.ranks[i]}</span></li>; })}</ol>
        <p className="mt-3 font-bold">{next && h.to ? t.file.next(h.to - h.points, next) : t.file.top}</p><p className="mt-1 text-sm">{t.file.how}</p>
      </div>
      <h2 className="mt-10 text-4xl">{t.file.items}</h2>
      {seals.length ? <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-4">{seals.map((m, i) => <li key={m.code} className="w-24 text-center"><Sceau mode={m.code} className={cn("mx-auto w-20", ["-rotate-6", "rotate-3", "-rotate-2"][i % 3])} /><span className="mt-1 block text-sm leading-tight font-bold">{m.name}</span></li>)}</ul> : <p className="mt-2">{t.file.noItems}</p>}
      {t.acts.map((act) => <section key={act.t} className="mt-9"><h2 className="text-3xl">{act.t}</h2><ul className="mt-2 border-t-2 border-encre">{act.modes.flatMap((c) => tile.get(c) ?? []).map((m) => <li key={m.code} className="border-b-2 border-trait"><Link href={`${HOME}/${m.code}`} className="flex items-center gap-3 py-2.5 hover:bg-soleil-100"><span className="min-w-0 flex-1"><span className="pinceau block text-2xl">{m.name}</span><span className="text-sm">{t.hub.played(m.played, m.won)}</span></span><Lanternes n={m.stars} label={t.file.stars(m.stars)} size="w-7" /></Link></li>)}</ul></section>)}
    </main>
  );
}
