import { artisanSvg, clientSvg, type Look } from "@p2/game/src/atelier-d-or/gens";
import { titre } from "@p2/game/src/atelier-d-or/lettres";
import { POINCON, POINCON_VIDE, carreauSvg, pieceSvg, voeuSvg } from "@p2/game/src/atelier-d-or/objets";
import { cn } from "@/lib/cn";

/** Les dessins de L'Atelier, tous faits maison. Muets pour un lecteur d'écran : ce qui compte est toujours écrit à côté. */
export const Art = ({ svg, className }: { svg: string; className?: string }) => <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} dangerouslySetInnerHTML={{ __html: svg }} />;
/** Un nom en lettres d'émail. Le texte reste lisible par tous ; le dessin ne fait que l'habiller. */
export function Enseigne({ children, wide = 560, className }: { children: string; /** Largeur d'une ligne, en unités de lettre. */ wide?: number; className?: string }) {
  return <><span className="sr-only">{children}</span><Art svg={titre(children, { w: wide })} className={cn("[&>svg]:!w-auto [&>svg]:max-w-full", className)} /></>;
}
const DOSSIER = "/icones/atelier-d-or"; // hors du contrôle de session : de simples images
// eslint-disable-next-line @next/next/no-img-element
export const Vue = ({ mode, className }: { mode: string; className?: string }) => <span className={cn("sertie block", className)}><img src={`${DOSSIER}/${mode}.svg`} alt="" width={320} height={200} loading="lazy" decoding="async" /></span>;
// eslint-disable-next-line @next/next/no-img-element
export const Arrivee = ({ n, className }: { n: number; className?: string }) => <img src={`${DOSSIER}/arrivee-${n}.svg`} alt="" width={760} height={760} decoding="async" className={cn("block object-cover object-top", className)} />;
export const Artisan = ({ look, humeur, className }: { look: Look; humeur?: "joie" | "moue"; className?: string }) => <Art svg={artisanSvg(look, { humeur })} className={className} />;
export const Client = ({ i, humeur, className }: { i: number; humeur?: "joie" | "moue"; className?: string }) => <Art svg={clientSvg(i, humeur)} className={className} />;
export const Poincon = ({ on, className }: { on: boolean; className?: string }) => <Art svg={on ? POINCON : POINCON_VIDE} className={className} />;
export const Piece = ({ t, g, fele, className }: { t: number; g: number; fele?: boolean; className?: string }) => <Art svg={pieceSvg(t, g, fele)} className={className} />;
export const Carreau = ({ t, g, className }: { t: number; g: number; className?: string }) => <Art svg={carreauSvg(t, g)} className={className} />;
export const Voeu = ({ k, n, className }: { k: string; n: number; className?: string }) => <Art svg={voeuSvg(k, n)} className={className} />;
/** Des points à la place d'un nombre : éclats, doses, tailles. */
export const Points = ({ n, sur, c = "var(--safran)" }: { n: number; sur?: number; c?: string }) => <span aria-hidden className="inline-flex gap-0.5">{Array.from({ length: sur ?? n }, (_, i) => <i key={i} className="block size-3 rounded-full border-2 border-[var(--bord)]" style={{ background: i < n ? c : "#fff" }} />)}</span>;
