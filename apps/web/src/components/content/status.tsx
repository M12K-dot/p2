import type { ContentStatus, ReviewDecision } from "@p2/db";
import { Badge } from "@/components/ui/card";

export const STATUS_LABEL: Record<ContentStatus, string> = {
  DRAFT: "Brouillon", IN_REVIEW: "En relecture", PUBLISHED: "Publié", ARCHIVED: "Archivé",
};
const TONE = { DRAFT: "gris", IN_REVIEW: "soleil", PUBLISHED: "ndop", ARCHIVED: "gris" } as const;

export function StatusBadge({ status }: { status: ContentStatus }) {
  return <Badge tone={TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export const DECISION_LABEL: Record<ReviewDecision, string> = { APPROVED: "Approuvé", CHANGES_REQUESTED: "Modifications demandées" };

export const fmtDate = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });

/** Version courante approuvée par un relecteur : publiable. */
export const approvedCurrent = (c: { status: ContentStatus; version: number; lastReview: { decision: ReviewDecision; version: number } | null }) =>
  c.status === "IN_REVIEW" && c.lastReview?.decision === "APPROVED" && c.lastReview.version === c.version;
