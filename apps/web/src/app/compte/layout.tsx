import { worldsOpen } from "@/server/univers/catalog";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { studentNav } from "@/components/student-nav";
import { getT } from "@/i18n/server";
import { toneFor } from "@/components/role-tone";
import { homeFor, requireUser } from "@/server/auth/session";

export default async function CompteLayout({ children }: { children: ReactNode }) {
  const s = await requireUser();
  const tone = toneFor(s.user.roles);
  return (
    <AppShell tone={tone} user={s.user} nav={tone === "eleve" ? studentNav((await getT()).t, await worldsOpen()) : [
      { href: homeFor(s.user.roles), label: "Mon espace", exact: true },
      { href: "/compte", label: "Profil", exact: true },
      { href: "/compte/securite", label: "Sécurité" },
    ]}>
      {children}
    </AppShell>
  );
}
