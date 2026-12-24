import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";
import { getT } from "@/i18n/server";
import { OfflineSync } from "@/components/learning/offline-sync";

export default async function EleveLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { t } = await getT();
  return (
    <AppShell tone="eleve" user={s.user} nav={[{ href: "/eleve", label: t.studentNav.home, exact: true }, { href: "/eleve/jeux", label: t.studentNav.games }, { href: "/eleve/classes", label: t.studentNav.classes }, { href: "/eleve/recompenses", label: t.studentNav.rewards }, { href: "/eleve/classement", label: t.studentNav.leaderboard }, { href: "/eleve/famille", label: t.studentNav.family }, { href: "/compte", label: t.studentNav.account }]}>
      <OfflineSync userId={s.user.id} />
      {children}
    </AppShell>
  );
}
