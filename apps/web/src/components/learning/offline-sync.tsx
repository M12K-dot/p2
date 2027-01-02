"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { submitExerciseAction } from "@/app/actions/learning";
import { dropFromQueue, isNetworkError, readQueue } from "@/lib/offline-queue";
import { useT } from "@/i18n/client";

type Report = { total: number; correct: number; dropped: number; blocked: boolean };

/**
 * Envoie les réponses gardées hors ligne dès que le réseau revient (et à
 * l'ouverture de l'espace élève). Chacune est corrigée par le serveur ; un
 * jeton déjà utilisé, expiré ou d'un autre compte est refusé là-bas et retiré
 * de la file. Le quota gratuit épuisé laisse les réponses en attente.
 */
export function OfflineSync({ userId }: { userId: string }) {
  const t = useT().offline;
  const router = useRouter();
  const [waiting, setWaiting] = useState(0);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const running = useRef(false);

  useEffect(() => {
    const refresh = () => setWaiting(readQueue(userId).length);
    const sync = async () => {
      if (running.current || !navigator.onLine) return;
      const queue = readQueue(userId);
      if (queue.length === 0) return;
      running.current = true; setBusy(true);
      const r: Report = { total: 0, correct: 0, dropped: 0, blocked: false };
      for (const a of queue) {
        let res: Awaited<ReturnType<typeof submitExerciseAction>>;
        try {
          res = await submitExerciseAction({ chapter: a.chapter, token: a.token, answer: a.answer, hintsUsed: a.hintsUsed, durationMs: a.durationMs });
        } catch (e) {
          if (isNetworkError(e)) break; // le réseau est retombé : on reprendra plus tard
          throw e;
        }
        if (res.ok && "correction" in res) { r.total++; if (res.correction.verdict.correct) r.correct++; dropFromQueue(userId, a.token); continue; }
        if (!res.ok && res.status === 402) { r.blocked = true; break; }
        // Illisible, expiré, déjà corrigé ou refusé : la réponse ne peut plus être comptée.
        r.dropped++; dropFromQueue(userId, a.token);
      }
      running.current = false; setBusy(false); refresh();
      if (r.total || r.dropped || r.blocked) { setReport(r); router.refresh(); }
    };
    refresh();
    void sync();
    window.addEventListener("online", sync);
    window.addEventListener("p2-offline-queue", refresh);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("p2-offline-queue", refresh); };
  }, [userId, router]);

  if (!busy && !report && waiting === 0) return null;
  return (
    <div role="status" className="mb-6 rounded-2xl border border-ndop-200 bg-ndop-50 px-4 py-3 text-sm text-ndop-800">
      {busy ? <p>{t.syncing(waiting)}</p> : null}
      {!busy && waiting > 0 && !report?.blocked ? <p>{t.waiting(waiting)}</p> : null}
      {report ? (
        <div className="space-y-1">
          {report.total ? <p className="font-semibold">{t.done(report.correct, report.total)}</p> : null}
          {report.dropped ? <p>{t.dropped(report.dropped)}</p> : null}
          {report.blocked ? <p>{t.blocked}</p> : null}
          <button type="button" className="text-xs font-semibold underline" onClick={() => setReport(null)}>{t.close}</button>
        </div>
      ) : null}
    </div>
  );
}
