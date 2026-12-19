import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { toneFor } from "@/components/role-tone";
import { homeFor, requireUser } from "@/server/auth/session";

export default async function CompteLayout({ children }: { children: ReactNode }) {
  const s = await requireUser();
  return (
    <AppShell tone={toneFor(s.user.roles)} user={s.user} nav={[
      { href: homeFor(s.user.roles), label: "Mon espace", exact: true },
      { href: "/compte", label: "Profil", exact: true },
      { href: "/compte/securite", label: "Sécurité" },
    ]}>
      {children}
    </AppShell>
  );
}
