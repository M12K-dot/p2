import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as RANKS } from "@p2/pedagogy/client";
import { Art, Etoile, Pion, VIEW } from "@/components/univers/royaume-des-regles/art";
import { getR } from "@/i18n/royaume-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le coffre : le rang, les étoiles, et une pièce par jeu gagné. */
export default async function Coffre() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, r } = await getR(), f = r.file;
  const h = await universeHub(s.user.id, "royaume-des-regles", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const pieces = h.modes.filter((m) => h.items.includes(m.code));
  return (
    <main className="mx-auto max-w-4xl px-4 pb-14">
      <div className="pt-3"><Link href="/univers/royaume-des-regles" className="r-lien">{r.name}</Link></div>
      <h1 className="mt-3 text-5xl sm:text-7xl"><span className="r-enseigne">{f.title}</span></h1>
      <div className="r-bois mt-6 grid gap-x-8 px-5 pt-5 sm:grid-cols-[11rem_1fr] sm:px-8">
        <Pion look={h.me.look} className="w-32 self-end max-sm:order-last max-sm:mx-auto sm:w-full" />
        <div className="pb-6"><p className="text-xl font-bold">{h.me.name}</p><p className="r-titre text-4xl">{r.ranks[h.rank]}</p><p className="mt-1">{f.points(h.points)}. {h.to ? f.next(h.to - h.points, r.ranks[h.rank + 1]!) : f.top}</p>
          <ol className="mt-4 space-y-1">{RANKS.map((from, i) => { const to = RANKS[i + 1] ?? from, part = i < h.rank ? 1 : i > h.rank ? 0 : to > from ? (h.points - from) / (to - from) : 1; return <li key={from} className={cn("grid grid-cols-[9rem_1fr] items-center gap-3 text-sm", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-3" : "")}>{r.ranks[i]}<span className="block h-2.5 bg-[var(--sable)]"><span className="block h-full bg-[var(--cerise)]" style={{ width: `${part * 100}%` }} /></span></li>; })}</ol>
          <p className="mt-4 text-sm leading-snug">{f.how}</p></div>
      </div>
      <ul className="mt-9 grid gap-x-5 gap-y-4 sm:grid-cols-2">{h.modes.map((m) => <li key={m.code}><Link href={`/univers/royaume-des-regles/${m.code}`} className="r-bois r-case !flex-row items-center gap-3 !p-2 !pr-3"><Art svg={VIEW[m.code] ?? ""} className="r-vue w-20 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b className="block">{m.name}</b><span className="text-sm">{r.hub.played(m.played, m.won)}</span></span><span className="flex"><span className="sr-only">{f.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Etoile key={k} on={m.stars >= k} className="w-6" />)}</span></Link></li>)}</ul>
      <h2 className="mt-11 text-3xl">{f.items}</h2>
      {pieces.length ? <ul className="r-damier mt-4 grid grid-cols-3 gap-4 p-4 sm:grid-cols-5" style={{ "--a": "var(--violet)", "--b": "#5f2fae" } as React.CSSProperties}>{pieces.map((m) => <li key={m.code} className="r-bois p-2" style={{ "--face": "var(--citron)", "--cote": "var(--ambre)" } as React.CSSProperties}><Art svg={VIEW[m.code] ?? ""} className="r-vue" /><span className="mt-1.5 block text-sm leading-tight font-bold">{m.name}</span></li>)}</ul> : <p className="mt-2 max-w-prose">{f.noItems}</p>}
    </main>
  );
}
