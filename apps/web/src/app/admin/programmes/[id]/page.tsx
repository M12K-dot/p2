import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { ContentError } from "@/server/content/service";
import { syllabusForReview } from "@/server/content/programmes";
import { Card } from "@/components/ui/card";
import { SyllabusView } from "@/components/content/syllabus-view";
import { SyllabusReturnForm } from "@/components/forms/programme-forms";

export const metadata = { title: "Programme" };

export default async function AdminProgramme({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  const { id } = await params;
  let p;
  try {
    p = await syllabusForReview(system("détail d'un programme : rôle ADMIN vérifié"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ContentError && e.status === 404) notFound();
    throw e;
  }
  return (
    <div className="space-y-8">
      <Link href="/admin/programmes" className="text-sm font-semibold text-ndop-700 hover:underline">← Programmes</Link>
      <SyllabusView s={p} />
      {p.status !== "IN_REVIEW" ? (
        <Card>
          <h2 className="mb-1 text-xl font-bold">Remettre en relecture</h2>
          <p className="mb-3 text-sm text-encre-3">Le programme quitte l'espace des élèves jusqu'à une nouvelle approbation par un relecteur.</p>
          <SyllabusReturnForm syllabusId={p.id} />
        </Card>
      ) : (
        <Card><p className="text-sm text-encre-2">En attente de l'avis d'un relecteur. L'administration ne peut pas publier un programme elle-même.</p></Card>
      )}
    </div>
  );
}
