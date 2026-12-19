"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export type NavItem = { href: string; label: string; exact?: boolean };

export function NavLinks({ items, dark }: { items: NavItem[]; dark: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale" className="flex min-w-0 gap-1 overflow-x-auto">
      {items.map((it) => {
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors",
              dark ? (active ? "bg-white text-encre" : "text-white/80 hover:bg-white/10")
                   : (active ? "bg-ndop-700 text-white" : "text-encre-2 hover:bg-craie-2"))}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
