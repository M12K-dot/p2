import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ContentError } from "@/server/content/service";
import { studentSubjectProgramme } from "@/server/content/programmes";
import { Alert, Card } from "@/components/ui/card";
import { getT } from "@/i18n/server";

async function load(matiere: string) {
  const s = await requireUser({ roles: ["STUDENT"] });
  try {
    return await studentSubjectProgramme(s.user.id, matiere);
  } catch (e) {
    if (e instanceof ContentError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ matiere: string }> }) {
  const { locale, t } = await getT();
  const p = await load((await params).matiere);
  return { title: t.programme.title(locale === "en" ? p.subject.nameEn ?? p.subject.name : p.subject.name) };
}

export default async function ProgrammeEleve({ params }: { params: Promise<{ matiere: string }> }) {
  const { locale, t } = await getT();
  const p = await load((await params).matiere);
  const name = locale === "en" ? p.subject.nameEn ?? p.subject.name : p.subject.name;
  return (
    <div className="space-y-6">
      <Link href="/eleve" className="text-sm font-semibold text-ndop-700 hover:underline">{t.programme.back}</Link>
      <div>
        <h1 className="souligne text-3xl font-extrabold">{t.programme.title(name)}</h1>
        <p className="mt-1 text-encre-2">{t.programme.intro}</p>
      </div>
      {!p.official ? <Alert tone="info">{t.programme.notOfficial}</Alert> : null}
      <ol className="space-y-4">
        {p.chapters.map((c, i) => (
          <li key={c.id}>
            <Card>
              <h2 className="text-lg font-bold">{i + 1}. {c.title}</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {c.items.map((it) => <li key={it.code}>{it.text}</li>)}
              </ul>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
