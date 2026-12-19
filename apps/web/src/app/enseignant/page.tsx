import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { currentSchoolYear, teacherClasses } from "@/server/accounts/classes";
import { teacherSchools } from "@/server/accounts/schools";
import { programmeTree } from "@/server/referentiel";
import { joinSchoolAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { ClassForm } from "@/components/accounts/class-form";
import { Alert, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

export const metadata = { title: "Mes classes" };

export default async function EnseignantAccueil({ searchParams }: { searchParams: Promise<{ archive?: string }> }) {
  const s = await requireUser({ roles: ["TEACHER", "SCHOOL_ADMIN"] });
  const actor = { id: s.user.id, roles: s.user.roles };
  const db = system("espace enseignant : rôle vérifié, filtré sur l'enseignant");
  const [{ archive }, classes, schools, programmes] = await Promise.all([searchParams, teacherClasses(db, actor), teacherSchools(db, actor), programmeTree()]);
  const isTeacher = s.user.roles.includes("TEACHER");
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Mes classes</h1>
        <p className="mt-1 text-encre-2">{classes.length} classe{classes.length > 1 ? "s" : ""} active{classes.length > 1 ? "s" : ""}{schools.length ? ` · ${schools.map((x) => x.name).join(", ")}` : ""}.</p>
      </div>
      {archive ? <Alert tone="succes">Classe archivée : elle n'apparaît plus ici et son code est désactivé.</Alert> : null}
      {classes.length === 0 ? (
        <Card className="texture-craie"><p className="text-encre-2">Vous n'avez encore aucune classe. Créez-en une ci-dessous, puis donnez son code à vos élèves.</p></Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <li key={c.id}>
              <Card className="h-full">
                <Link href={`/enseignant/classe/${c.id}`} className="text-lg font-bold hover:underline">{c.name}</Link>
                <p className="text-sm text-encre-3">{c.academicLevel.name}{c.track ? ` · ${c.track.code}` : ""} · {c.schoolYear}</p>
                <p className="mt-2 text-sm text-encre-2">{c._count.members} élève{c._count.members > 1 ? "s" : ""} · {c._count.assignments} devoir{c._count.assignments > 1 ? "s" : ""}{c.school ? ` · ${c.school.name}` : ""}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {isTeacher ? (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <Card>
            <h2 className="mb-3 text-xl font-bold">Créer une classe</h2>
            <ClassForm programmes={programmes} schools={schools} schoolYear={currentSchoolYear()} />
          </Card>
          <Card>
            <h2 className="mb-1 text-lg font-bold">Rejoindre un établissement</h2>
            <p className="mb-3 text-sm text-encre-2">Avec le code donné par le responsable de votre établissement.</p>
            <ActionForm action={joinSchoolAction} submit="Rejoindre">
              <Field label="Code" htmlFor="code"><Input id="code" name="code" required autoComplete="off" placeholder="ABCD-EFGH" className="font-mono uppercase tracking-widest" maxLength={12} /></Field>
            </ActionForm>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
