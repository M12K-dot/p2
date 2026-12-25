import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Board } from "@/components/figures/board";
import { buttonClass } from "@/components/ui/button";
import { getSession, homeFor } from "@/server/auth/session";
import { classesWithGames } from "@/server/referentiel";

/** Un aperçu fidèle du site : la figure au tableau, la question, et chaque proposition expliquée. */
function Apercu() {
  const options = [
    ["A", "(x + 3)(x − 3)", "juste", "x² − 9 = x² − 3² : c'est a² − b² = (a + b)(a − b)."],
    ["B", "(x − 3)²", "faux", "Ce carré donne x² − 6x + 9."],
    ["C", "(x − 9)(x + 1)", "", "En développant : x² − 8x − 9."],
  ] as const;
  return (
    <div className="mx-auto w-full max-w-md rounded-[var(--radius-card)] bg-white p-4 text-encre sm:p-5" aria-hidden>
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-encre-2">Manche 4 sur 5</p>
          <p className="font-display text-2xl font-bold">Factorise x² − 9.</p>
        </div>
        <Board name="carres" className="w-28 shrink-0 rounded-md" />
      </div>
      <ul className="marge mt-4 border-y border-carreau">
        {options.map(([l, o, etat, why]) => (
          <li key={l} className="flex border-b border-carreau last:border-b-0">
            <span className={`flex w-14 shrink-0 items-center justify-center font-display text-lg font-bold ${etat === "juste" ? "text-kola-600" : etat === "faux" ? "text-piment-500" : "text-encre-3"}`}>{etat ? <Icon name={etat} size={26} /> : l}</span>
            <span className="min-w-0 py-2.5 pl-3"><span className={`block leading-tight font-bold ${etat === "juste" ? "text-kola-700" : ""}`}>{o}</span><span className="block text-sm leading-snug text-encre-2">{why}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-l-4 border-marge pl-3 leading-snug"><span className="font-bold text-laterite-600">À retenir : </span>une différence de deux carrés donne toujours deux facteurs, un avec + et un avec −.</p>
    </div>
  );
}

export default async function Accueil() {
  const [s, { classes, games }] = await Promise.all([getSession(), classesWithGames()]);
  const etapes = [
    ["parabole", "Révise la méthode", "Une fiche courte et un exemple résolu, étape par étape."],
    ["repere", "Joue", "Relie, trie, range, place un point ou calcule. Sans chrono : seule la justesse compte."],
    ["cartes", "Retiens", "Des cartes à retrouver de mémoire et une technique pour chaque compétence, au bon moment."],
    ["epreuve", "Bats le boss", "Il réunit tout le programme de ta classe dans un seul combat."],
  ] as const;
  return (
    <main>
      <section className="tableau">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-6">
          <header className="flex items-center justify-between">
            <Logo craie className="text-4xl" />
            {s ? (
              <Link href={homeFor(s.user.roles)} className={buttonClass("soleil", "sm")}>Mon espace</Link>
            ) : (
              <Link href="/connexion" className={buttonClass("contour-nuit", "sm")}>Se connecter</Link>
            )}
          </header>
          <div className="mt-10 grid sm:mt-14 items-center gap-10 md:grid-cols-[1.1fr_1fr]">
            <div>
              <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-6xl">
                Les maths de ta classe, <span className="text-craie-jaune">en jeux.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-craie-blanche/90">
                Des jeux, des corrections détaillées et des boss pour comprendre vraiment, pas seulement aller vite.
                Pensé pour les élèves du Cameroun, en français et en anglais, même avec une petite connexion.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/inscription?profil=eleve" className={buttonClass("soleil", "lg")}>Je suis élève</Link>
                <Link href="/inscription?profil=parent" className={buttonClass("contour-nuit", "lg")}>Je suis parent</Link>
                <Link href="/inscription?profil=enseignant" className={buttonClass("discret-nuit", "lg")}>Je suis enseignant</Link>
              </div>
            </div>
            <Apercu />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="souligne text-3xl font-bold">Comment ça marche</h2>
          <ol className="mt-7 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {etapes.map(([figure, titre, texte], i) => (
              <li key={titre} className="flex gap-4 lg:block">
                <Board name={figure} className="w-28 shrink-0 self-start rounded-md lg:w-full" />
                <div className="lg:mt-3"><p className="font-display text-xl font-bold"><span className="text-laterite-600">{i + 1}. </span>{titre}</p><p className="mt-1 leading-snug text-encre-2">{texte}</p></div>
              </li>
            ))}
          </ol>
          {classes.length ? (
            <>
              <h2 className="souligne mt-14 text-3xl font-bold">{games} jeux, {classes.length} classe{classes.length > 1 ? "s" : ""}</h2>
              <ul className="mt-5 flex flex-wrap gap-2">
                {classes.map((c) => <li key={c.name} lang={c.en ? "en" : "fr"} className={`rounded-xl border-2 px-3 py-1 font-semibold ${c.en ? "border-laterite-600 text-laterite-700" : "border-ndop-700 text-ndop-700"}`}>{c.name}</li>)}
              </ul>
            </>
          ) : <p className="mt-6 text-sm text-encre-3">Les jeux s'ouvrent classe par classe, après relecture.</p>}
        </div>
      </section>
    </main>
  );
}
