import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primaire" | "soleil" | "contour" | "discret" | "contour-nuit" | "discret-nuit" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primaire: "bg-ndop-700 text-white hover:bg-ndop-600 active:bg-encre",
  soleil: "bg-craie-jaune text-encre hover:bg-soleil-300 active:bg-white",
  contour: "border-2 border-ndop-700 bg-white text-ndop-700 hover:bg-ndop-50",
  discret: "text-ndop-700 underline decoration-2 underline-offset-4 hover:bg-ndop-50",
  // sur le tableau : une classe ajoutée ne remplace pas le fond d'une variante, il faut la sienne
  "contour-nuit": "border-2 border-craie-blanche/60 text-craie-blanche hover:border-craie-blanche hover:bg-white/10",
  "discret-nuit": "text-white hover:bg-white/10",
  danger: "bg-piment-500 text-white hover:bg-piment-700",
};
const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3 py-1 text-sm rounded-xl",
  md: "min-h-11 px-5 py-1.5 rounded-xl",
  lg: "min-h-13 px-6 py-2 text-lg rounded-xl",
};

export const buttonClass = (variant: Variant = "primaire", size: Size = "md", extra?: string) =>
  cn(
    "inline-flex items-center justify-center gap-2 font-bold leading-tight transition-colors duration-150 disabled:opacity-60 disabled:pointer-events-none select-none",
    variants[variant], sizes[size], extra,
  );

export function Button({ variant, size, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}
