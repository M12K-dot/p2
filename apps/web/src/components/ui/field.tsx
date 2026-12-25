import { cn } from "@/lib/cn";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-encre-2">{label}</label>
      {children}
      {error ? <p className="text-sm text-piment-700" role="alert">{error}</p> : hint ? <p className="text-sm text-encre-3">{hint}</p> : null}
    </div>
  );
}

const control = "w-full h-12 rounded-xl border-2 border-encre-3/60 bg-white px-4 text-base text-encre placeholder:text-encre-3/70 transition-colors focus:border-ndop-500 focus:outline-none aria-[invalid=true]:border-piment-500";

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(control, "appearance-none bg-[length:12px] pr-10", className)} {...rest}>{children}</select>;
}
