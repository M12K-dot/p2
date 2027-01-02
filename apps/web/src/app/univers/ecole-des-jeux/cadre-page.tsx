import Link from "next/link";
import type { ReactNode } from "react";
import { SonsReglage } from "@/components/univers/ecole-des-jeux/ambiance";
import { getE } from "@/i18n/ecole-server";

/** Le haut des pages du bureau : classement, registre, vitrine. */
export async function Bureau({ titre, intro, children }: { titre: string; intro?: string; children: ReactNode }) {
  const { t } = await getE();
  return <main className="mx-auto max-w-4xl px-4 pt-2 pb-16"><div className="flex items-center"><Link href="/univers/ecole-des-jeux" className="lien">{t.name}</Link><span className="ml-auto"><SonsReglage /></span></div><h1 className="mt-5 text-4xl sm:text-5xl">{titre}</h1>{intro ? <p className="mt-3 max-w-prose leading-snug">{intro}</p> : null}{children}</main>;
}
