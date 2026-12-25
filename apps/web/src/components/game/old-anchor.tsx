"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Anciens liens « /eleve/jeux#chapitre » : le repère n'arrive jamais au serveur, la page l'ouvre donc ici. */
export function OldAnchor({ pages }: { pages: Record<string, string> }) {
  const router = useRouter();
  useEffect(() => {
    const go = () => { const slug = decodeURIComponent(location.hash.slice(1)); if (Object.hasOwn(pages, slug)) router.replace(pages[slug]!); };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [pages, router]);
  return null;
}
