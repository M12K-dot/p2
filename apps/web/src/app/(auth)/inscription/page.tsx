import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/forms/register-form";
import { getSession, homeFor } from "@/server/auth/session";
import { system } from "@/server/db";
import { cn } from "@/lib/cn";

export const metadata = { title: "Créer un compte" };

const PROFILS = {
  eleve: { kind: "STUDENT", label: "Élève", titre: "Prêt pour l'aventure ?" },
  parent: { kind: "PARENT", label: "Parent", titre: "Suivez la progression de vos enfants" },
  enseignant: { kind: "TEACHER", label: "Enseignant", titre: "Faites progresser vos classes" },
} as const;

export default async function Inscription({ searchParams }: { searchParams: Promise<{ profil?: string }> }) {
  const s = await getSession();
  if (s?.mfaPassed) redirect(homeFor(s.user.roles));
  const { profil } = await searchParams;
  const key = (profil && profil in PROFILS ? profil : "eleve") as keyof typeof PROFILS;
  const p = PROFILS[key];
  // Référentiel public (programmes, classes, séries) : lecture système, aucune donnée personnelle.
  const curricula = await system("référentiel des classes pour l'inscription").curriculum.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { code: "desc" }, // CM-FR puis CM-EN
    select: {
      id: true, subsystem: true,
      levels: {
        orderBy: { order: "asc" },
        select: {
          id: true, name: true,
          tracks: { orderBy: { track: { order: "asc" } }, select: { track: { select: { id: true, name: true, description: true, kind: true } } } },
        },
      },
    },
  });
  const programmes = curricula
    .filter((c) => c.levels.length > 0)
    .map((c) => ({
      id: c.id,
      label: c.subsystem === "ANGLOPHONE" ? "Sous-système anglophone" : "Sous-système francophone",
      levels: c.levels.map((l) => ({
        id: l.id, name: l.name,
        trackLabel: l.tracks[0]?.track.kind === "STREAM" ? "Ta filière (stream)" : "Ta série",
        tracks: l.tracks.map(({ track: t }) => ({ id: t.id, name: t.description ? `${t.name} · ${t.description}` : t.name })),
      })),
    }));

  return (
    <>
      <nav aria-label="Type de compte" className="mb-8 grid grid-cols-3 gap-1 rounded-2xl bg-craie-2 p-1">
        {(Object.keys(PROFILS) as (keyof typeof PROFILS)[]).map((k) => (
          <Link key={k} href={`/inscription?profil=${k}`} aria-current={k === key ? "page" : undefined}
            className={cn("rounded-xl py-2 text-center text-sm font-semibold transition-colors",
              k === key ? "bg-white text-ndop-800 shadow-[var(--shadow-relief)]" : "text-encre-3 hover:text-encre")}>
            {PROFILS[k].label}
          </Link>
        ))}
      </nav>
      <h1 className="text-3xl font-extrabold">{p.titre}</h1>
      <p className="mb-8 mt-2 text-encre-2">La création du compte est gratuite.</p>
      <RegisterForm key={key} kind={p.kind} programmes={programmes} />
      <p className="mt-6 text-center text-encre-2">
        Déjà inscrit ? <Link href="/connexion" className="font-semibold text-ndop-700 underline underline-offset-4">Se connecter</Link>
      </p>
    </>
  );
}
