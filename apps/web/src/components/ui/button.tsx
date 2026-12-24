import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primaire" | "soleil" | "contour" | "discret" | "contour-nuit" | "discret-nuit" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primaire: "bg-ndop-700 text-white hover:bg-ndop-600 shadow-[0_4px_0_0_var(--color-ndop-900)] active:translate-y-[2px] active:shadow-[0_2px_0_0_var(--color-ndop-900)]",
  soleil: "bg-soleil-400 text-encre hover:bg-soleil-300 shadow-[0_4px_0_0_var(--color-soleil-700)] active:translate-y-[2px] active:shadow-[0_2px_0_0_var(--color-soleil-700)]",
  contour: "border-2 border-encre/15 bg-white text-encre hover:border-ndop-400",
  discret: "text-ndop-700 hover:bg-ndop-50",
  // sur fond indigo : une classe ajoutée ne remplace pas le fond d'une variante, il faut la sienne
  "contour-nuit": "border-2 border-white/30 text-white hover:border-white",
  "discret-nuit": "text-white hover:bg-white/10",
  danger: "bg-piment-500 text-white hover:bg-piment-700",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm rounded-xl",
  md: "h-11 px-5 text-[0.95rem] rounded-2xl",
  lg: "h-14 px-7 text-lg rounded-2xl",
};

export const buttonClass = (variant: Variant = "primaire", size: Size = "md", extra?: string) =>
  cn(
    "inline-flex items-center justify-center gap-2 font-semibold transition-[transform,background-color,box-shadow] duration-150 disabled:opacity-60 disabled:pointer-events-none select-none",
    variants[variant], sizes[size], extra,
  );

export function Button({ variant, size, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}
