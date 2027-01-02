import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { AccountError } from "@/server/accounts/codes";
import { assertStudentInClass } from "@/server/accounts/classes";
import { studentProgress } from "@/server/accounts/progress";
import { ProgressView } from "@/components/accounts/progress-view";

export const metadata = { title: "Fiche élève" };

export default async function FicheEleve({ params }: { params: Promise<{ id: string; studentId: string }> }) {
  const s = await requireUser({ roles: ["TEACHER", "SCHOOL_ADMIN"] });
  const { id, studentId } = await params;
  const actor = { id: s.user.id, roles: s.user.roles };
  let p;
  try {
    // L'élève doit être dans CETTE classe de l'enseignant, pas seulement dans une de ses classes.
    await assertStudentInClass(system("fiche élève : classe de l'enseignant vérifiée"), actor, id, studentId);
    p = await studentProgress(actor, studentId);
  } catch (e) {
    if (e instanceof ForbiddenError || e instanceof AccountError) notFound();
    throw e;
  }
  if (!p) notFound();
  return (
    <div className="space-y-8">
      <Link href={`/enseignant/classe/${id}`} className="text-sm font-semibold text-ndop-700 hover:underline">← Retour à la classe</Link>
      <ProgressView p={p} />
    </div>
  );
}
