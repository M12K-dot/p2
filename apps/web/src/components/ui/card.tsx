import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[var(--radius-card)] border border-trait bg-white p-5", className)} {...rest} />;
}

export function Stat({ label, value, hint, tone = "ndop" }: { label: string; value: ReactNode; hint?: string; tone?: "ndop" | "soleil" | "kola" | "laterite" }) {
  const tones = { ndop: "text-ndop-700", soleil: "text-soleil-700", kola: "text-kola-600", laterite: "text-laterite-600" };
  return (
    <div className="border-l-[3px] border-marge py-0.5 pl-3">
      <p className="text-sm text-encre-2">{label}</p>
      <p className={cn("font-display text-3xl leading-tight font-bold tabular-nums", tones[tone])}>{value}</p>
      {hint ? <p className="text-sm text-encre-3">{hint}</p> : null}
    </div>
  );
}

export function Alert({ tone = "info", title, children }: { tone?: "info" | "succes" | "attention" | "erreur"; title?: string; children: ReactNode }) {
  const tones = {
    info: "border-ndop-300 bg-ndop-50 text-ndop-700",
    succes: "border-kola-500 bg-kola-50 text-kola-700",
    attention: "border-soleil-500 bg-soleil-100 text-encre",
    erreur: "border-piment-500 bg-piment-50 text-piment-700",
  };
  return (
    <div role={tone === "erreur" ? "alert" : "status"} className={cn("rounded-xl border border-l-4 px-4 py-3", tones[tone])}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-0.5" : ""}>{children}</div>
    </div>
  );
}

export function Badge({ children, tone = "ndop" }: { children: ReactNode; tone?: "ndop" | "soleil" | "kola" | "laterite" | "gris" }) {
  const tones = {
    ndop: "bg-ndop-100 text-ndop-700", soleil: "bg-soleil-100 text-soleil-700", kola: "bg-kola-100 text-kola-700",
    laterite: "bg-laterite-100 text-laterite-700", gris: "bg-craie-2 text-encre-2",
  };
  return <span className={cn("inline-flex items-center rounded-[var(--radius-pill)] px-2 py-0.5 text-xs font-bold", tones[tone])}>{children}</span>;
}
