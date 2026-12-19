import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { studentClasses } from "@/server/accounts/classes";
import { studentJoinClassAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT()).t.classes.title };
}

const TONE = { ASSIGNED: "soleil", IN_PROGRESS: "ndop", COMPLETED: "kola", LATE: "laterite" } as const;

export default async function MesClasses() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { locale, t } = await getT();
  const c = t.classes;
  const data = await studentClasses(system("classes de l'élève : rôle STUDENT vérifié, filtré sur son identifiant"), { id: s.user.id, roles: s.user.roles });
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-CM" : "fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">{c.title}</h1>
        <p className="mt-1 max-w-2xl text-encre-2">{c.intro}</p>
      </div>
      <section aria-labelledby="devoirs" className="space-y-3">
        <h2 id="devoirs" className="text-2xl font-bold">{c.homework}</h2>
        {data.assignments.length === 0 ? <Card><p className="text-encre-2">{c.noHomework}</p></Card> : (
          <ul className="space-y-3">
            {data.assignments.map((a) => (
              <li key={a.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold">{a.title}</p>
                    <p className="text-sm text-encre-3">{a.className} · {a.dueAt ? c.due(fmt.format(a.dueAt)) : c.noDue}</p>
                    {a.instructions ? <p className="mt-1 text-sm text-encre-2">{a.instructions}</p> : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={TONE[a.status]}>{c.status[a.status]}</Badge>
                    {a.chapterSlug ? <Link href={`/eleve/chapitre/${a.chapterSlug}`} className={buttonClass("primaire", "sm")}>{c.open}</Link> : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-lg font-bold">{c.joinTitle}</h2>
          <ActionForm action={studentJoinClassAction} submit={c.join}>
            <Field label={c.codeLabel} htmlFor="code">
              <Input id="code" name="code" required autoComplete="off" autoCapitalize="characters" placeholder="ABCD-EFGH" className="font-mono uppercase tracking-widest" maxLength={12} />
            </Field>
          </ActionForm>
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-bold">{c.title}</h2>
          {data.classes.length === 0 ? <p className="text-encre-2">{c.none}</p> : (
            <ul className="divide-y divide-trait">
              {data.classes.map((k) => (
                <li key={k.id} className="py-2"><p className="font-semibold">{k.name}</p><p className="text-sm text-encre-3">{k.year}{k.teacher ? ` · ${c.teacher(k.teacher)}` : ""}</p></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
