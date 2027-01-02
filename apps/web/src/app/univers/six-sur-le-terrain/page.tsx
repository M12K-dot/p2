import Link from "next/link";
import { notFound } from "next/navigation";
import { TEINTES, afficheSix, facade } from "@p2/game/src/six-sur-le-terrain/affiches";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { Sons } from "@/components/univers/six-sur-le-terrain/ambiance";
import { Ballons, Embleme, Image, Portrait } from "@/components/univers/six-sur-le-terrain/art";
import { Histoire } from "@/components/univers/six-sur-le-terrain/histoire";
import { MURS } from "@/components/univers/six-sur-le-terrain/murs";
import { getSix } from "@/i18n/six-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const RETOUR = "/univers/six-sur-le-terrain";
/** Le Hangar : la façade, la carte du joueur, puis les quatre murs et leurs affiches. */
export default async function HangarPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getSix(), t = g.hangar, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "six-sur-le-terrain", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const par = new Map(h.modes.map((m) => [m.code, m])), plein = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="pb-16">
      <header className="flex items-center gap-2 bg-[var(--encre)] px-4 text-white"><Link href="/univers" className="lien-h">{t.retour}</Link><span className="ml-auto"><Sons clair /></span></header>
      <Image svg={facade(h.me.look, g.nom)} plein className="h-[13.500rem] border-b-[3px] border-[var(--encre)] sm:h-[min(70dvh,36rem)]" />
      <div className="mx-auto max-w-7xl px-4">
        <h1 className="sr-only">{g.nom}</h1>
        <div className="grid gap-x-12 gap-y-5 pt-6 md:grid-cols-[1fr_auto] md:items-center">
          <div><p className="bois max-w-3xl text-[1.7rem] italic sm:text-4xl">{g.devise}</p><Histoire premiere={h.points === 0 && !h.live.length} look={h.me.look} /></div>
          <Link href={`${RETOUR}/carnet`} className="panneau flex items-center gap-4 p-4 [--ombre:#ffd400]"><Portrait look={h.me.look} moi className="w-16 shrink-0" /><span className="min-w-44 flex-1 leading-tight"><span className="block text-sm">{t.bonjour(h.me.name)}</span><span className="bois block text-2xl">{g.rangs[h.rank]}</span><span className="mt-1.5 block h-3 -skew-x-12 border-2 border-[var(--encre)] bg-white"><span className="block h-full bg-[var(--cyan)]" style={{ width: `${plein}%` }} /></span><span className="mt-2 block font-bold underline decoration-[var(--magenta)] decoration-[3px] underline-offset-4">{t.carnet}</span></span></Link>
        </div>
        {erreur ? <p role="alert" className="mt-5 max-w-xl bg-[var(--prune)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}
        {h.live.length || h.waiting.length ? <section className="mt-8 grid gap-x-12 gap-y-6 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-2xl">{t.encours}</h2><ul className="mt-2 space-y-2">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 border-l-[6px] border-[var(--cyan)] bg-white p-2"><Embleme mode={m.mode} className="w-12 shrink-0" /><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="coup fort petit">{t.reprendre}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-2xl">{t.attendent}</h2><ul className="mt-2 space-y-2">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 border-l-[6px] border-[var(--magenta)] bg-white p-2"><Embleme mode={m.mode} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.classe(m.className ?? "") : t.niveau(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="retour" value={RETOUR} /><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="coup petit">{t.entrer}</button></form></li>)}</ul></div> : null}
        </section> : null}
        <div className="mt-11 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div><h2 className="titre text-4xl sm:text-6xl">{t.choisis}</h2><p className="mt-3 text-lg">{t.choisisAide}</p></div>
          <form action={joinCodeAction} className="flex items-end gap-3"><input type="hidden" name="retour" value={RETOUR} /><label className="font-bold">{t.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeNom} className="score mt-1 block h-12 w-40 border-[3px] border-[var(--encre)] bg-white px-3 text-2xl uppercase" /></label><button className="coup">{t.entrer}</button></form>
        </div>
        {MURS.map(([cle, codes], n) => { const modes = codes.flatMap((c) => par.get(c) ?? []), [nom, dit] = t.murs[cle]!; return modes.length ? (
          <section key={cle} className="mt-10" aria-label={nom}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><h3 className="biais py-2 pr-9 pl-4 text-2xl text-white" style={{ background: ["var(--mer)", "var(--prune)", "var(--violet)", "var(--encre)"][n] }}>{nom}</h3><p>{dit}</p></div>
            <ul className="mur-h mt-6">{modes.map((m) => <li key={m.code}><Link href={`${RETOUR}/${m.code}`}>
              <span className="collee"><Image svg={afficheSix(m.code)} /><span className="nom-h" style={{ color: TEINTES[m.code as keyof typeof TEINTES]?.[1] }}>{m.name}</span></span>
              <span className="mt-4 block px-1 text-[0.95rem] leading-snug">{g.modes[m.code]?.short}</span><span className="mt-1.5 flex items-center gap-2 px-1"><Ballons n={m.stars} texte={g.carnet.ballons(m.stars)} className="w-4" />{m.played ? null : <span className="bg-[var(--jaune)] px-1.5 text-sm font-bold">{t.nouveau}</span>}</span>
            </Link></li>)}</ul>
          </section>) : null; })}
      </div>
    </main>
  );
}
