import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";

export default async function PaiementLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["PARENT", "SCHOOL_ADMIN", "ADMIN"] });
  const r = s.user.roles;
  const nav = r.includes("PARENT")
    ? [{ href: "/parent", label: "Mes enfants", exact: true }, { href: "/parent/abonnement", label: "Abonnement" }]
    : r.includes("SCHOOL_ADMIN") ? [{ href: "/etablissement", label: "Établissement" }] : [{ href: "/admin/commercial", label: "Commercial" }];
  return (
    <AppShell tone={r.includes("ADMIN") && !r.includes("PARENT") && !r.includes("SCHOOL_ADMIN") ? "admin" : r.includes("PARENT") ? "parent" : "enseignant"} user={s.user} nav={[...nav, { href: "/compte", label: "Mon compte" }]}>
      {children}
    </AppShell>
  );
}
