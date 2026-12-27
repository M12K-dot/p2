import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["ADMIN"] });
  return (
    <AppShell tone="admin" user={s.user} nav={[
      { href: "/admin", label: "Vue d'ensemble", exact: true },
      { href: "/admin/utilisateurs", label: "Utilisateurs" },
      { href: "/admin/etablissements", label: "Établissements" },
      { href: "/admin/contenu", label: "Chapitres" },
      { href: "/admin/programmes", label: "Programmes" },
      { href: "/admin/univers", label: "Univers" },
      { href: "/admin/commercial", label: "Commercial" },
      { href: "/admin/epreuves", label: "Réponses signalées" },
      { href: "/admin/journal", label: "Journal" },
      { href: "/compte/securite", label: "Sécurité" },
    ]}>
      {children}
    </AppShell>
  );
}
