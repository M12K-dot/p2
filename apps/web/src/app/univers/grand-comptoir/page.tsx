import Link from "next/link";
import { notFound } from "next/navigation";
import { affiche, billetComptoir } from "@p2/game/src/grand-comptoir/vignettes";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { Sons } from "@/components/univers/grand-comptoir/ambiance";
import { Effigie, Embleme, Gravure, Jeton, Sceaux } from "@/components/univers/grand-comptoir/art";
import { GENS } from "@/components/univers/grand-comptoir/gens";
import { Histoire } from "@/components/univers/grand-comptoir/histoire";
import { SALLES } from "@/components/univers/grand-comptoir/salles";
import { getG } from "@/i18n/comptoir-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const RETOUR = "/univers/grand-comptoir";
/** Le hall : la façade, puis les quatre salles, et dans chacune ses affaires rangées comme des billets. */
export default async function Hall({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getG(), t = g.hall, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "grand-comptoir", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const par = new Map(h.modes.map((m) => [m.code, m])), plein = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="pb-16">
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4"><Link href="/univers" className="lien-c">{t.retour}</Link><span className="ml-auto"><Sons /></span></header>
      <div className="border-y-[5px] border-double border-[var(--encre)] bg-[var(--saumon)]"><Gravure svg={affiche(h.me.look, GENS, g.nom)} plein className="mx-auto h-[15rem] max-w-6xl sm:h-[30rem]" /></div>
      <div className="mx-auto max-w-6xl px-4">
        <h1 className="sr-only">{g.nom}</h1>
        <div className="grid gap-x-12 gap-y-5 pt-6 md:grid-cols-[1fr_auto] md:items-center">
          <p className="romain max-w-2xl text-2xl sm:text-3xl">{g.devise}</p>
          <Link href="/univers/grand-comptoir/registre" className="feuillet flex items-center gap-4 p-4 hover:bg-white"><Effigie look={h.me.look} moi className="w-16 shrink-0" /><span className="min-w-44 flex-1 leading-tight"><span className="block text-sm">{t.bonjour(h.me.name)}</span><span className="romain block text-xl">{g.rangs[h.rank]}</span><span className="mt-1.5 block h-2.5 border-[1.500px] border-[var(--encre)] bg-white"><span className="block h-full bg-[var(--encre)]" style={{ width: `${plein}%` }} /></span><span className="mt-1.5 block font-bold underline decoration-double underline-offset-4">{t.registre}</span></span></Link>
        </div>
        {erreur ? <p role="alert" className="mt-5 max-w-xl bg-[var(--vermillon)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}
        {h.live.length || h.waiting.length ? <section className="mt-7 grid gap-x-12 gap-y-6 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-2xl">{t.encours}</h2><ul className="filets mt-1.5">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 border-b border-[var(--color-trait)] py-2"><Embleme mode={m.mode} className="w-12 shrink-0" /><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="tampon rouge petit">{t.reprendre}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-2xl">{t.attendent}</h2><ul className="filets mt-1.5">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 border-b border-[var(--color-trait)] py-2"><Embleme mode={m.mode} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.classe(m.className ?? "") : t.niveau(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="retour" value={RETOUR} /><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="tampon petit">{t.entrer}</button></form></li>)}</ul></div> : null}
        </section> : null}
        <h2 className="mt-9 text-3xl sm:text-4xl">{t.choisis}</h2>
        {SALLES.map(([cle, codes]) => { const modes = codes.flatMap((c) => par.get(c) ?? []), [nom, dit] = t.salles[cle]!; return modes.length ? (
          <section key={cle} className="mt-7" aria-label={nom}>
            <div className="filets flex flex-wrap items-baseline gap-x-4 pt-2"><h3 className="text-2xl">{nom}</h3><p>{dit}</p></div>
            <ul className="billets mt-4">{modes.map((m) => <li key={m.code}><Link href={`/univers/grand-comptoir/${m.code}`}>
              <Gravure svg={billetComptoir(m.code)} className="relative" />
              <span className="absolute inset-y-[14.500%] right-[3%] left-[36%] flex flex-col justify-center gap-1 pl-2 text-[var(--encre)]"><span className="romain text-[1.16rem] leading-[1.06]">{m.name}</span><span className="text-[0.84rem] leading-tight">{g.modes[m.code]?.short}</span><Sceaux n={m.stars} texte={g.registre.sceaux(m.stars)} className="w-4" /></span>
            </Link></li>)}</ul>
          </section>) : null; })}
        <section className="filets mt-12 grid gap-x-12 gap-y-6 pt-5 sm:grid-cols-[auto_1fr] sm:items-start">
          <form action={joinCodeAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value={RETOUR} /><label className="font-bold">{t.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeNom} className="chiffre mt-1 block h-12 w-44 border-[1.500px] border-[var(--encre)] bg-white px-3 text-2xl uppercase" /></label><button className="tampon">{t.entrer}</button></form>
          <div className="flex items-start gap-3"><Jeton className="w-11 shrink-0" /><div><p className="max-w-prose leading-snug">{g.jetons}</p><Histoire premiere={h.points === 0 && !h.live.length} look={h.me.look} /></div></div>
        </section>
      </div>
    </main>
  );
}
