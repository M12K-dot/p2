import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { schoolDetail } from "@/server/accounts/schools";
import { removeTeacherAction, teacherCodeAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Card, Stat } from "@/components/ui/card";

export const metadata = { title: "Établissement" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeZone: "Africa/Douala" });

export default async function Etablissement({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["SCHOOL_ADMIN"] });
  const { id } = await params;
  let d;
  try {
    d = await schoolDetail(system("établissement : responsable vérifié par le service"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ForbiddenError) notFound();
    throw e;
  }
  const students = d.classes.reduce((n, c) => n + c._count.members, 0);
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-extrabold">{d.school.name}</h1>
        <p className="text-encre-2">{[d.school.city, d.school.region].filter(Boolean).join(", ") || "Ville non renseignée"}</p>
      </header>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Enseignants" value={d.teachers.length} tone="ndop" />
        <Stat label="Classes actives" value={d.classes.length} tone="soleil" />
        <Stat label="Élèves inscrits" value={students} tone="kola" />
      </section>
      <p><Link href={`/etablissement/${d.school.id}/abonnement`} className={buttonClass("contour")}>Abonnement et paiements</Link></p>
      <Card>
        <h2 className="mb-1 text-xl font-bold">Rattacher des enseignants</h2>
        <p className="mb-3 text-sm text-encre-2">
          Chaque enseignant crée son compte, puis saisit ce code dans « Mes classes ».
          {d.code ? ` Un code est actif jusqu'au ${fmt.format(d.code.expiresAt)} (${d.code.uses}/${d.code.maxUses}) ; en créer un nouveau le remplace.` : ""}
        </p>
        <ActionForm action={teacherCodeAction} hidden={{ schoolId: d.school.id }} submit={d.code ? "Nouveau code" : "Créer le code"} />
      </Card>
      <Card>
        <h2 className="mb-3 text-xl font-bold">Enseignants</h2>
        <ul className="divide-y divide-trait">
          {d.teachers.map((t) => (
            <li key={t.userId} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div><p className="font-semibold">{t.user.profile?.displayName ?? "Enseignant"}</p><p className="text-sm text-encre-3">{t.user.email} · depuis le {fmt.format(t.createdAt)}</p></div>
              {t.userId !== s.user.id ? <ActionForm action={removeTeacherAction} hidden={{ schoolId: d.school.id, teacherId: t.userId }} submit="Retirer" variant="discret" inline /> : null}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="mb-3 text-xl font-bold">Classes</h2>
        {d.classes.length === 0 ? <p className="text-encre-2">Aucune classe rattachée pour l'instant.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-encre-3"><tr><th className="py-2 pr-3">Classe</th><th className="py-2 pr-3">Niveau</th><th className="py-2 pr-3">Enseignant</th><th className="py-2 text-right">Élèves</th></tr></thead>
            <tbody>
              {d.classes.map((c) => (
                <tr key={c.id} className="border-t border-trait">
                  <td className="py-2 pr-3 font-semibold">{c.name}</td>
                  <td className="py-2 pr-3">{c.academicLevel.name}{c.track ? ` ${c.track.code}` : ""} · {c.schoolYear}</td>
                  <td className="py-2 pr-3">{c.teacher.user.profile?.displayName ?? "—"}</td>
                  <td className="py-2 text-right tabular-nums">{c._count.members}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
