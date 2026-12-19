import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";

export default async function ParentLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["PARENT"] });
  return (
    <AppShell tone="parent" user={s.user} nav={[{ href: "/parent", label: "Mes enfants", exact: true }, { href: "/parent/abonnement", label: "Abonnement" }, { href: "/compte", label: "Mon compte" }]}>
      {children}
    </AppShell>
  );
}
