"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
/** Relit la page toutes les quelques secondes, tant que l'onglet est visible. */
export function Refresh({ every }: { every: number }) {
  const r = useRouter();
  useEffect(() => { const id = setInterval(() => { if (document.visibilityState === "visible") r.refresh(); }, every); return () => clearInterval(id); }, [r, every]);
  return null;
}
