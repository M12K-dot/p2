import Link from "next/link";
import type { ReactNode } from "react";
import { Board } from "@/components/figures/board";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,36rem)]">
      <aside className="tableau relative hidden flex-col justify-between p-10 lg:flex">
        <Link href="/" className="w-fit"><Logo craie className="text-4xl" /></Link>
        <Board name="parabole" className="w-full max-w-sm" />
        <blockquote className="max-w-md">
          <p className="font-display text-3xl font-bold leading-tight">« Comprendre avant d'aller vite. »</p>
          <p className="mt-3 text-craie-blanche/85">Chaque réponse est vérifiée pas à pas : une réponse équivalente juste est toujours comptée juste.</p>
        </blockquote>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="mb-8 w-fit lg:hidden"><Logo className="text-4xl" /></Link>
        <div className="mx-auto my-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
