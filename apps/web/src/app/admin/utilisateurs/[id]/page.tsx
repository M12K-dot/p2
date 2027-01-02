import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { deleteAccountAction, passwordLinkAction, studentClassAction, userRoleAction, userStatusAction } from "@/app/actions/accounts";
import { accountAccess } from "@/server/billing/grants";
import { AccountAccess } from "@/components/billing/account-access";
import { confirmationOf, deletionPreview } from "@/server/accounts/admin-users";
import { ClassFields } from "@/components/accounts/class-fields";
import { openProgrammes } from "@/server/accounts/programmes-inscription";
import { ActionForm } from "@/components/forms/action-form";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

export const metadata = { title: "Compte" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
const day = new Intl.DateTimeFormat("fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });
const n = (x: number, one: string, many: string) => `${x} ${x > 1 ? many : one}`;
const ROLE: Record<string, string> = { STUDENT: "Élève", PARENT: "Parent", TEACHER: "Enseignant", SCHOOL_ADMIN: "Responsable d'établissement", ADMIN: "Administrateur", REVIEWER: "Relecteur" };

export default async function CompteAdmin({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = system("fiche compte : rôle ADMIN vérifié");
  const u = await db.user.findUnique({
    where: { id: id.data },
    select: {
      id: true, username: true, email: true, status: true, createdAt: true, lastLoginAt: true, deletedAt: true,
      profile: { select: { displayName: true } }, roles: { select: { role: { select: { code: true } } } }, totp: { select: { enabledAt: true } },
      _count: { select: { sessions: true, passkeys: true } },
      student: {
        select: {
          academicLevelId: true, trackId: true, academicLevel: { select: { name: true } }, track: { select: { name: true } },
          classes: { where: { status: "ACTIVE", class: { archivedAt: null } }, select: { class: { select: { name: true } } } },
        },
      },
    },
  });
  if (!u || u.deletedAt) notFound();
  const log = await db.auditLog.findMany({ where: { OR: [{ entityId: u.id }, { actorUserId: u.id }] }, orderBy: { createdAt: "desc" }, take: 15 });
  const codes = u.roles.map((r) => r.role.code);
  const self = u.id === s.user.id;
  const student = codes.includes("STUDENT");
  const del = self ? null : await deletionPreview(db, { id: s.user.id, roles: s.user.roles }, u.id);
  const st = u.student;
  const programmes = st ? await openProgrammes() : [];
  const access = await accountAccess(db, { id: s.user.id, roles: s.user.roles }, u.id);
  return (
    <div className="space-y-8">
      <Link href="/admin/utilisateurs" className="text-sm font-semibold text-ndop-700 hover:underline">← Utilisateurs</Link>
      <header className="space-y-1">
        <h1 className="souligne text-3xl font-extrabold">{u.profile?.displayName ?? "Compte"}</h1>
        <p className="text-encre-2"><span className="font-mono">{u.username ?? u.email}</span> · {codes.map((c) => ROLE[c] ?? c).join(", ")}</p>
        <p className="text-sm text-encre-3">Créé le {fmt.format(u.createdAt)} · dernière connexion {u.lastLoginAt ? fmt.format(u.lastLoginAt) : "jamais"} · {u._count.sessions} session(s) · 2FA {u.totp?.enabledAt || u._count.passkeys ? "activée" : "non activée"}</p>
        <Badge tone={u.status === "ACTIVE" ? "kola" : "laterite"}>{u.status}</Badge>
      </header>
      {self ? <Card><p className="text-encre-2">C'est votre propre compte : son statut et ses rôles ne se modifient pas ici, et vous ne pouvez pas le supprimer.</p></Card> : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-lg font-bold">Statut</h2>
            {codes.includes("ADMIN") ? <p className="text-sm text-encre-2">Un compte administrateur ne se suspend pas depuis l'interface.</p>
              : u.status === "SUSPENDED"
                ? <ActionForm action={userStatusAction} hidden={{ userId: u.id, status: "ACTIVE" }} submit="Réactiver le compte" />
                : <ActionForm action={userStatusAction} hidden={{ userId: u.id, status: "SUSPENDED" }} submit="Suspendre le compte" variant="danger" />}
          </Card>
          <Card>
            <h2 className="mb-3 text-lg font-bold">Rôles</h2>
            {student ? <p className="text-sm text-encre-2">Un compte élève ne reçoit pas de rôle d'adulte.</p> : (
              <div className="space-y-3">
                {(["TEACHER", "REVIEWER"] as const).map((r) => (
                  <div key={r} className="flex flex-wrap items-center justify-between gap-3">
                    <span>{ROLE[r]}</span>
                    <ActionForm action={userRoleAction} hidden={{ userId: u.id, role: r, grant: codes.includes(r) ? "0" : "1" }}
                      submit={codes.includes(r) ? "Retirer" : "Donner"} variant={codes.includes(r) ? "contour" : "primaire"} inline />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
      {st ? (
        <Card>
          <h2 className="text-lg font-bold">Classe</h2>
          <p className="mb-3 mt-1 text-encre-2">Classe actuelle : <strong>{st.academicLevel ? `${st.academicLevel.name}${st.track ? `, ${st.track.name}` : ""}` : "aucune"}</strong></p>
          <ActionForm action={studentClassAction} hidden={{ userId: u.id }} submit="Changer la classe" pendingLabel="Changement…" className="max-w-xl space-y-4">
            <ClassFields key={`${st.academicLevelId}/${st.trackId}`} programmes={programmes} current={{ levelId: st.academicLevelId, trackId: st.trackId }} />
            <p className="text-sm text-encre-2">
              L'élève voit tout de suite les leçons et les jeux de sa nouvelle classe. Ses XP, ses badges, ses réponses et son abonnement restent.
              {st.classes.length ? ` Il quitte les groupes d'enseignants d'une autre classe ou d'une autre série (en ce moment : ${st.classes.map((m) => m.class.name).join(", ")}).` : ""}
            </p>
          </ActionForm>
        </Card>
      ) : null}
      <AccountAccess userId={u.id} access={access} />
      <Card>
        <h2 className="text-lg font-bold">Mot de passe</h2>
        <p className="mb-3 mt-1 text-sm text-encre-2">
          {self ? "Créez un lien pour changer votre mot de passe." : "Créez un lien à remettre au titulaire, qui choisira lui-même son nouveau mot de passe. Vérifiez d'abord que la demande vient bien de lui."} L'ancien mot de passe marche tant que le lien n'est pas utilisé ; ensuite, tous les appareils du compte sont déconnectés.
        </p>
        {u.status === "SUSPENDED" ? <p className="text-sm text-encre-3">Ce compte est suspendu : réactivez-le d'abord.</p>
          : <ActionForm action={passwordLinkAction} hidden={{ userId: u.id }} submit="Créer un lien" variant="contour" />}
      </Card>
      {del ? (
        <Card className="border-piment-500/40">
          <h2 className="text-lg font-bold">Supprimer ce compte</h2>
          {del.lastAdmin ? <p className="mt-1 text-encre-2">C'est le dernier compte administrateur : il ne peut pas être supprimé.</p> : (
            <>
              <p className="mt-1 text-encre-2">La suppression est définitive. Voici ce qu'elle change :</p>
              <ul className="my-3 list-disc space-y-1 pl-5 text-encre-2">
                <li>Le nom, l'adresse, l'identifiant et le mot de passe sont effacés ; la personne est déconnectée partout.</li>
                {del.student ? <li>Tout son travail est effacé : {n(del.attempts, "réponse", "réponses")}, {n(del.games, "partie", "parties")}, {n(del.badges, "badge", "badges")}, ses XP, sa progression et ses liens avec ses classes et ses parents.</li> : null}
                {del.children > 0 ? <li>{n(del.children, "enfant n'est plus lié", "enfants ne sont plus liés")} à ce parent. Sans autre parent lié, l'accord parental repasse en attente.</li> : null}
                {codes.includes("TEACHER") ? <li>{del.classes > 0 ? `${n(del.classes, "classe est archivée", "classes sont archivées")} (${n(del.pupils, "élève inscrit", "élèves inscrits")}). Les élèves gardent leur compte et leur travail.` : "Aucune classe active n'est touchée."}</li> : null}
                {del.orphanSchools.length > 0 ? <li><strong>{del.orphanSchools.join(", ")}</strong> n'aura plus de responsable. Vous pourrez en créer un nouveau depuis « Créer un compte ».</li> : null}
                {del.subscriptionUntil ? <li>L'abonnement déjà payé reste valable jusqu'au {day.format(del.subscriptionUntil)} pour les élèves qu'il couvre.</li> : null}
                {del.gifts > 0 ? <li>{del.gifts > 1 ? "Ses abonnements offerts s'arrêtent" : "Son abonnement offert s'arrête"} aussitôt.</li> : null}
                <li>{del.payments > 0 ? `${n(del.payments, "paiement reste", "paiements restent")} dans la comptabilité, sans nom. ` : ""}Le journal garde la trace de la suppression, sans nom.</li>
              </ul>
              <ActionForm action={deleteAccountAction} hidden={{ userId: u.id }} submit="Supprimer définitivement" pendingLabel="Suppression…" variant="danger">
                <Field label={`Pour confirmer, recopiez : ${confirmationOf(u)}`} htmlFor="confirmation">
                  <Input id="confirmation" name="confirmation" required autoComplete="off" autoCapitalize="none" spellCheck={false} />
                </Field>
              </ActionForm>
            </>
          )}
        </Card>
      ) : null}
      <Card>
        <h2 className="mb-3 text-lg font-bold">Journal</h2>
        {log.length === 0 ? <p className="text-encre-2">Aucune entrée.</p> : (
          <ul className="space-y-1 text-sm">{log.map((l) => <li key={l.id}><span className="text-encre-3">{fmt.format(l.createdAt)}</span> · <span className="font-mono">{l.action}</span></li>)}</ul>
        )}
      </Card>
    </div>
  );
}
