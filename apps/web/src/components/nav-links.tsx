"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";

/** `menu` : lien secondaire, rangé dans le menu du compte plutôt que dans la barre. */
export type NavItem = { href: string; label: string; exact?: boolean; icon?: IconName; menu?: boolean };

const isActive = (path: string, it: NavItem) => (it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/"));
/** Pendant une partie, la barre du bas s'efface : l'écran est au jeu. */
const inGame = (path: string) => path.startsWith("/eleve/partie/") || /^\/eleve\/tournoi\/[0-9a-f-]{36}$/.test(path);

/** Barre du haut : en ligne sur ordinateur ; sur téléphone, une rangée qui défile (espaces sans onglets en bas). */
export function NavLinks({ items, dark, className }: { items: NavItem[]; dark: boolean; className?: string }) {
  const path = usePathname(), t = useT().shell;
  const row = useRef<HTMLElement>(null);
  // l'onglet courant reste visible quand la rangée défile
  useEffect(() => { row.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [path]);
  return (
    <nav ref={row} aria-label={t.nav} className={cn("sans-barre flex min-w-0 gap-1 overflow-x-auto", className)}>
      {items.map((it) => {
        const active = isActive(path, it);
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
            className={cn("inline-flex items-center gap-1.5 whitespace-nowrap border-b-3 px-2.5 py-2.5 text-[0.95rem] font-bold transition-colors",
              dark ? (active ? "border-craie-jaune text-white" : "border-transparent text-craie-blanche/85 hover:text-white")
                   : (active ? "border-marge text-encre" : "border-transparent text-encre-2 hover:text-ndop-700"))}>
            {it.icon ? <Icon name={it.icon} size={19} /> : null}{it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Onglets du bas, sur téléphone : quatre destinations et le menu. */
export function TabBar({ items, children }: { items: NavItem[]; children: ReactNode }) {
  const path = usePathname(), t = useT().shell;
  if (inGame(path)) return null;
  return (
    <nav aria-label={t.nav} className="fixed inset-x-0 bottom-0 z-30 border-t border-trait bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((it) => {
          const active = isActive(path, it);
          return (
            <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
              className={cn("-mt-px flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 border-t-3 text-[0.7rem] font-bold", active ? "border-marge text-ndop-700" : "border-transparent text-encre-2")}>
              {it.icon ? <Icon name={it.icon} size={25} /> : null}
              <span className="max-w-full truncate px-0.5">{it.label}</span>
            </Link>
          );
        })}
        {children}
      </div>
    </nav>
  );
}

/** Menu déroulant : fonctionne sans JavaScript, se ferme au changement de page, à l'extérieur et avec Échap. */
export function Menu({ trigger, triggerClass, label, up = false, children }: { trigger: ReactNode; triggerClass: string; label: string; up?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null), path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const away = (e: Event) => { const d = ref.current; if (d?.open && !d.contains(e.target as Node)) d.open = false; };
    const esc = (e: KeyboardEvent) => { const d = ref.current; if (e.key === "Escape" && d?.open) { d.open = false; d.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, []);
  return (
    <details ref={ref} className="group relative">
      <summary aria-label={label} className={cn("cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden", triggerClass)}>{trigger}</summary>
      <div className={cn("absolute right-0 z-40 w-64 max-w-[calc(100vw-1.500rem)] rounded-2xl border border-trait bg-white p-2 text-encre shadow-[var(--shadow-flottant)]", up ? "bottom-[calc(100%+0.500rem)] mr-2" : "top-[calc(100%+0.500rem)]")}>{children}</div>
    </details>
  );
}
