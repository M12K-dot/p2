import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";
import { worldsOpen } from "@/server/univers/catalog";

export default async function EnseignantLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["TEACHER", "SCHOOL_ADMIN"] });
  return (
    <AppShell tone="enseignant" user={s.user} nav={[{ href: "/enseignant", label: "Mes classes", exact: true }, ...(s.user.roles.includes("TEACHER") && (await worldsOpen()) ? [{ href: "/enseignant/parties", label: "Parties de classe" }] : []), ...(s.user.roles.includes("SCHOOL_ADMIN") ? [{ href: "/etablissement", label: "Établissement" }] : []), { href: "/compte", label: "Mon compte" }]}>
      {children}
    </AppShell>
  );
}
