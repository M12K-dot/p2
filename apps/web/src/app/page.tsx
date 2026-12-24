import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { SceneArt } from "@/components/game/scene-art";
import { buttonClass } from "@/components/ui/button";
import { getSession, homeFor } from "@/server/auth/session";
import { classesWithGames } from "@/server/referentiel";

/** Un aperçu fidèle du site : un jeu, une question expliquée, une carte mémo. */
function Apercu() {
  const options = [
    ["A", "(x + 3)(x − 3)", "juste", "x² − 9 = x² − 3² : c'est a² − b² = (a + b)(a − b)."],
    ["B", "(x − 3)²", "faux", "Ce carré donne x² − 6x + 9."],
    ["C", "(x − 9)(x + 1)", "", "En développant : x² − 8x − 9."],
  ] as const;
  return (
    <div className="relative mx-auto w-full max-w-md pb-16 text-encre" aria-hidden>
      <div className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-flottant)]">
        <SceneArt scene="forge" className="h-32 w-full" />
        <div className="p-4">
          <div className="mb-3 flex gap-1">{["bg-kola-500", "bg-kola-500", "bg-laterite-500", "bg-craie-2", "bg-craie-2"].map((c, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${c}`} />)}</div>
          <p className="text-lg font-semibold">Factorise x² − 9.</p>
          <div className="mt-3 space-y-2">
            {options.map(([l, o, etat, why]) => (
              <div key={l} className={`flex items-start gap-2.5 rounded-2xl border-2 p-2.5 ${etat === "juste" ? "border-kola-500 bg-kola-50" : etat === "faux" ? "border-laterite-500 bg-laterite-50" : "border-trait"}`}>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg font-display font-extrabold ${etat === "juste" ? "bg-kola-500 text-white" : etat === "faux" ? "bg-laterite-500 text-white" : "bg-ndop-50 text-ndop-700"}`}>{etat ? <Icon name={etat} size={16} /> : l}</span>
                <span className="min-w-0"><span className="block leading-tight font-semibold">{o}</span><span className="block text-sm leading-snug text-encre-2">{why}</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute -right-2 bottom-0 flex max-w-64 rotate-2 gap-2.5 rounded-2xl border-2 border-soleil-500 bg-soleil-100 p-3 shadow-[var(--shadow-flottant)] sm:-right-6">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-soleil-400"><Icon name="image" size={20} /></span>
        <p className="text-sm leading-snug font-semibold"><span className="block text-soleil-700">Pour retenir</span>Une différence de deux carrés s'ouvre toujours en deux portes : + et −.</p>
      </div>
    </div>
  );
}

export default async function Accueil() {
  const [s, { classes, games }] = await Promise.all([getSession(), classesWithGames()]);
  const etapes = [
    ["pirogue", "Révise la méthode", "Une fiche courte et un exemple résolu, étape par étape."],
    ["portes", "Joue", "Relie, trie, range, place un point ou calcule. Sans chrono : seule la justesse compte."],
    ["cartes", "Retiens", "Des cartes à retrouver de mémoire et une technique pour chaque compétence, au bon moment."],
    ["boss", "Bats le boss", "Il réunit tout le programme de ta classe dans un seul combat."],
  ] as const;
  return (
    <main>
      <section className="bg-ndop-800 text-white">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-6">
          <header className="flex items-center justify-between">
            <span className="rounded-2xl bg-white px-3 py-1.5 text-encre"><Logo /></span>
            {s ? (
              <Link href={homeFor(s.user.roles)} className={buttonClass("soleil", "sm")}>Mon espace</Link>
            ) : (
              <Link href="/connexion" className={buttonClass("contour-nuit", "sm")}>Se connecter</Link>
            )}
          </header>
          <div className="mt-10 grid sm:mt-14 items-center gap-10 md:grid-cols-[1.1fr_1fr]">
            <div>
              <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-6xl">
                Les maths de ta classe, <span className="text-soleil-400">en jeux.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-ndop-100">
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
        <div aria-hidden className="lisiere h-2" />
      </section>

      <section className="texture-craie">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-bold">Comment ça marche</h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {etapes.map(([decor, titre, texte]) => (
              <li key={titre} className="overflow-hidden rounded-[var(--radius-card)] border border-trait bg-white shadow-[var(--shadow-relief)]">
                <SceneArt scene={decor} className="h-32 w-full" />
                <div className="p-4"><p className="text-lg font-bold">{titre}</p><p className="mt-1 leading-snug text-encre-2">{texte}</p></div>
              </li>
            ))}
          </ol>
          {classes.length ? (
            <>
              <h2 className="mt-12 text-3xl font-bold">{games} jeux, {classes.length} classe{classes.length > 1 ? "s" : ""}</h2>
              <ul className="mt-5 flex flex-wrap gap-2">
                {classes.map((c) => <li key={c.name} lang={c.en ? "en" : "fr"} className={`rounded-full px-4 py-1.5 font-semibold ${c.en ? "bg-laterite-100 text-laterite-700" : "bg-ndop-100 text-ndop-800"}`}>{c.name}</li>)}
              </ul>
            </>
          ) : <p className="mt-6 text-sm text-encre-3">Les jeux s'ouvrent classe par classe, après relecture.</p>}
        </div>
      </section>
    </main>
  );
}
