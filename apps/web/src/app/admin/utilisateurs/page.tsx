import Link from "next/link";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { Badge } from "@/components/ui/card";

export const metadata = { title: "Utilisateurs" };
const PAGE = 50;
const ROLE: Record<string, string> = { STUDENT: "Élève", PARENT: "Parent", TEACHER: "Enseignant", SCHOOL_ADMIN: "Établissement", ADMIN: "Admin", REVIEWER: "Relecteur" };
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeZone: "Africa/Douala" });

export default async function Utilisateurs({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  const sp = await searchParams;
  const q = z.string().trim().max(80).catch("").parse(sp.q ?? "");
  const page = z.coerce.number().int().min(1).max(10_000).catch(1).parse(sp.page ?? "1");
  const where = q
    ? { deletedAt: null, OR: [{ username: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { profile: { displayName: { contains: q, mode: "insensitive" as const } } }] }
    : { deletedAt: null };
  const [total, users] = await asUser(s.user.id, (tx) =>
    Promise.all([
      tx.user.count({ where }),
      tx.user.findMany({
        where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE,
        select: { id: true, username: true, email: true, status: true, createdAt: true, lastLoginAt: true, profile: { select: { displayName: true } }, roles: { select: { role: { select: { code: true } } } }, totp: { select: { enabledAt: true } } },
      }),
    ]),
  );
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (p: number) => `/admin/utilisateurs?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="souligne text-3xl font-extrabold">Utilisateurs <span className="text-encre-3">({total})</span></h1>
        <form className="flex gap-2" role="search">
          <label htmlFor="q" className="sr-only">Rechercher</label>
          <input id="q" name="q" defaultValue={q} placeholder="Nom, identifiant, e-mail" className="rounded-xl border border-trait bg-white px-3 py-2" />
          <button className="rounded-xl bg-encre px-4 py-2 font-semibold text-white">Chercher</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-trait bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-craie-2 text-encre-3"><tr><th className="px-4 py-3">Nom</th><th className="px-4 py-3">Identifiant</th><th className="px-4 py-3">Rôles</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">2FA</th><th className="px-4 py-3">Créé le</th></tr></thead>
          <tbody>
            {users.length === 0 ? <tr><td colSpan={6} className="px-4 py-6 text-center text-encre-3">Aucun résultat.</td></tr> : users.map((u) => (
              <tr key={u.id} className="border-t border-trait">
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/utilisateurs/${u.id}`} className="hover:underline">{u.profile?.displayName ?? "—"}</Link></td>
                <td className="px-4 py-3 font-mono">{u.username ?? u.email}</td>
                <td className="px-4 py-3">{u.roles.map((r) => ROLE[r.role.code] ?? r.role.code).join(", ")}</td>
                <td className="px-4 py-3"><Badge tone={u.status === "ACTIVE" ? "kola" : "laterite"}>{u.status}</Badge></td>
                <td className="px-4 py-3">{u.totp?.enabledAt ? "Oui" : "Non"}</td>
                <td className="px-4 py-3">{fmt.format(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 ? (
        <nav aria-label="Pagination" className="flex items-center gap-3 text-sm">
          {page > 1 ? <Link href={href(page - 1)} className="font-semibold underline">Précédent</Link> : null}
          <span>Page {page} / {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="font-semibold underline">Suivant</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
