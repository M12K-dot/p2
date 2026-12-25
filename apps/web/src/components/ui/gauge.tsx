import { cn } from "@/lib/cn";

/** Avancement lu sur une règle graduée : dix crans, un trait plein jusqu'où l'élève est arrivé. */
export function Gauge({ value, max, tone = "encre", className }: { value: number; max: number; tone?: "encre" | "craie" | "juste"; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 100;
  const c = { encre: ["border-encre-3", "bg-ndop-600", "text-encre-3"], craie: ["border-craie-blanche/70", "bg-craie-jaune", "text-craie-blanche/50"], juste: ["border-kola-600", "bg-kola-500", "text-encre-3"] }[tone];
  return (
    <span aria-hidden className={cn("relative block h-3 overflow-hidden rounded-[2px] border-[1.5px]", c[0], c[2], className)}
      style={{ backgroundImage: "repeating-linear-gradient(to right, transparent 0 calc(10% - 1px), currentColor calc(10% - 1px) 10%)" }}>
      <span className={cn("block h-full", c[1])} style={{ width: `${value > 0 ? Math.max(2, pct) : 0}%` }} />
    </span>
  );
}
