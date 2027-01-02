import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { studentNav } from "@/components/student-nav";
import { requireUser } from "@/server/auth/session";
import { getT } from "@/i18n/server";
import { worldsOpen } from "@/server/univers/catalog";
import { OfflineSync } from "@/components/learning/offline-sync";

export default async function EleveLayout({ children }: { children: ReactNode }) {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { t } = await getT();
  return (
    <AppShell tone="eleve" user={s.user} nav={studentNav(t, await worldsOpen())}>
      <OfflineSync userId={s.user.id} />
      {children}
    </AppShell>
  );
}
