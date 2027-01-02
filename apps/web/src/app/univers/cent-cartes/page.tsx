import Link from "next/link";
import { notFound } from "next/navigation";
import { affiche, tuile } from "@p2/game/src/cent-cartes/vignettes";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { Sons } from "@/components/univers/cent-cartes/ambiance";
import { Bande, Embleme, Etoiles, Perlage, Portrait } from "@/components/univers/cent-cartes/art";
import { GENS } from "@/components/univers/cent-cartes/gens";
import { Histoire } from "@/components/univers/cent-cartes/histoire";
import { SALLES } from "@/components/univers/cent-cartes/salles";
import { getC } from "@/i18n/cent-cartes-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const RETOUR = "/univers/cent-cartes";
/** Le hall : la façade de la Case, puis les quatre salles, et dans chacune ses modes posés comme des cartes. */
export default async function Hall({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getC(), t = g.hall, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "cent-cartes", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const par = new Map(h.modes.map((m) => [m.code, m])), plein = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="pb-16">
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4"><Link href="/univers" className="lien-p">{t.retour}</Link><span className="ml-auto"><Sons /></span></header>
      <Perlage svg={affiche(h.me.look, GENS, g.nom)} className="mx-auto max-w-5xl" />
      <div className="mx-auto max-w-6xl px-4">
        <h1 className="sr-only">{g.nom}</h1>
        <div className="grid gap-x-12 gap-y-5 pt-6 md:grid-cols-[1fr_auto] md:items-center">
          <p className="max-w-2xl text-2xl leading-snug font-bold sm:text-3xl">{g.devise}</p>
          <Link href="/univers/cent-cartes/parure" className="etoffe flex items-center gap-4 p-3 hover:bg-white"><Portrait look={h.me.look} moi className="w-16 shrink-0" /><span className="min-w-44 flex-1 leading-tight"><span className="block text-sm">{t.bonjour(h.me.name)}</span><span className="block text-xl font-bold">{g.rangs[h.rank]}</span><span className="mt-1.5 block h-3 overflow-hidden rounded-full bg-[var(--sable)]"><span className="block h-full rounded-full bg-[var(--cobalt)]" style={{ width: `${plein}%` }} /></span><span className="mt-1.5 block font-bold text-[var(--nuit)] underline decoration-dotted decoration-[3px] underline-offset-4">{t.parure}</span></span></Link>
        </div>
        {erreur ? <p role="alert" className="mt-5 max-w-xl rounded-md bg-[var(--brique)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}
        {h.live.length || h.waiting.length ? <section className="mt-7 grid gap-x-12 gap-y-6 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-2xl">{t.encours}</h2><ul className="mt-1.5 border-t-2 border-[var(--noir)]">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 border-b border-[var(--color-trait)] py-2"><Embleme mode={m.mode} className="w-12 shrink-0" /><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="perle corail petite">{t.reprendre}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-2xl">{t.attendent}</h2><ul className="mt-1.5 border-t-2 border-[var(--noir)]">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 border-b border-[var(--color-trait)] py-2"><Embleme mode={m.mode} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.classe(m.className ?? "") : t.niveau(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="retour" value={RETOUR} /><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="perle petite">{t.entrer}</button></form></li>)}</ul></div> : null}
        </section> : null}
        <h2 className="mt-10 text-3xl sm:text-4xl">{t.choisis}</h2>
        {SALLES.map(([cle, codes]) => { const modes = codes.flatMap((c) => par.get(c) ?? []), [nom, dit] = t.salles[cle]!; return modes.length ? (
          <section key={cle} className="mt-7" aria-label={nom}>
            <div className="flex flex-wrap items-baseline gap-x-4"><h3 className="text-2xl">{nom}</h3><p>{dit}</p></div><div aria-hidden className="rangee mt-1.5" />
            <ul className="poses mt-4">{modes.map((m) => <li key={m.code}><Link href={`/univers/cent-cartes/${m.code}`}>
              <Perlage svg={tuile(m.code)} plein />
              <span className="flex flex-col justify-center gap-1 px-3.5 py-2.5"><span className="text-[1.120rem] leading-tight font-bold">{m.name}</span><span className="text-[0.920rem] leading-snug">{g.modes[m.code]?.short}</span><Etoiles n={m.stars} texte={g.parure.etoiles(m.stars)} /></span>
            </Link></li>)}</ul>
          </section>) : null; })}
        <section className="mt-12 grid gap-x-12 gap-y-4 sm:grid-cols-[auto_1fr] sm:items-end">
          <form action={joinCodeAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value={RETOUR} /><label className="font-bold">{t.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeNom} className="compte mt-1 block h-12 w-44 rounded-md border-2 border-[var(--noir)] bg-white px-3 text-2xl uppercase" /></label><button className="perle">{t.entrer}</button></form>
          <div><Histoire premiere={h.points === 0 && !h.live.length} look={h.me.look} /></div>
        </section>
      </div>
      <Bande motif="chevron" envers className="mt-12" />
    </main>
  );
}
