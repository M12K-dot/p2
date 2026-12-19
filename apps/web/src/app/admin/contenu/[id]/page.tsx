import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { ContentError, chapterForReview } from "@/server/content/service";
import { Card } from "@/components/ui/card";
import { ChapterReview } from "@/components/content/chapter-review";
import { StepForm } from "@/components/forms/content-forms";
import { DECISION_LABEL, StatusBadge, fmtDate } from "@/components/content/status";

export const metadata = { title: "Aperçu du chapitre" };

export default async function ChapitreAdmin({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  const { id } = await params;
  let ch;
  try {
    ch = await chapterForReview(system("aperçu éditorial : rôle ADMIN vérifié"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ContentError && e.status === 404) notFound();
    throw e;
  }
  const last = ch.reviews[0];
  const publishable = ch.status === "IN_REVIEW" && last?.decision === "APPROVED" && last.chapterVersion === ch.version;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/contenu" className="text-sm font-semibold text-ndop-700 hover:underline">← Tout le contenu</Link>
          <div className="mt-2 flex items-center gap-2"><StatusBadge status={ch.status} /><span className="text-sm text-encre-3">version {ch.version}</span></div>
        </div>
        <div className="w-64">
          {ch.status === "DRAFT" ? <StepForm chapterId={ch.id} step="submit" />
            : publishable ? <StepForm chapterId={ch.id} step="publish" />
            : ch.status === "PUBLISHED" ? <StepForm chapterId={ch.id} step="new-version" /> : null}
        </div>
      </div>

      <ChapterReview ch={ch} />

      <Card>
        <h2 className="mb-3 text-xl font-bold">Historique des relectures</h2>
        {ch.reviews.length === 0 ? <p className="text-encre-3">Aucun avis pour l'instant.</p> : (
          <ol className="space-y-3">
            {ch.reviews.map((r) => (
              <li key={r.id} className="border-l-4 border-trait pl-3">
                <p className="text-sm"><strong>{DECISION_LABEL[r.decision]}</strong> · v{r.chapterVersion} · {r.reviewer.profile?.displayName ?? "Relecteur"} · {fmtDate.format(r.createdAt)}</p>
                {r.comment ? <p className="whitespace-pre-line text-sm text-encre-2">{r.comment}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
