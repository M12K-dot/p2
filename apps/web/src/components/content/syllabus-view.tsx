import type { SyllabusDetail, ScopeLabel } from "@/server/content/programmes";
import { Badge, Card } from "@/components/ui/card";
import { DECISION_LABEL, StatusBadge, fmtDate } from "./status";

export const scopeText = (scopes: ScopeLabel[]) =>
  scopes.map((s) => (s.tracks.length ? `${s.level} ${s.tracks.join(", ")}` : s.level)).join(" · ");

/** Programme complet, tel que le relecteur et l'administration le lisent. */
export function SyllabusView({ s }: { s: SyllabusDetail }) {
  const items = s.chapters.reduce((n, c) => n + c.items.length, 0);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={s.status} />
          <Badge tone={s.official ? "ndop" : "soleil"}>{s.official ? "Texte officiel" : "Programme non officiel, validé par le responsable du contenu"}</Badge>
        </div>
        <h1 className="souligne text-3xl font-extrabold">{s.subject.name} · {s.levelLabel}</h1>
        <p className="text-encre-2">{s.curriculum.name} · {scopeText(s.scopeLabels)} · {s.chapters.length} chapitres, {items} éléments</p>
        <p className="font-mono text-xs text-encre-3">{s.code} · examens : {s.examCodes.join(", ")}</p>
      </header>

      {s.mappingNote ? (
        <Card className="border-soleil-300 bg-soleil-100">
          <p className="text-sm"><span className="font-semibold">Rattachement à vérifier :</span> {s.mappingNote}</p>
        </Card>
      ) : null}

      <ol className="space-y-4">
        {s.chapters.map((c) => (
          <li key={c.id}>
            <Card>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold">{c.order}. {c.title}</h2>
                <span className="text-sm text-encre-3">{c.subject.name} · {scopeText(c.scopeLabels)}</span>
              </div>
              <ul className="mt-3 space-y-2">
                {c.items.map((it) => (
                  <li key={it.id} className="grid gap-1 sm:grid-cols-[13rem_1fr]">
                    <span className="font-mono text-xs text-encre-3">{it.code}</span>
                    <span className="text-[0.95rem]">{it.text}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </li>
        ))}
      </ol>

      <Card>
        <h2 className="mb-2 text-lg font-bold">Sources citées</h2>
        <ul className="space-y-3 text-sm">
          {s.sources.map(({ source: src }) => (
            <li key={src.id}>
              <p className="font-semibold">{src.title}</p>
              <p className="text-encre-2">{src.author} · {src.kind}{src.reliability ? ` · fiabilité ${src.reliability}` : ""}{src.consultedAt ? ` · consultée le ${src.consultedAt.toISOString().slice(0, 10)}` : ""}</p>
              {src.url ? <p className="break-all font-mono text-xs text-encre-3">{src.url}</p> : null}
              {src.terms ? <p className="text-xs text-encre-3">{src.terms}</p> : null}
            </li>
          ))}
        </ul>
      </Card>

      {s.reviews.length ? (
        <Card>
          <h2 className="mb-2 text-lg font-bold">Avis</h2>
          <ul className="space-y-2 text-sm">
            {s.reviews.map((r) => (
              <li key={r.id}>
                <span className="font-semibold">{DECISION_LABEL[r.decision]}</span> par {r.reviewer.profile?.displayName ?? "Relecteur"}, {fmtDate.format(r.createdAt)}
                {r.contentHash !== s.contentHash ? <span className="text-encre-3"> (version précédente)</span> : null}
                {r.comment ? <p className="mt-0.5 whitespace-pre-line text-encre-2">{r.comment}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
