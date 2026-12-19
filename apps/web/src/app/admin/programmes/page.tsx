import Link from "next/link";
import type { ContentStatus } from "@p2/db";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { listSyllabi } from "@/server/content/programmes";
import { Card, Stat } from "@/components/ui/card";
import { STATUS_LABEL, StatusBadge, fmtDate, DECISION_LABEL } from "@/components/content/status";
import { scopeText } from "@/components/content/syllabus-view";

export const metadata = { title: "Programmes" };
const FILTERS: ContentStatus[] = ["IN_REVIEW", "PUBLISHED", "DRAFT"];

export default async function AdminProgrammes({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  const { statut } = await searchParams;
  const status = FILTERS.find((f) => f === statut);
  const all = await listSyllabi(system("liste des programmes : rôle ADMIN vérifié"), { id: s.user.id, roles: s.user.roles });
  const rows = status ? all.filter((r) => r.status === status) : all;
  const count = (st: ContentStatus) => all.filter((r) => r.status === st).length;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Programmes</h1>
        <p className="mt-1 max-w-3xl text-encre-2">
          Programmes chargés depuis le dépôt (aujourd'hui : Prépa CM). Un relecteur les approuve un par un ; seuls les programmes publiés sont visibles des élèves.
          Une correction se fait dans le fichier du programme, puis au rechargement : le programme repasse alors en relecture.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="En relecture" value={count("IN_REVIEW")} tone="soleil" />
        <Stat label="Publiés" value={count("PUBLISHED")} tone="ndop" />
        <Stat label="Modifications demandées" value={count("DRAFT")} tone="laterite" />
      </div>
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Filtrer par statut">
        <Link href="/admin/programmes" className={!status ? "font-bold underline" : "hover:underline"}>Tous ({all.length})</Link>
        {FILTERS.map((f) => (
          <Link key={f} href={`/admin/programmes?statut=${f}`} className={status === f ? "font-bold underline" : "hover:underline"}>{STATUS_LABEL[f]} ({count(f)})</Link>
        ))}
      </nav>
      <div className="space-y-3">
        {rows.map((r) => (
          <Card key={r.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/admin/programmes/${r.id}`} className="text-lg font-bold hover:underline">{r.subject} · {r.levelLabel}</Link>
              <StatusBadge status={r.status} />
            </div>
            <p className="text-sm text-encre-2">{r.programme} · {scopeText(r.scopes)} · {r.chapters} chapitres, {r.items} éléments</p>
            {r.lastReview ? (
              <p className="text-xs text-encre-3">{DECISION_LABEL[r.lastReview.decision]} par {r.lastReview.reviewer}, {fmtDate.format(r.lastReview.at)}{r.lastReview.current ? "" : " (version précédente)"}</p>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
