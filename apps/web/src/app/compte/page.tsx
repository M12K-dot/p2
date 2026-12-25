import { requireUser } from "@/server/auth/session";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Mon compte" };

const ROLE: Record<string, string> = { STUDENT: "Élève", PARENT: "Parent", TEACHER: "Enseignant", SCHOOL_ADMIN: "Responsable d'établissement", ADMIN: "Administrateur" };

export default async function ComptePage() {
  const s = await requireUser();
  const rows: [string, string][] = [
    ["Nom affiché", s.user.displayName],
    ["Identifiant", s.user.username ?? "—"],
    ["Adresse e-mail", s.user.email ?? "—"],
    ["Rôles", s.user.roles.map((r) => ROLE[r] ?? r).join(", ")],
    ["Double authentification", s.user.totpEnabled ? "Activée" : "Désactivée"],
  ];
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="souligne text-3xl font-extrabold">Mon compte</h1>
      <Card>
        <dl className="divide-y divide-trait">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <dt className="text-sm font-semibold text-encre-3">{k}</dt>
              <dd className="sm:col-span-2">{v}</dd>
            </div>
          ))}
        </dl>
        <Link href="/compte/securite" className={buttonClass("contour", "sm", "mt-3")}>Régler la sécurité du compte</Link>
      </Card>
    </div>
  );
}
