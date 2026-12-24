import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";
import { getSession, homeFor } from "@/server/auth/session";
import { classesWithGames } from "@/server/referentiel";

function Parabole() {
  return (
    <svg viewBox="0 0 320 220" className="w-full max-w-md" role="img" aria-label="Parabole coupant l'axe en deux points, Δ positif">
      <defs>
        <pattern id="grille" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#fff" strokeOpacity=".08" />
        </pattern>
      </defs>
      <rect width="320" height="220" rx="24" fill="url(#grille)" />
      <path d="M20 150H300M160 20V205" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
      <path d="M19.9 30Q160 370 300.1 30" fill="none" stroke="var(--color-soleil-400)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="84" cy="150" r="8" fill="var(--color-laterite-500)" stroke="#fff" strokeWidth="3" />
      <circle cx="236" cy="150" r="8" fill="var(--color-laterite-500)" stroke="#fff" strokeWidth="3" />
      <text x="70" y="178" fill="#fff" fontFamily="var(--font-mono)" fontSize="14">x₁</text>
      <text x="224" y="178" fill="#fff" fontFamily="var(--font-mono)" fontSize="14">x₂</text>
      <g transform="translate(196 44)">
        <rect width="104" height="40" rx="12" fill="#fff" />
        <text x="14" y="26" fill="var(--color-ndop-800)" fontFamily="var(--font-mono)" fontWeight="700" fontSize="16">Δ &gt; 0</text>
      </g>
    </svg>
  );
}

export default async function Accueil() {
  const [s, { classes, games }] = await Promise.all([getSession(), classesWithGames()]);
  const etapes = [
    ["Révise la méthode", "Une fiche courte et un exemple résolu, étape par étape."],
    ["Joue", "Relie, trie, range, place un point ou calcule. Sans chrono : seule la justesse compte."],
    ["Monte de niveau", "Trois niveaux par jeu, une étoile à chaque niveau gagné."],
    ["Bats le boss", "Il réunit tout le programme de ta classe dans un seul combat."],
  ] as const;
  return (
    <main>
      <section className="motif-ndop text-white">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-6">
          <header className="flex items-center justify-between">
            <span className="rounded-2xl bg-white px-3 py-1.5 text-encre"><Logo /></span>
            {s ? (
              <Link href={homeFor(s.user.roles)} className={buttonClass("soleil", "sm")}>Mon espace</Link>
            ) : (
              <Link href="/connexion" className={buttonClass("contour", "sm", "border-white/30 bg-transparent text-white hover:border-white")}>Se connecter</Link>
            )}
          </header>
          <div className="mt-14 grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-soleil-300">Mathématiques · Cameroun</p>
              <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] sm:text-6xl">
                Les maths de ta classe, <span className="text-soleil-400">en jeux.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-ndop-100">
                Des jeux, des corrections détaillées et des boss pour comprendre vraiment, pas seulement aller vite.
                Pensé pour les élèves du Cameroun, en français et en anglais, même avec une petite connexion.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/inscription?profil=eleve" className={buttonClass("soleil", "lg")}>Je suis élève</Link>
                <Link href="/inscription?profil=parent" className={buttonClass("contour", "lg", "border-white/30 bg-transparent text-white hover:border-white")}>Je suis parent</Link>
                <Link href="/inscription?profil=enseignant" className={buttonClass("discret", "lg", "text-white hover:bg-white/10")}>Je suis enseignant</Link>
              </div>
            </div>
            <div className="flex justify-center"><Parabole /></div>
          </div>
        </div>
      </section>

      <section className="texture-craie">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-bold">Comment ça marche</h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {etapes.map(([titre, texte], i) => (
              <li key={titre} className="rounded-2xl border border-trait bg-white p-4 shadow-[var(--shadow-relief)]">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-ndop-700 font-display font-bold text-white">{i + 1}</span>
                <p className="mt-3 text-lg font-bold">{titre}</p>
                <p className="mt-1 text-encre-2">{texte}</p>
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
