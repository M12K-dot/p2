import { resolveReportAction } from "@/app/actions/epreuve";
import { ExamText } from "@/components/epreuve/exam-text";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";
import { openReports } from "@/server/epreuve/service";

export const metadata = { title: "Réponses signalées" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Douala" });

/** Réponses calculées qu'un élève trouve fausses. Seule la question signalée est visible, jamais le reste de l'épreuve ni le nom. */
export default async function EpreuvesSignalees() {
  const s = await requireUser({ roles: ["ADMIN"] }), rows = await openReports(s.user.id);
  return (
    <div className="space-y-6">
      <div><h1 className="souligne text-3xl font-extrabold">Réponses signalées</h1><p className="mt-1 max-w-2xl text-encre-2">Des élèves pensent que la réponse calculée à une question de leur épreuve est fausse. Tu ne vois que cette question, sans le nom de l'élève ni le reste de son épreuve.</p></div>
      {rows.length ? <ul className="space-y-4">{rows.map((r) => (
        <li key={r.id}><Card className="space-y-3">
          <p className="text-sm text-encre-3">{fmt.format(r.createdAt)} · {r.subject} · {r.level}{r.skill ? ` · ${r.skill}` : ""}</p>
          {r.statement ? <ExamText className="text-encre-2">{r.statement}</ExamText> : null}
          <ExamText className="font-semibold">{r.body}</ExamText>
          <p><b>Réponse de P2 :</b> {r.answer ?? "aucune"}</p>
          {r.comment ? <p><b>L'élève :</b> {r.comment}</p> : null}
          <form action={resolveReportAction}><input type="hidden" name="id" value={r.id} /><Button variant="contour">Marquer comme traité</Button></form>
        </Card></li>
      ))}</ul> : <p className="text-encre-2">Aucun signalement en attente.</p>}
    </div>
  );
}
