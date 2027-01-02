import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { LearningError, startDiagnostic } from "@/server/learning/service";
import { Alert } from "@/components/ui/card";
import { DiagnosticForm } from "@/components/learning/diagnostic-form";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getT()).t.diagnostic.title };
}

export default async function DiagnosticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await requireUser({ roles: ["STUDENT"] });
  const t = (await getT()).t.diagnostic;
  let d: Awaited<ReturnType<typeof startDiagnostic>>;
  try { d = await startDiagnostic(s.user.id, slug); }
  catch (e) { if (e instanceof LearningError && e.status === 404) notFound(); throw e; }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <Link href={`/eleve/chapitre/${slug}`} className="text-sm font-semibold text-ndop-600 hover:underline">← {d.state.chapter.title}</Link>
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="text-lg text-encre-2">{t.intro(d.items.length)}</p>
      </header>
      {d.state.diagnostic?.last ? <Alert tone="info">{t.already}</Alert> : null}
      <DiagnosticForm chapter={slug} items={d.items} startedAt={d.startedAt} />
      <noscript><Alert tone="attention">{t.noJs}</Alert></noscript>
    </div>
  );
}
