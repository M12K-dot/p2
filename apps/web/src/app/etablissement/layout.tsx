import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";

export default async function EtablissementLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["SCHOOL_ADMIN"] });
  return (
    <AppShell tone="enseignant" user={s.user} nav={[
      { href: "/enseignant", label: "Mes classes", exact: true },
      { href: "/etablissement", label: "Établissement" },
      { href: "/compte", label: "Mon compte" },
    ]}>
      {children}
    </AppShell>
  );
}
