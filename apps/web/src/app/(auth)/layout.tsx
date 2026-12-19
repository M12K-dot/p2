import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,36rem)]">
      <aside className="motif-ndop relative hidden flex-col justify-between p-10 text-white lg:flex">
        <Link href="/" className="w-fit rounded-2xl bg-white px-3 py-1.5 text-encre"><Logo /></Link>
        <blockquote className="max-w-md">
          <p className="font-display text-3xl font-bold leading-tight">« Comprendre avant d'aller vite. »</p>
          <p className="mt-3 text-ndop-100">Chaque réponse est vérifiée pas à pas : une réponse équivalente juste est toujours comptée juste.</p>
        </blockquote>
        <p className="font-mono text-sm text-ndop-200">ax² + bx + c = 0 · Δ = b² − 4ac</p>
      </aside>
      <main className="texture-craie flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="mb-8 w-fit lg:hidden"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
