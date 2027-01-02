import "@/components/univers/furtif/furtif.css";
import "@/components/univers/selection/selection.css";
import "@/components/univers/age-de-l-etincelle/etincelle.css";
import "@/components/univers/academie-des-sceaux/academie.css";
import "@/components/univers/domaine/domaine.css";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { studentNav } from "@/components/student-nav";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { AfficheEtincelle } from "@/components/univers/age-de-l-etincelle/affiche";
import { AfficheEcole } from "@/components/univers/ecole-des-jeux/affiche";
import { Art, Lettres, introArt } from "@/components/univers/furtif/art";
import { AtelierPortail } from "@/components/univers/atelier-d-or/portail";
import { BureauPortail } from "@/components/univers/bureau-des-ombres/portail";
import { CitesPortail } from "@/components/univers/cites-libres/portail";
import { SelectionPortal } from "@/components/univers/selection/portal";
import { Affiche as AfficheAcademie } from "@/components/univers/academie-des-sceaux/affiche";
import { RoyaumePortail } from "@/components/univers/royaume-des-regles/portail";
import { PlateauPortail } from "@/components/univers/grand-plateau/portail";
import { AfficheDomaine } from "@/components/univers/domaine/affiche";
import { joinCodeAction } from "@/app/actions/univers";
import { PortailComptoir } from "@/components/univers/grand-comptoir/portail";
import { PortailCartes } from "@/components/univers/cent-cartes/portail";
import { PortailSix } from "@/components/univers/six-sur-le-terrain/portail";
import { Affiche as AfficheEpreuves } from "@/components/univers/trois-epreuves/affiche";
import { getT } from "@/i18n/server";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { portals } from "@/server/univers/catalog";

export async function generateMetadata() { const { u } = await getU(); return { title: u.portal.title }; }

/** Le seuil : une affiche par univers, chacune dans son propre style. */
export default async function Univers({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { t } = await getT(), { locale, u } = await getU(), { erreur } = await searchParams, list = await portals(s.user.id, locale);
  return (
    <AppShell tone="eleve" user={s.user} nav={studentNav(t, list.length > 0)}>
      <h1 className="souligne text-3xl font-extrabold">{u.portal.title}</h1>
      <p className="mt-3 max-w-prose text-encre-2">{u.portal.intro}</p>
      {erreur ? <div className="mt-4 max-w-xl"><Alert tone="erreur">{erreur.slice(0, 200)}</Alert></div> : null}
      {list.length ? null : <div className="mt-6 max-w-xl"><Alert tone="info">{u.portal.empty}</Alert></div>}
      <ul className="mt-6 space-y-6">
        {list.filter((w) => w.code === "classe-furtive").map((w) => (
          <li key={w.code}>
            <Link href="/univers/classe-furtive" className="furtif group relative grid !min-h-0 overflow-hidden sm:grid-cols-[1fr_1.1fr]">
              <span className="z-10 flex flex-col justify-end p-5 sm:p-8">
                <span className="text-[clamp(2.3rem,10vw,4.2rem)]"><Lettres>{w.name}</Lettres></span>
                <span className="mt-4 max-w-sm text-lg leading-snug font-bold">{u.f.tag}</span>
                <span className="mt-1 text-sm">{u.portal.modes(w.modes)}. {u.portal.rank}{u.f.colon}{u.f.ranks[w.rank]}.</span>
                <span className="ticket mt-5 self-start">{u.portal.enter}</span>
              </span>
              <Art svg={introArt(2, { hair: 0, hairColor: 0, skin: 0, eyes: 0, mark: 0, outfit: 0 }).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')} className="max-sm:order-first max-sm:max-h-60 max-sm:overflow-hidden [&>svg]:transition-transform [&>svg]:duration-500 group-hover:[&>svg]:scale-105 motion-reduce:[&>svg]:transform-none" />
            </Link>
          </li>
        ))}
        {list.filter((w) => w.code === "trois-epreuves").map((w) => <li key={w.code}><AfficheEpreuves w={w} /></li>)}
        {list.filter((w) => w.code === "bureau-des-ombres").map((w) => <li key={w.code}><BureauPortail w={w} modes={u.portal.modes(w.modes)} enter={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "selection").map((w) => <li key={w.code}><SelectionPortal modes={w.modes} rank={w.rank} /></li>)}
        {list.filter((w) => w.code === "cites-libres").map((w) => <li key={w.code}><CitesPortail w={w} modes={u.portal.modes(w.modes)} enter={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "age-de-l-etincelle").map((w) => <li key={w.code}><AfficheEtincelle w={w} /></li>)}
        {list.filter((w) => w.code === "academie-des-sceaux").map((w) => <li key={w.code}><AfficheAcademie w={w} /></li>)}
        {list.filter((w) => w.code === "royaume-des-regles").map((w) => <li key={w.code}><RoyaumePortail w={w} modes={u.portal.modes(w.modes)} enter={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "grand-comptoir").map((w) => <li key={w.code}><PortailComptoir w={w} modes={u.portal.modes(w.modes)} entrer={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "grand-plateau").map((w) => <li key={w.code}><PlateauPortail w={w} modes={u.portal.modes(w.modes)} enter={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "cent-cartes").map((w) => <li key={w.code}><PortailCartes w={w} modes={u.portal.modes(w.modes)} entrer={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "domaine").map((w) => <li key={w.code}><AfficheDomaine w={w} /></li>)}
        {list.filter((w) => w.code === "six-sur-le-terrain").map((w) => <li key={w.code}><PortailSix w={w} modes={u.portal.modes(w.modes)} entrer={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "atelier-d-or").map((w) => <li key={w.code}><AtelierPortail w={w} modes={u.portal.modes(w.modes)} enter={u.portal.enter} /></li>)}
        {list.filter((w) => w.code === "ecole-des-jeux").map((w) => <li key={w.code}><AfficheEcole w={w} /></li>)}
      </ul>
      <form action={joinCodeAction} className="mt-8 flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value="/univers" />
        <label className="font-semibold">{u.portal.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={u.portal.codeLabel} className="mt-1 block h-11 w-44 border-2 border-ndop-700 bg-white px-3 text-xl uppercase" /></label>
        <button className={buttonClass("primaire", "md")}>{u.portal.join}</button></form>
    </AppShell>
  );
}
