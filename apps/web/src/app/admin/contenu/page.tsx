import Link from "next/link";
import type { ContentStatus } from "@p2/db";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { CHAPTERS_PER_PAGE, countChapters, listChapters } from "@/server/content/service";
import { Card } from "@/components/ui/card";
import { ImportForm, StepForm } from "@/components/forms/content-forms";
import { DECISION_LABEL, STATUS_LABEL, StatusBadge, approvedCurrent, fmtDate } from "@/components/content/status";

export const metadata = { title: "Contenu pédagogique" };
const FILTERS: (ContentStatus | "TOUS")[] = ["TOUS", "DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"];

export default async function ContenuAdmin({ searchParams }: { searchParams: Promise<{ statut?: string; page?: string }> }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  const { statut, page: p } = await searchParams;
  const status = FILTERS.includes(statut as ContentStatus) && statut !== "TOUS" ? (statut as ContentStatus) : undefined;
  const db = system("liste éditoriale : rôle ADMIN vérifié"), actor = { id: s.user.id, roles: s.user.roles };
  const total = await countChapters(db, actor, { status }), pages = Math.max(1, Math.ceil(total / CHAPTERS_PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(p ?? "1", 10) || 1));
  const rows = await listChapters(db, actor, { status, page });
  const href = (n: number) => `/admin/contenu?${new URLSearchParams({ ...(status ? { statut: status } : {}), page: String(n) })}`;
  const pager = pages > 1 ? (
    <nav aria-label="Pages" className="flex items-center gap-4 text-sm">
      {page > 1 ? <Link href={href(page - 1)} className="font-semibold underline">Précédent</Link> : null}
      <span>Page {page} / {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="font-semibold underline">Suivant</Link> : null}
    </nav>
  ) : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="souligne text-3xl font-extrabold">Contenu pédagogique</h1>
        <p className="mt-1 max-w-3xl text-encre-2">
          Chaque chapitre passe par trois étapes : brouillon, relecture par un enseignant qui n'en est pas l'auteur, puis publication.
          La base refuse toute publication sans approbation de la version courante.
        </p>
      </div>

      <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = (f === "TOUS" && !status) || f === status;
          return (
            <Link key={f} href={f === "TOUS" ? "/admin/contenu" : `/admin/contenu?statut=${f}`} aria-current={active ? "page" : undefined}
              className={`rounded-xl border-2 px-4 py-1.5 text-sm font-semibold ${active ? "border-ndop-700 bg-ndop-700 text-white" : "border-encre-3/80 bg-white hover:border-ndop-700"}`}>
              {f === "TOUS" ? "Tous" : STATUS_LABEL[f]}
            </Link>
          );
        })}
      </nav>

      <p className="text-sm text-encre-2">{total} chapitre{total > 1 ? "s" : ""}{pages > 1 ? `, ${CHAPTERS_PER_PAGE} par page` : ""}.</p>
      {pager}
      <div className="space-y-3">
        {rows.length === 0 ? <Card><p className="text-encre-3">Aucun chapitre pour ce filtre.</p></Card> : rows.map((c) => (
          <Card key={c.id} className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={c.status} />
                <span className="text-xs text-encre-3">v{c.version} · modifié le {fmtDate.format(c.updatedAt)}</span>
              </div>
              <Link href={`/admin/contenu/${c.id}`} className="block text-lg font-bold hover:underline">{c.title}</Link>
              <p className="text-sm text-encre-2">
                {c.programme} · {c.level} · {c.subject}{c.tracks.length ? ` · séries ${c.tracks.join(", ")}` : ""}{c.author ? ` · auteur : ${c.author}` : ""}
              </p>
              {c.lastReview ? (
                <p className="text-sm text-encre-2">
                  Dernier avis (v{c.lastReview.version}) : <strong>{DECISION_LABEL[c.lastReview.decision]}</strong> par {c.lastReview.reviewer}
                  {c.lastReview.comment ? <span className="block whitespace-pre-line text-encre-3">« {c.lastReview.comment} »</span> : null}
                </p>
              ) : null}
            </div>
            <div className="shrink-0 md:w-64">
              {c.status === "DRAFT" ? <StepForm chapterId={c.id} step="submit" />
                : approvedCurrent(c) ? <StepForm chapterId={c.id} step="publish" />
                : c.status === "IN_REVIEW" ? <p className="text-sm text-encre-3">En attente de l'avis d'un relecteur.</p>
                : c.status === "PUBLISHED" ? <StepForm chapterId={c.id} step="new-version" />
                : null}
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="mb-4 text-xl font-bold">Importer un chapitre</h2>
        <ImportForm />
      </Card>
    </div>
  );
}
