import Link from "next/link";
import type { ReactNode } from "react";
import type { RoleCode } from "@p2/db";
import { Logo } from "./logo";
import { NavLinks, type NavItem } from "./nav-links";
import { logoutAction } from "@/app/actions/auth";
import { HOME_BY_ROLE } from "@/server/auth/session";
import { setLocaleAction } from "@/app/actions/locale";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/cn";

export async function AppShell({
  tone, nav, user, children,
}: {
  tone: "eleve" | "parent" | "enseignant" | "admin";
  nav: NavItem[];
  user: { displayName: string; roles: RoleCode[] };
  children: ReactNode;
}) {
  const header = {
    eleve: "motif-ndop text-white",
    parent: "bg-white border-b border-trait",
    enseignant: "bg-white border-b border-trait",
    admin: "bg-encre text-white",
  }[tone];
  const { locale, t } = await getT();
  const dark = tone === "eleve" || tone === "admin";
  const spaces = Array.from(new Set(user.roles.map((r) => HOME_BY_ROLE[r])));
  return (
    <div className="min-h-dvh">
      <header className={cn("sticky top-0 z-20", header)}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link href="/tableau-de-bord" className={cn("shrink-0 rounded-2xl px-2 py-1", dark && "bg-white text-encre")}><Logo /></Link>
          <NavLinks items={nav} dark={dark} />
          <div className="ml-auto flex items-center gap-3">
            <span className={cn("hidden text-sm sm:block", dark ? "text-white/80" : "text-encre-2")}>{user.displayName}</span>
            <form action={setLocaleAction}>
              <input type="hidden" name="locale" value={locale === "fr" ? "en" : "fr"} />
              <button aria-label={`${t.shell.language} : ${t.shell.switchTo}`} lang={locale === "fr" ? "en" : "fr"}
                className={cn("rounded-xl px-2.5 py-1.5 text-xs font-semibold", dark ? "text-white/80 hover:bg-white/10" : "text-encre-2 hover:bg-craie-2")}>
                {t.shell.switchTo}
              </button>
            </form>
            <form action={logoutAction}>
              <button className={cn("rounded-xl px-3 py-1.5 text-sm font-semibold", dark ? "bg-white/10 hover:bg-white/20" : "bg-craie-2 hover:bg-trait")}>
                {t.shell.logout}
              </button>
            </form>
          </div>
        </div>
        {spaces.length > 1 ? (
          <div className={cn("border-t", dark ? "border-white/10" : "border-trait")}>
            <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-1.5 text-xs">
              <span className={dark ? "text-white/60" : "text-encre-3"}>{t.shell.spaces}</span>
              {user.roles.filter((r, i, a) => a.findIndex((x) => HOME_BY_ROLE[x] === HOME_BY_ROLE[r]) === i).map((r) => (
                <Link key={r} href={HOME_BY_ROLE[r]} className="font-semibold underline-offset-2 hover:underline">{t.shell.roles[r]}</Link>
              ))}
            </div>
          </div>
        ) : null}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
