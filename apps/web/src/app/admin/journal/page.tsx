import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";

export const metadata = { title: "Journal d'audit" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "short", timeStyle: "medium", timeZone: "Africa/Douala" });

export default async function Journal() {
  const s = await requireUser({ roles: ["ADMIN"] });
  const logs = await asUser(s.user.id, (tx) =>
    tx.auditLog.findMany({
      orderBy: { createdAt: "desc" }, take: 200,
      select: { id: true, action: true, entityType: true, entityId: true, createdAt: true, actor: { select: { username: true, email: true } } },
    }),
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="souligne text-3xl font-extrabold">Journal d'audit</h1>
        <p className="mt-1 text-encre-2">Les 200 derniers événements. Le journal est en ajout seul : aucune ligne ne peut être modifiée.</p>
      </div>
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-trait bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-craie-2 text-encre-3"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Auteur</th><th className="px-4 py-3">Objet</th></tr></thead>
          <tbody>
            {logs.length === 0 ? <tr><td colSpan={4} className="px-4 py-6 text-center text-encre-3">Aucun événement.</td></tr> : logs.map((l) => (
              <tr key={l.id} className="border-t border-trait">
                <td className="whitespace-nowrap px-4 py-2 tabular-nums">{fmt.format(l.createdAt)}</td>
                <td className="px-4 py-2 font-mono">{l.action}</td>
                <td className="px-4 py-2">{l.actor?.username ?? l.actor?.email ?? "Système"}</td>
                <td className="px-4 py-2 font-mono text-xs">{l.entityType}{l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
