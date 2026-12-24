import Link from "next/link";
import type { ReactNode } from "react";
import type { RoleCode } from "@p2/db";
import { Logo } from "./logo";
import { Icon } from "./icons";
import { Menu, NavLinks, TabBar, type NavItem } from "./nav-links";
import { logoutAction } from "@/app/actions/auth";
import { HOME_BY_ROLE } from "@/server/auth/session";
import { setLocaleAction } from "@/app/actions/locale";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/cn";

const row = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[0.950rem] font-semibold hover:bg-craie-2";

export async function AppShell({
  tone, nav, user, children,
}: {
  tone: "eleve" | "parent" | "enseignant" | "admin";
  nav: NavItem[];
  user: { displayName: string; roles: RoleCode[] };
  children: ReactNode;
}) {
  const header = {
    eleve: "bg-ndop-800 text-white",
    parent: "bg-white border-b border-trait",
    enseignant: "bg-white border-b border-trait",
    admin: "bg-encre text-white",
  }[tone];
  const { locale, t } = await getT();
  const dark = tone === "eleve" || tone === "admin";
  const spaces = user.roles.filter((r, i, a) => a.findIndex((x) => HOME_BY_ROLE[x] === HOME_BY_ROLE[r]) === i);
  const main = nav.filter((n) => !n.menu), more = nav.filter((n) => n.menu);
  // les onglets du bas : quatre destinations au plus ; le reste passe dans le menu
  const tabs = tone === "eleve" ? main.slice(0, 4) : [], beyond = tone === "eleve" ? main.slice(4) : [];

  const menu = (extra: NavItem[]) => (
    <>
      <p className="truncate px-3 pt-1.5 pb-2 text-sm text-encre-3">{user.displayName}</p>
      {[...extra, ...more].map((it) => <Link key={it.href} href={it.href} className={row}>{it.icon ? <span className="text-ndop-600"><Icon name={it.icon} /></span> : null}{it.label}</Link>)}
      {spaces.length > 1 ? (
        <div className="my-1 border-t border-trait pt-1">
          <p className="px-3 py-1 text-xs font-semibold text-encre-3">{t.shell.spaces}</p>
          {spaces.map((r) => <Link key={r} href={HOME_BY_ROLE[r]} className={cn(row, "py-2")}>{t.shell.roles[r]}</Link>)}
        </div>
      ) : null}
      <div className="mt-1 border-t border-trait pt-1">
        <form action={setLocaleAction}>
          <input type="hidden" name="locale" value={locale === "fr" ? "en" : "fr"} />
          <button aria-label={`${t.shell.language} : ${t.shell.switchTo}`} lang={locale === "fr" ? "en" : "fr"} className={row}><span className="text-ndop-600"><Icon name="langue" /></span>{t.shell.switchTo}</button>
        </form>
        <form action={logoutAction}><button className={cn(row, "text-piment-700")}><Icon name="sortie" />{t.shell.logout}</button></form>
      </div>
    </>
  );

  return (
    <div className={cn("min-h-dvh", tabs.length > 0 && "max-md:pb-[calc(4rem+env(safe-area-inset-bottom))]")}>
      <header className={cn("sticky top-0 z-20", header)}>
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 md:h-16">
          <Link href="/tableau-de-bord" className={cn("shrink-0 rounded-2xl px-2 py-0.5 md:py-1", dark && "bg-white text-encre")}><Logo /></Link>
          <NavLinks items={main} dark={dark} className="hidden md:flex" />
          <div className={cn("ml-auto", tabs.length > 0 && "max-md:hidden")}>
            <Menu label={t.shell.menu} triggerClass={cn("flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold", dark ? "bg-white/10 hover:bg-white/20" : "bg-craie-2 hover:bg-trait")}
              trigger={<><Icon name="compte" size={20} /><span className="max-w-32 truncate max-lg:hidden">{user.displayName}</span></>}>{menu([])}</Menu>
          </div>
        </div>
        {tabs.length ? <div aria-hidden className="lisiere h-1.5" /> : (
          <div className={cn("border-t md:hidden", dark ? "border-white/10" : "border-trait")}><NavLinks items={main} dark={dark} className="px-3 py-1.5" /></div>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:py-8">{children}</main>
      {tabs.length ? (
        <TabBar items={tabs}>
          <Menu up label={t.shell.menu} triggerClass="flex h-16 flex-col items-center justify-center gap-0.5 text-[0.650rem] font-semibold tracking-tight text-encre-3 group-open:text-ndop-700"
            trigger={<><span className="grid h-7 w-12 place-items-center"><Icon name="plus" /></span>{t.shell.more}</>}>{menu(beyond)}</Menu>
        </TabBar>
      ) : null}
    </div>
  );
}
