import "./atelier.css";
import Link from "next/link";
import { getA } from "@/i18n/atelier-server";
import type { Portal } from "@/server/univers/catalog";
import { Arrivee, Enseigne } from "./art";

/** L'affiche de L'Atelier sur la page des univers : les trois maîtres derrière leur comptoir. */
export async function AtelierPortail({ w, modes, enter }: { w: Portal; modes: string; enter: string }) {
  const { t } = await getA();
  return (
    <Link href="/univers/atelier-d-or" className="orfevre sertie group relative grid !min-h-0 sm:grid-cols-[1.1fr_1fr]">
      <span className="z-10 flex flex-col justify-end bg-white p-5 sm:p-8"><Enseigne wide={420} className="[&>svg]:max-h-44">{w.name}</Enseigne><span className="mt-4 block max-w-sm text-lg leading-snug font-bold">{t.tag}</span><span className="mt-1 block text-sm">{modes}. {t.ranks[w.rank]}.</span><span className="petale mt-5 self-start">{enter}</span></span>
      <span className="relative block h-56 overflow-hidden border-b-[3px] border-[var(--fil)] max-sm:order-first sm:h-auto sm:min-h-[22rem] sm:border-b-0 sm:border-l-[3px]"><span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"><Arrivee n={2} className="h-full w-full !object-[50%_38%]" /></span></span>
    </Link>
  );
}
