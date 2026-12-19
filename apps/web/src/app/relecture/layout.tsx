import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";

export default async function RelectureLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  return (
    <AppShell tone="enseignant" user={s.user} nav={[
      { href: "/relecture", label: "Chapitres", exact: true },
      { href: "/relecture/programmes", label: "Programmes" },
      { href: "/compte/securite", label: "Sécurité" },
    ]}>
      {children}
    </AppShell>
  );
}
