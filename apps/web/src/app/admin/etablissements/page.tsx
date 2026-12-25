import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { listSchools } from "@/server/accounts/schools";
import { createSchoolAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

export const metadata = { title: "Établissements" };

export default async function AdminEtablissements() {
  const s = await requireUser({ roles: ["ADMIN"] });
  const schools = await listSchools(system("liste des établissements : rôle ADMIN vérifié"), { id: s.user.id, roles: s.user.roles });
  return (
    <div className="space-y-8">
      <h1 className="souligne text-3xl font-extrabold">Établissements <span className="text-encre-3">({schools.length})</span></h1>
      {schools.length ? (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-trait bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-craie-2 text-encre-3"><tr><th className="px-4 py-3">Nom</th><th className="px-4 py-3">Ville</th><th className="px-4 py-3">Responsable</th><th className="px-4 py-3 text-right">Enseignants</th><th className="px-4 py-3 text-right">Classes</th></tr></thead>
            <tbody>
              {schools.map((x) => {
                const admins = x.members.filter((m) => m.role === "SCHOOL_ADMIN");
                return (
                  <tr key={x.id} className="border-t border-trait">
                    <td className="px-4 py-3 font-semibold">{x.name}</td>
                    <td className="px-4 py-3">{x.city ?? "—"}</td>
                    <td className="px-4 py-3">{admins.length ? admins.map((a, i) => <span key={a.userId}>{i ? ", " : ""}<Link href={`/admin/utilisateurs/${a.userId}`} className="font-semibold text-ndop-700 hover:underline">{a.user.profile?.displayName ?? a.user.email}</Link></span>) : "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{x.members.filter((m) => m.role === "TEACHER").length}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{x._count.classes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <Card className="max-w-2xl">
        <h2 className="mb-1 text-xl font-bold">Ajouter un établissement</h2>
        <p className="mb-3 text-sm text-encre-2">Le responsable doit déjà avoir un compte enseignant : indiquez son adresse e-mail. Il pourra ensuite rattacher ses enseignants par code.</p>
        <ActionForm action={createSchoolAction} submit="Créer l'établissement">
          <Field label="Nom" htmlFor="name"><Input id="name" name="name" required minLength={3} maxLength={120} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ville" htmlFor="city"><Input id="city" name="city" maxLength={80} /></Field>
            <Field label="Région" htmlFor="region"><Input id="region" name="region" maxLength={80} /></Field>
          </div>
          <Field label="E-mail du responsable" htmlFor="adminEmail"><Input id="adminEmail" name="adminEmail" type="email" required maxLength={254} /></Field>
        </ActionForm>
      </Card>
    </div>
  );
}
