import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { ContentError } from "@/server/content/service";
import { syllabusForReview } from "@/server/content/programmes";
import { Card } from "@/components/ui/card";
import { SyllabusView } from "@/components/content/syllabus-view";
import { SyllabusReviewForm } from "@/components/forms/programme-forms";

export const metadata = { title: "Relire un programme" };

export default async function RelireProgramme({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  const { id } = await params;
  let p;
  try {
    p = await syllabusForReview(system("relecture d'un programme : rôle REVIEWER vérifié par le service"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ContentError && e.status === 404) notFound();
    if (e instanceof ForbiddenError) redirect("/relecture/programmes");
    throw e;
  }
  return (
    <div className="space-y-8">
      <Link href="/relecture/programmes" className="text-sm font-semibold text-ndop-700 hover:underline">← Programmes à relire</Link>
      <SyllabusView s={p} />
      <Card>
        <h2 className="mb-1 text-xl font-bold">Votre avis</h2>
        <p className="mb-3 text-sm text-encre-3">Approuver publie ce programme pour les classes et séries indiquées ci-dessus.</p>
        <SyllabusReviewForm syllabusId={p.id} />
      </Card>
    </div>
  );
}
