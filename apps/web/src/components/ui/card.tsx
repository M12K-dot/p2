import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[var(--radius-card)] border border-trait bg-white p-5 shadow-[var(--shadow-relief)]", className)} {...rest} />;
}

export function Stat({ label, value, hint, tone = "ndop" }: { label: string; value: ReactNode; hint?: string; tone?: "ndop" | "soleil" | "kola" | "laterite" }) {
  const tones = { ndop: "text-ndop-700", soleil: "text-soleil-700", kola: "text-kola-600", laterite: "text-laterite-600" };
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-encre-3 sm:tracking-[0.12em]">{label}</p>
      <p className={cn("mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl", tones[tone])}>{value}</p>
      {hint ? <p className="mt-1 text-sm text-encre-3">{hint}</p> : null}
    </Card>
  );
}

export function Alert({ tone = "info", title, children }: { tone?: "info" | "succes" | "attention" | "erreur"; title?: string; children: ReactNode }) {
  const tones = {
    info: "border-ndop-200 bg-ndop-50 text-ndop-800",
    succes: "border-kola-100 bg-kola-50 text-kola-700",
    attention: "border-soleil-300 bg-soleil-100 text-soleil-700",
    erreur: "border-piment-500/30 bg-piment-50 text-piment-700",
  };
  return (
    <div role={tone === "erreur" ? "alert" : "status"} className={cn("rounded-2xl border-2 px-4 py-3 text-[0.95rem]", tones[tone])}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-0.5" : ""}>{children}</div>
    </div>
  );
}

export function Badge({ children, tone = "ndop" }: { children: ReactNode; tone?: "ndop" | "soleil" | "kola" | "laterite" | "gris" }) {
  const tones = {
    ndop: "bg-ndop-100 text-ndop-800", soleil: "bg-soleil-100 text-soleil-700", kola: "bg-kola-100 text-kola-700",
    laterite: "bg-laterite-100 text-laterite-700", gris: "bg-craie-2 text-encre-2",
  };
  return <span className={cn("inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}
