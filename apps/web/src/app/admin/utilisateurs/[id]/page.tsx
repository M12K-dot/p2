import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { userRoleAction, userStatusAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Badge, Card } from "@/components/ui/card";

export const metadata = { title: "Compte" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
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
      _count: { select: { sessions: true } },
    },
  });
  if (!u || u.deletedAt) notFound();
  const log = await db.auditLog.findMany({ where: { OR: [{ entityId: u.id }, { actorUserId: u.id }] }, orderBy: { createdAt: "desc" }, take: 15 });
  const codes = u.roles.map((r) => r.role.code);
  const self = u.id === s.user.id;
  const student = codes.includes("STUDENT");
  return (
    <div className="space-y-8">
      <Link href="/admin/utilisateurs" className="text-sm font-semibold text-ndop-700 hover:underline">← Utilisateurs</Link>
      <header className="space-y-1">
        <h1 className="souligne text-3xl font-extrabold">{u.profile?.displayName ?? "Compte"}</h1>
        <p className="text-encre-2"><span className="font-mono">{u.username ?? u.email}</span> · {codes.map((c) => ROLE[c] ?? c).join(", ")}</p>
        <p className="text-sm text-encre-3">Créé le {fmt.format(u.createdAt)} · dernière connexion {u.lastLoginAt ? fmt.format(u.lastLoginAt) : "jamais"} · {u._count.sessions} session(s) · 2FA {u.totp?.enabledAt ? "activée" : "non activée"}</p>
        <Badge tone={u.status === "ACTIVE" ? "kola" : "laterite"}>{u.status}</Badge>
      </header>
      {self ? <Card><p className="text-encre-2">C'est votre propre compte : il ne se modifie pas ici.</p></Card> : (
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
      <Card>
        <h2 className="mb-3 text-lg font-bold">Journal</h2>
        {log.length === 0 ? <p className="text-encre-2">Aucune entrée.</p> : (
          <ul className="space-y-1 text-sm">{log.map((l) => <li key={l.id}><span className="text-encre-3">{fmt.format(l.createdAt)}</span> · <span className="font-mono">{l.action}</span></li>)}</ul>
        )}
      </Card>
    </div>
  );
}
