import type { Look } from "@p2/pedagogy/client";
import { figure, habitant } from "@p2/game/src/cites-libres/gens";
import { VUES, archipel, cover, histoire, tampon } from "@p2/game/src/cites-libres/vues";
import { Art } from "./dessin";
import { Blason, Signe, TEINTE } from "./signes";

export const Joueur = ({ look, camp, metier, className }: { look: Look; camp?: number | undefined; metier?: number | null; className?: string }) => <Art svg={habitant(look, { haut: 168, ...(camp === undefined ? {} : { camp }), metier: metier ?? null })} className={className} />;
export const Figure = ({ n, className }: { n: number; className?: string }) => <Art svg={figure(n, 90)} className={className} />;
export const Etoile = ({ on, className }: { on: boolean; className?: string }) => <Signe n="etoile" c={on ? "#e39a1a" : "#cdbccb"} className={className ?? "w-7"} />;
export { Art, Blason, Signe, TEINTE, VUES, archipel, cover, histoire, tampon };
