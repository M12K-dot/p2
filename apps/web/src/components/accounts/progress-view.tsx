import type { StudentProgress } from "@/server/accounts/progress";
import { Badge, Card, Stat } from "@/components/ui/card";

const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeZone: "Africa/Douala" });
const fmtT = new Intl.DateTimeFormat("fr-CM", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Douala" });
const CONSENT = { NOT_REQUIRED: "Non requis", PENDING: "En attente", GRANTED: "Donné", REVOKED: "Retiré" } as const;

/** Progression d'un élève, telle que la voient son parent, son enseignant ou son établissement. */
export function ProgressView({ p }: { p: NonNullable<StudentProgress> }) {
  const rate = p.week.attempts ? Math.round((p.week.correct / p.week.attempts) * 100) : null;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold">{p.name}</h1>
        <p className="text-encre-2">
          {p.className ?? "Classe non renseignée"}{p.track ? ` · ${p.track}` : ""} · pseudonyme <span className="font-mono">{p.pseudonym}</span>
          {" · "}accord parental : <Badge tone={p.consent === "GRANTED" ? "kola" : "soleil"}>{CONSENT[p.consent]}</Badge>
        </p>
      </header>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Indicateurs">
        <Stat label="Niveau" value={p.level} hint={`${p.xp} XP`} tone="ndop" />
        <Stat label="Série en cours" value={`${p.streak} j`} hint={`Record : ${p.bestStreak} j`} tone="laterite" />
        <Stat label="Exercices (7 jours)" value={p.week.attempts} hint={rate === null ? "Aucun cette semaine" : `${rate} % justes`} tone="soleil" />
        <Stat label="Dernière activité" value={p.lastActivity ? fmt.format(p.lastActivity) : "—"} tone="kola" />
      </section>
      <Card>
        <h2 className="mb-3 text-lg font-bold">Chapitres de sa classe</h2>
        {p.chapters.length === 0 ? <p className="text-encre-2">Aucun chapitre publié pour sa classe pour l'instant.</p> : (
          <ul className="divide-y divide-trait">
            {p.chapters.map((c) => (
              <li key={c.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <p className="font-semibold">{c.title} <span className="text-sm font-normal text-encre-3">· {c.subject}</span></p>
                  <p className="text-sm text-encre-3">{c.completed} {c.completed > 1 ? "leçons terminées" : "leçon terminée"} sur {c.lessons} · {c.mastered} {c.mastered > 1 ? "compétences maîtrisées" : "compétence maîtrisée"} sur {c.skills}</p>
                </div>
                <div className="h-2 w-40 rounded-full bg-craie-2" role="img" aria-label={`Maîtrise ${Math.round(c.mastery * 100)} %`}>
                  <div className="h-full rounded-full bg-kola-500" style={{ width: `${Math.round(c.mastery * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <h2 className="mb-3 text-lg font-bold">Derniers exercices</h2>
        {p.recent.length === 0 ? <p className="text-encre-2">Aucun exercice pour l'instant.</p> : (
          <ul className="space-y-1 text-sm">
            {p.recent.map((r, i) => (
              <li key={i} className="flex flex-wrap gap-2">
                <span className="text-encre-3">{fmtT.format(r.at)}</span>
                <span>{r.lesson ?? "Exercice"}</span>
                <Badge tone={r.correct ? "kola" : "laterite"}>{r.correct ? "Juste" : "À revoir"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
