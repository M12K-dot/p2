import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { ContentError, chapterForReview } from "@/server/content/service";
import { Card } from "@/components/ui/card";
import { ChapterReview } from "@/components/content/chapter-review";
import { ReviewForm } from "@/components/forms/content-forms";

export const metadata = { title: "Relire un chapitre" };

export default async function RelireChapitre({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  const { id } = await params;
  let ch;
  try {
    ch = await chapterForReview(system("relecture : rôle REVIEWER vérifié, propriété contrôlée par le service"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ContentError && e.status === 404) notFound();
    if (e instanceof ForbiddenError) redirect("/relecture");
    throw e;
  }
  const mine = ch.reviews.find((r) => r.chapterVersion === ch.version);
  return (
    <div className="space-y-8">
      <Link href="/relecture" className="text-sm font-semibold text-ndop-700 hover:underline">← Chapitres à relire</Link>
      <ChapterReview ch={ch} />
      <Card>
        <h2 className="mb-1 text-xl font-bold">Votre avis sur la version {ch.version}</h2>
        {mine ? <p className="mb-3 text-sm text-encre-3">Un avis existe déjà sur cette version ; un nouvel avis le remplace pour la publication.</p> : null}
        <ReviewForm chapterId={ch.id} />
      </Card>
    </div>
  );
}
