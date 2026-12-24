import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { AccountError } from "@/server/accounts/codes";
import { classDetail } from "@/server/accounts/classes";
import {
  archiveClassAction, classCodeAction, classCodeRevokeAction, createAssignmentAction, deleteAssignmentAction, removeStudentAction, visibilityAction,
} from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Card, Stat } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";

export const metadata = { title: "Classe" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeZone: "Africa/Douala" });
const VIS = { PRIVATE: "Privé (élèves seuls, sans classement)", CLASS: "Classe : visible des élèves de la classe", SCHOOL: "Établissement : visible dans l'établissement" } as const;

export default async function ClassePage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["TEACHER", "SCHOOL_ADMIN"] });
  const { id } = await params;
  let c;
  try {
    c = await classDetail(system("classe : enseignant de la classe vérifié par le service"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ForbiddenError || (e instanceof AccountError && e.status === 404)) notFound();
    throw e;
  }
  const hidden = { classId: c.id };
  const active = c.members.filter((m) => m.lessonsDone > 0).length;
  return (
    <div className="space-y-8">
      <Link href="/enseignant" className="text-sm font-semibold text-ndop-700 hover:underline">← Mes classes</Link>
      <header>
        <h1 className="text-3xl font-extrabold">{c.name}</h1>
        <p className="text-encre-2">{c.academicLevel.name}{c.track ? ` · série ${c.track.code}` : " · toutes séries"} · {c.schoolYear}{c.school ? ` · ${c.school.name}` : ""}</p>
      </header>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Élèves" value={c.members.length} tone="ndop" />
        <Stat label="Ont commencé" value={active} hint={`${c.lessonsTotal} leçon(s) publiée(s) pour la classe`} tone="kola" />
        <Stat label="Devoirs" value={c.assignments.length} tone="soleil" />
      </section>

      <Card>
        <h2 className="mb-1 text-xl font-bold">Faire entrer les élèves</h2>
        <p className="mb-3 text-sm text-encre-2">
          Donnez ce code à vos élèves : ils le saisissent dans « Mes classes ». Seuls les élèves inscrits en {c.academicLevel.name}{c.track ? ` ${c.track.code}` : ""} peuvent l'utiliser.
          {c.code ? ` Un code est actif jusqu'au ${fmt.format(c.code.expiresAt)} (${c.code.uses}/${c.code.maxUses} utilisations) ; en créer un nouveau le remplace.` : ""}
        </p>
        <div className="flex flex-wrap items-start gap-3">
          <ActionForm action={classCodeAction} hidden={hidden} submit={c.code ? "Nouveau code" : "Créer le code"} />
          {c.code ? <ActionForm action={classCodeRevokeAction} hidden={hidden} submit="Désactiver le code" variant="contour" /> : null}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-xl font-bold">Élèves</h2>
        {c.members.length === 0 ? <p className="text-encre-2">Aucun élève pour l'instant.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-encre-3"><tr><th className="py-2 pr-3">Élève</th><th className="py-2 pr-3">Leçons</th><th className="py-2 pr-3">Niveau</th><th className="py-2 pr-3">Série</th><th className="py-2 pr-3">Dernière activité</th><th className="py-2" /></tr></thead>
              <tbody>
                {c.members.map((m) => (
                  <tr key={m.id} className="border-t border-trait align-top">
                    <td className="py-2 pr-3"><Link href={`/enseignant/classe/${c.id}/eleve/${m.id}`} className="font-semibold hover:underline">{m.name}</Link><p className="font-mono text-xs text-encre-3">{m.pseudonym}</p></td>
                    <td className="py-2 pr-3 tabular-nums">{m.lessonsDone}/{c.lessonsTotal}</td>
                    <td className="py-2 pr-3 tabular-nums">{m.level} · {m.xp} XP</td>
                    <td className="py-2 pr-3 tabular-nums">{m.streak} j</td>
                    <td className="py-2 pr-3">{m.lastActivity ? fmt.format(m.lastActivity) : "—"}</td>
                    <td className="py-2"><ActionForm action={removeStudentAction} hidden={{ ...hidden, studentId: m.id }} submit="Retirer" variant="discret" inline /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-xl font-bold">Devoirs</h2>
        {c.assignments.length ? (
          <ul className="mb-6 divide-y divide-trait">
            {c.assignments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-encre-3">{a.dueAt ? `À rendre le ${fmt.format(a.dueAt)}` : "Sans date limite"} · {a.completed} terminé(s), {a.inProgress} en cours, {a.late} en retard, {a.assigned} pas commencé(s)</p>
                  {a.instructions ? <p className="text-sm text-encre-2">{a.instructions}</p> : null}
                </div>
                <ActionForm action={deleteAssignmentAction} hidden={{ ...hidden, assignmentId: a.id }} submit="Supprimer" variant="discret" inline />
              </li>
            ))}
          </ul>
        ) : <p className="mb-4 text-encre-2">Aucun devoir pour l'instant.</p>}
        {c.chapters.length === 0 ? (
          <p className="text-sm text-encre-3">Aucun chapitre n'est encore publié pour cette classe : les devoirs portent sur un chapitre relu et publié.</p>
        ) : (
          <ActionForm action={createAssignmentAction} hidden={hidden} submit="Donner le devoir">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Chapitre" htmlFor="chapterId">
                <Select id="chapterId" name="chapterId" required defaultValue="">
                  <option value="" disabled>Choisir…</option>
                  {c.chapters.map((ch) => <option key={ch.id} value={ch.id}>{ch.subject.name} · {ch.title} ({ch._count.lessons} leçons)</option>)}
                </Select>
              </Field>
              <Field label="Date limite (facultative)" htmlFor="dueAt"><Input id="dueAt" name="dueAt" type="date" /></Field>
            </div>
            <Field label="Consigne (facultative)" htmlFor="instructions">
              <textarea id="instructions" name="instructions" rows={2} maxLength={1000} className="w-full rounded-2xl border-2 border-encre/15 bg-white p-3 text-sm focus:border-ndop-500 focus:outline-none" />
            </Field>
          </ActionForm>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-lg font-bold">Classement de la classe</h2>
          <ActionForm action={visibilityAction} hidden={hidden} submit="Enregistrer" variant="contour">
            <Field label="Visibilité" htmlFor="visibility">
              <Select id="visibility" name="visibility" defaultValue={c.leaderboardVisibility in VIS ? c.leaderboardVisibility : "CLASS"}>
                {Object.entries(VIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
          </ActionForm>
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-bold">Archiver la classe</h2>
          <p className="mb-3 text-sm text-encre-2">À la fin de l'année : la classe disparaît de vos listes, son code est désactivé, la progression des élèves est conservée.</p>
          <ActionForm action={archiveClassAction} hidden={hidden} submit="Archiver" variant="danger" />
        </Card>
      </div>
    </div>
  );
}
