import Link from "next/link";
import { CreateAccountForm, type AccountRole } from "@/components/accounts/create-account-form";
import { Alert, Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { openProgrammes } from "@/server/accounts/programmes-inscription";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";

export const metadata = { title: "Créer un compte" };

const ROLES: [AccountRole, string][] = [
  ["STUDENT", "Élève"], ["PARENT", "Parent"], ["TEACHER", "Enseignant"],
  ["SCHOOL_ADMIN", "Responsable d'établissement"], ["REVIEWER", "Relecteur"], ["ADMIN", "Administrateur"],
];

export default async function NouveauCompte({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  await requireUser({ roles: ["ADMIN"], requireTotp: true });
  const asked = (await searchParams).role;
  const role = ROLES.find(([r]) => r === asked)?.[0] ?? "STUDENT";
  const [programmes, schools] = await Promise.all([
    role === "STUDENT" ? openProgrammes() : [],
    role === "SCHOOL_ADMIN" ? system("liste des établissements : rôle ADMIN vérifié").school.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }) : [],
  ]);
  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/admin/utilisateurs" className="text-sm font-semibold text-ndop-700 hover:underline">← Utilisateurs</Link>
      <header>
        <h1 className="souligne text-3xl font-extrabold">Créer un compte</h1>
        <p className="mt-1 text-encre-2">Vous ne choisissez pas le mot de passe : vous recevez un lien à remettre au titulaire, qui le choisit lui-même.</p>
      </header>
      <nav aria-label="Type de compte" className="flex flex-wrap gap-2">
        {ROLES.map(([r, label]) => (
          <Link key={r} href={`/admin/utilisateurs/nouveau?role=${r}`} aria-current={r === role ? "page" : undefined}
            className={cn("rounded-xl border px-3 py-1.5 text-sm font-semibold", r === role ? "border-ndop-700 bg-ndop-700 text-white" : "border-trait bg-white text-encre-2 hover:border-ndop-400")}>
            {label}
          </Link>
        ))}
      </nav>
      <Card>
        {role === "SCHOOL_ADMIN" && schools.length === 0
          ? <Alert tone="info">Aucun établissement n'existe encore. Créez d'abord un compte enseignant, puis l'établissement dans la page <Link href="/admin/etablissements" className="font-semibold underline">Établissements</Link> : cet enseignant en deviendra le responsable.</Alert>
          : <CreateAccountForm key={role} role={role} programmes={programmes} schools={schools} />}
      </Card>
    </div>
  );
}
