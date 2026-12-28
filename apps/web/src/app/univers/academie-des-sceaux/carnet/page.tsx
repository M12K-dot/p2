import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS } from "@p2/pedagogy/client";
import { Art, Eleve, Fleurs, Portail, relique, sceauSvg } from "@/components/univers/academie-des-sceaux/art";
import { getA } from "@/i18n/univers-academie-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const ICI = "/univers/academie-des-sceaux";
/** Le carnet de l'élève : rang, maîtrise, étoiles par mode et reliques apaisées. */
export default async function Carnet() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, a: t } = await getA();
  const h = await universeHub(s.user.id, "academie-des-sceaux", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const next = h.to ? t.ranks[h.rank + 1]! : null;
  return (
    <main className="mx-auto max-w-4xl px-4 pt-3 pb-16 sm:px-6">
      <Link href={ICI} className="galet creux petit">{t.name}</Link>
      <div className="mt-8 items-center gap-10 sm:flex">
        <span className="relative mx-auto block w-56 shrink-0 sm:mx-0"><Art svg={sceauSvg(h.rank % 5, true)} className="orbite" /><span className="absolute inset-[16%] block overflow-hidden rounded-full bg-[var(--sarcelle)] px-4 pt-3"><Eleve look={h.me.look} /></span></span>
        <div className="max-sm:mt-6"><h1 className="text-[clamp(2.2rem,8vw,3.6rem)]">{t.file.title}</h1><p className="mt-3 text-lg">{h.me.name}</p><p className="ample text-2xl text-[var(--citron)]">{t.ranks[h.rank]}</p><p className="doux mt-1">{t.file.points(h.points)}. {next && h.to ? `${t.file.next(h.to - h.points, next)}.` : t.file.top}</p></div>
      </div>
      <ol className="mt-9 grid gap-x-3 gap-y-3 sm:grid-cols-7" aria-label={t.file.title}>{FURTIF_RANKS.map((from, i) => { const to = FURTIF_RANKS[i + 1] ?? from, part = i < h.rank || h.points >= to ? 1 : i === h.rank && to > from ? (h.points - from) / (to - from) : i === h.rank ? 1 : 0; return <li key={from} className="max-sm:flex max-sm:items-center max-sm:gap-4"><span className="block h-2 overflow-hidden rounded-full bg-[rgb(143_192_178/0.22)] max-sm:w-24 max-sm:shrink-0"><span className="block h-full rounded-full bg-[var(--citron)]" style={{ width: `${part * 100}%` }} /></span><span className={i <= h.rank ? "text-sm sm:mt-2 sm:block" : "doux text-sm sm:mt-2 sm:block"}>{t.ranks[i]}</span></li>; })}</ol>
      <p className="doux mt-4 max-w-prose text-sm">{t.file.how}</p>
      <ul className="mt-9 grid gap-3 sm:grid-cols-2">
        {h.modes.map((m) => <li key={m.code}><Link href={`${ICI}/${m.code}`} className="portail !flex items-center gap-4 rounded-full bg-[rgb(23_80_78/0.4)] py-2 pr-6 pl-2 !text-left"><span className="block w-20 shrink-0"><Portail mode={m.code} stars={m.stars} /></span><span className="min-w-0"><span className="ample block text-lg">{m.name}</span><span className="doux block text-sm">{t.hub.played(m.played, m.won)}</span><Fleurs n={m.stars} label={t.file.stars(m.stars)} /></span></Link></li>)}
      </ul>
      <h2 className="mt-12 text-3xl">{t.file.items}</h2>
      {h.items.length ? <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-5">{h.items.map((i) => <li key={i} className="w-24 text-center text-sm leading-tight"><Art svg={relique(i)} className="mb-2" />{t.file.item[i] ?? t.loi.campagne.titresNoms[i.replace("barrieres-", "")]?.[0] ?? i}</li>)}</ul> : <p className="doux mt-2">{t.file.noItems}</p>}
    </main>
  );
}
