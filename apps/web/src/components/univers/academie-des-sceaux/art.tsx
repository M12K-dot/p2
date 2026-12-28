import type { CSSProperties, ReactNode } from "react";
import type { Look } from "@p2/pedagogy/client";
import { TEINTE_LOI, caseHaute, ciel, colline, cour, fromager, plateau, quartiers, sanctuaire, stade, terrain, ville } from "@p2/game/src/academie-des-sceaux/decor";
import { PAILLE, beteSvg, cloche, foret, lanterne, mannequin, pont, ruban, salle, tour } from "@p2/game/src/academie-des-sceaux/lieux";
import { ECOLE, directeur, eleve, eleveSvg } from "@p2/game/src/academie-des-sceaux/eleves";
import { fleau } from "@p2/game/src/academie-des-sceaux/fleaux";
import { colonie, domeSvg } from "@p2/game/src/academie-des-sceaux/colonies";
import { FLEUR, FORME, FOUDRE, GESTE, LOI, fleurSvg, glypheSvg, lignes, medaillon, objet, sceau, sceauSvg, traceSvg } from "@p2/game/src/academie-des-sceaux/signes";
import { LUMIERE, TEINTE as T, fill, lueur, pose, rond, svg, trait } from "@p2/game/src/academie-des-sceaux/trait";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />;
}
/** Remplit son cadre, quitte à rogner. */
export const plein = (s: string, x = "xMidYMid") => s.replace("<svg ", `<svg preserveAspectRatio="${x} slice" `);
export const Eleve = ({ look, vu = "face", team, className }: { look: Look; vu?: "face" | "dos"; team?: number; className?: string }) => <Art svg={eleveSvg(look, vu, team === undefined ? undefined : ECOLE[team as 0 | 1])} className={className} />;
export const Maitre = ({ className }: { className?: string }) => <Art svg={directeur} className={className} />;
export const Fleur = ({ on, className }: { on: boolean; className?: string }) => <Art svg={fleurSvg(on)} className={className} />;
export { ECOLE, FLEUR, FORME, FOUDRE, GESTE, LOI, LUMIERE, T, glypheSvg, lignes, medaillon, objet, sceauSvg, traceSvg };

/** Nom d'un mode ou d'un lieu, posé dans un titre large. */
export const Fleurs = ({ n, label, className }: { n: number; label: string; className?: string }) => <span className={cn("inline-flex items-center", className)}><span className="sr-only">{label}</span>{[1, 2, 3].map((k) => <Fleur key={k} on={n >= k} className="w-5" />)}</span>;

const S = 200, L = (hair: number, hairColor: number, skin: number, outfit: number, eyes = 0, mark = 0): Look => ({ hair, hairColor, skin, outfit, eyes, mark });
const seul = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
const foe = (o: Parameters<typeof fleau>[0], x: number, y: number, k: number) => pose(x, y, fleau(o), { s: k });
const who = (l: Look, x: number, y: number, k: number, vu: "face" | "dos" = "face", camp?: string) => pose(x, y, eleve(l, vu, camp), { s: k });
const coupe = (s: string, x: number, y: number, k = 1) => pose(x, y, seul(s), { s: k });
/** Une vue ronde par mode : ce qu'on voit par le portail. */
export const VUE: Record<string, string> = {
  exorcisme: svg(S, S, coupe(cour(S, S, 128, "orage"), 0, 0) + foe({ forme: "gueule", nature: 4, seed: 5 }, 43, 14, 0.48) + who(L(3, 2, 1, 2), 26, 122, 0.62, "dos") + who(L(5, 1, 0, 1), 100, 122, 0.62, "dos")),
  "tournoi-des-ecoles": svg(S, S, coupe(stade(S, S, 104, ECOLE), 0, 0) + who(L(0, 0, 3, 0, 0, 1), 6, 78, 0.92, "face", ECOLE[0]) + who(L(6, 4, 0, 0, 1, 3), 86, 78, 0.92, "face", ECOLE[1])),
  "missions-d-exorcisme": svg(S, S, coupe(ville(S, S), 0, 0) + [[0.4, 0.5, 2], [0.72, 0.68, 1], [0.3, 0.24, 0], [0.76, 0.3, 4]].map(([x, y, k]) => fill(rond(x! * S, y! * S, 25), LUMIERE[k!]!, 0.18) + pose(x! * S - 17, y! * S - 17, sceau(k!, { on: k === 2 }), { s: 0.285 })).join("")),
  "techniques-maudites": svg(S, S, `<rect width="${S}" height="${S}" fill="#2a1038"/>` + [96, 74, 52].map((r, i) => trait(rond(100, 96, r), T.orchidee, 1.4, 0.35 + i * 0.15)).join("") + pose(38, 34, lueur(GESTE["brule-vie"]!, T.orchidee, 4), { s: 1.24 }) + who(L(4, 3, 2, 1, 3, 2), 50, 112, 0.84)),
  "domaine-absolu": svg(S, S, coupe(terrain(S, S, 132, "unique", LOI.unique!), 0, 0) + who(L(5, 1, 1, 3, 1, 4), 45, 78, 0.92)),
  "combat-des-fleaux": svg(S, S, coupe(cour(S, S, 120, "nuit"), 0, 0) + foe({ forme: "ecran", nature: 4 }, 58, 8, 0.36) + foe({ forme: "ravaudeur", nature: 2 }, -14, 40, 0.42) + foe({ forme: "belier", nature: 1 }, 88, 44, 0.46) + who(L(1, 5, 1, 0), 66, 134, 0.56, "dos")),
  "reliques-maudites": svg(S, S, coupe(sanctuaire(S, S, 128), 0, 0) + ([["masque", 62, 30, 0.56], ["lampe", 16, 62, 0.44], ["coupe", 122, 62, 0.44]] as const).map(([k, x, y, z]) => pose(x, y, seul(objet(k, k === "lampe")), { s: z })).join("") + who(L(4, 0, 3, 1), 66, 126, 0.58, "dos")),
  "eclair-noir": svg(S, S, coupe(plateau(S, S, 118), 0, 0) + pose(28, -6, trait(FOUDRE, T.orchidee, 12, 0.35) + trait(FOUDRE, "#ff9ad0", 6) + fill(FOUDRE, "#0a0410"), { s: 1.46 }) + who(L(7, 1, 1, 4, 3, 2), 50, 88, 0.86)),
  transfiguration: svg(S, S, coupe(cour(S, S, 132, "nuit"), 0, 0) + foe({ forme: "protee", nature: 4 }, 41, 20, 0.5) + (["ranger", "ordonner", "calculer", "regler"] as const).map((f, i) => pose([12, 146, 4, 152][i]!, [44, 44, 104, 104][i]!, seul(medaillon(FORME[f]!, LUMIERE[i]!, true)), { s: 0.34 })).join("")),
  "la-nuit-des-breches": svg(S, S, coupe(quartiers(S * 1.7, S * 1.7, [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8]]), -70, -70) + trait("M34 62 62 84 78 66 104 98 122 74 168 104", T.orchidee, 16, 0.3) + fill("M34 62 62 78 80 56 106 86 122 62 168 104 124 88 106 114 78 82 60 96Z", "#0a0410") + trait("M34 62 62 78 80 56 106 86 122 62 168 104 124 88 106 114 78 82 60 96Z", "#ff9ad0", 2.6) + who(L(2, 3, 2, 0), 62, 122, 0.62, "dos")),
  "echange-entre-ecoles": svg(S, S, coupe(pont(S, S, 96, ECOLE), 0, 0) + trait("M44 118C76 140 124 128 158 94", T.abysse, 9, 0.6) + trait("M44 118C76 140 124 128 158 94", T.aube, 4) + pose(116, 44, eleve(L(6, 4, 0, 0, 1, 3), "face", ECOLE[1]), { s: 0.56 }) + coupe(lanterne(true, "#ff9ad0"), 74, 26, 0.44) + who(L(2, 1, 3, 1), -6, 84, 0.82, "dos", ECOLE[0]) + coupe(lanterne(true, "#7de3c8"), 92, 122, 0.52)),
  "entrainement-des-exorcistes": svg(S, S, coupe(salle(S, S, 122), 0, 0) + coupe(mannequin, 34, 14, 0.66) + [1, 3, 5].map((k) => { const [x, y] = PAILLE[k]!; return fill(rond(34 + x * 0.66, 14 + y * 0.66, 12), T.abysse, 0.85) + trait(rond(34 + x * 0.66, 14 + y * 0.66, 12), k === 1 ? T.corail : T.citron, 3); }).join("") + coupe(ruban, 62, 48, 0.42) + who(L(1, 2, 2, 3), 92, 104, 0.7, "dos")),
  "chasse-aux-fleaux": svg(S, S, coupe(foret(S, S, [[42, 46], [104, 40], [164, 54], [36, 108], [100, 104], [162, 118], [56, 166], [128, 172]], 29, 25, true), 0, 0) + trait("M44 48C62 40 84 38 102 42", T.aube, 3, 0.8) + coupe(beteSvg(1), 52, 44, 0.42) + pose(26, 30, trait("M22 20C30 40 32 60 26 84M44 12C52 36 54 60 48 90M66 12C74 36 76 60 70 88", "#ffd9a0", 8), { s: 0.3 }) + who(L(5, 0, 3, 2), 82, 122, 0.56, "dos")),
  "les-vingt-fragments": svg(S, S, coupe(tour(S, S, 130, false), 0, 0) + coupe(cloche(13), 44, 6, 0.56) + [0, 1, 2, 3, 4].map((k) => pose(6 + k * 38, 128 + [18, 4, 0, 4, 18][k]!, sceau(k, { on: k < 3 }), { s: 0.3 })).join("")),
  "la-loi-des-barrieres": svg(S, S, coupe(colonie("observatoire", S, S, 130), 0, 0) + pose(-6, 34, seul(domeSvg("marche")), { s: 0.78 }) + pose(112, 34, seul(domeSvg("racines")), { s: 0.78 }) + pose(40, 62, seul(domeSvg("toits", { ici: true })), { s: 1 }) + who(L(3, 1, 2, 4), 34, 128, 0.58, "dos") + who(L(6, 0, 1, 2), 96, 128, 0.58, "dos")),
};
/** Ce qu'on rapporte d'un mode gagné. */
const RELIQUE: Record<string, readonly [string, string]> = {
  exorcisme: ["M12 46C28 66 72 66 88 46M26 58 20 70M42 63 39 77M58 63 61 77M74 58 80 70", LUMIERE[4]], "tournoi-des-ecoles": ["M24 14V90M24 18H80L68 36 80 54H24M34 28H58M34 42H52", T.citron], "missions-d-exorcisme": ["M36 34C36 10 64 10 64 34M28 34H72L66 82H34ZM50 46C58 56 58 68 50 70 42 68 42 56 50 46Z", LUMIERE[1]],
  "techniques-maudites": ["M34 88C30 70 18 60 18 48 24 44 30 50 34 56V24C34 16 44 16 44 24V46M44 22C44 12 54 12 54 22V46M54 24C54 16 64 16 64 26V50M64 34C64 26 74 28 74 36V60C74 74 68 80 66 88", T.orchidee], "domaine-absolu": ["M24 90V34C24 6 76 6 76 34V90ZM38 38C44 34 56 42 62 38M38 54C44 50 56 58 62 54M38 70C44 66 50 72 56 70", LUMIERE[3]], "combat-des-fleaux": ["M20 84C60 84 86 62 82 34 79 16 56 14 54 32 53 44 68 46 68 36M30 80 28 68M46 76 42 64M60 67 53 57M71 53 62 47", LUMIERE[0]],
  "reliques-maudites": ["M50 18A32 32 0 1 1 49.900 18ZM36 40C40 30 48 28 54 30M50 6V12M88 50H94M6 50H12", LUMIERE[0]], "eclair-noir": [FOUDRE, "#ff9ad0"], transfiguration: ["M24 22C36 10 64 10 76 22 80 54 68 84 50 90 32 84 20 54 24 22ZM34 44H44M56 44H66M40 68H60", T.porcelaine], "la-nuit-des-breches": ["M84 12 26 74M84 12C92 14 88 22 80 22L30 78M26 74C14 78 12 92 30 88S60 74 72 86", T.citron],
  "echange-entre-ecoles": ["M10 34C34 20 40 66 62 66 84 66 84 34 62 34 40 34 34 80 10 66M62 34H90M62 66H90", T.aube], "entrainement-des-exorcistes": ["M50 34C20 8 8 46 50 42 92 46 80 8 50 34M46 42 28 90M54 42 74 88", T.corail], "chasse-aux-fleaux": ["M24 26C32 44 34 62 28 84M44 16C52 38 54 60 48 88M64 16C72 38 74 60 68 86M82 28C88 46 88 62 84 78", "#b9e88a"], "les-vingt-fragments": ["M44 14C44 8 56 8 56 14M50 18C76 22 74 56 86 76H14C26 56 24 22 50 18ZM44 84C44 92 56 92 56 84M30 48 46 56 40 70M62 30 56 46 72 54", T.citron],
  "la-loi-des-barrieres": ["M14 62C14 14 86 14 86 62ZM30 62C30 34 40 24 50 24 60 24 70 34 70 62M50 26V92M50 78H64M50 90H60", T.citron],
  // les titres d'une campagne de La Loi des Barrières
  "barrieres-premier-pas": ["M14 78C14 30 30 14 50 14S86 30 86 78ZM42 78V52C42 40 58 40 58 52V78M30 92H70", LUMIERE[0]], "barrieres-maitre-de-colonie": ["M16 70C16 34 32 20 50 20S84 34 84 70ZM50 20V4L68 10 50 16M34 70C34 46 42 30 50 20 58 30 66 46 66 70M12 82H88", LUMIERE[1]], "barrieres-plume-de-la-loi": ["M80 12C50 14 28 36 26 66L22 90M80 12C82 42 60 62 30 60M26 66 58 34M44 88H82", "#fff3a0"],
  "barrieres-bras-droit": ["M10 62 30 42 46 50 60 36M90 62 70 42 54 50M30 42 24 34M70 42 76 34M34 66 46 76 54 76 66 66M22 74 38 88H62L78 74", LUMIERE[2]], "barrieres-insaisissable": ["M50 10C30 10 26 28 32 40 18 48 16 70 24 88L36 76 44 90 50 78 56 90 64 76 76 88C84 70 82 48 68 40 74 28 70 10 50 10ZM42 30H44M56 30H58", LUMIERE[4]], "barrieres-vainqueur-du-roi": ["M20 34 32 50 50 24 68 50 80 34 74 66H26ZM26 76H74M34 90 66 90M50 6V14", T.orchidee],
};
export const relique = (k: string) => { const r = RELIQUE[k]; return medaillon(r?.[0] ?? "", r?.[1] ?? T.aube, true); };

/** Les arcs d'un portail : trois segments, allumés avec les étoiles. */
export const arcs = (n: number, c: string = T.citron) => svg(S, S, [0, 1, 2].map((k) => { const a = (-90 + k * 120 + 8) * (Math.PI / 180), b = (-90 + (k + 1) * 120 - 8) * (Math.PI / 180), p = (t: number, r: number) => `${(100 + Math.cos(t) * r).toFixed(1)} ${(100 + Math.sin(t) * r).toFixed(1)}`, d = `M${p(a, 93)}A93 93 0 0 1 ${p(b, 93)}`; return n > k ? lueur(d, c, 3) : trait(d, T.brume, 1.6, 0.6); }).join("") + trait(rond(100, 100, 85), T.aube, 1.4, 0.8));
export function Portail({ mode, stars, children, className }: { mode: string; stars: number; children?: ReactNode; className?: string }) {
  return <span className={cn("oeil", className)}><Art svg={VUE[mode] ?? sceauSvg(0)} className="vue" /><Art svg={arcs(stars)} className="arcs" />{children}</span>;
}

/** Le paysage d'accueil : la concession au crépuscule, le grand fromager, la brume entre les collines. */
export const paysage = (w: number, h: number) => { const sol = h * 0.76, u = h * 0.3; return svg(w, h, ciel(w, h, sol, "soir") + colline(w, sol, h * 0.3, h, "#2b6d66", 3) + colline(w, sol + 6, h * 0.17, h, "#1d5a55", 8) + caseHaute(w * 0.6, sol + 8, u * 0.62, { c: "#143f3e" }) + caseHaute(w * 0.71, sol + 12, u * 0.92, { c: "#0f3433" }) + caseHaute(w * 0.84, sol + 9, u * 0.7, { c: "#143f3e" }) + fromager(w * 0.17, sol + 26, h * 0.62, "#0a2a2b") + colline(w, sol + 22, h * 0.05, h, "#0b2a2c", 11, "#2c7a72") + `<rect y="${sol + 18}" width="${w}" height="${h}" fill="#061a1d" opacity="0"/>`); };
/** La roue : cinq sceaux, et la flèche de celui qui l'emporte. */
export const roue = svg(300, 300, Array.from({ length: 5 }, (_, k) => { const at = (i: number, r: number, off = 0) => { const a = (-90 + i * 72 + off) * (Math.PI / 180); return [150 + Math.cos(a) * r, 150 + Math.sin(a) * r] as const; }, [x, y] = at(k, 108), [ax, ay] = at(k, 108, 25), [bx, by] = at(k, 108, 45), [cx, cy] = at(k, 101, 41), [dx, dy] = at(k, 116, 41); return trait(`M${ax.toFixed(1)} ${ay.toFixed(1)}A108 108 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}M${cx.toFixed(1)} ${cy.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}L${dx.toFixed(1)} ${dy.toFixed(1)}`, LUMIERE[k]!, 3) + pose(x - 36, y - 36, sceau(k, { on: true }), { s: 0.6 }); }).join(""));

/** Les quatre images de l'histoire. */
export function histoire(i: number, look: Look): string {
  const w = 420, h = 320;
  if (i === 0) return paysage(w, h);
  if (i === 1) return svg(w, h, seul(cour(w, h, 214, "orage")) + foe({ forme: "echasse", nature: null, seed: 4 }, -10, 60, 0.7) + foe({ forme: "bosse", nature: null, seed: 8 }, 246, 78, 0.66) + foe({ forme: "gueule", nature: 1, seed: 2 }, 112, 40, 0.86));
  if (i === 2) return svg(w, h, `<rect width="${w}" height="${h}" fill="${T.nuit}"/>` + [230, 186, 142].map((r) => trait(rond(210, 160, r), T.brume, 1, 0.25)).join("") + pose(75, 25, seul(roue), { s: 0.9 }));
  return svg(w, h, seul(cour(w, h, 200, "soir")) + pose(262, 42, seul(directeur), { s: 0.92 }) + trait(rond(140, 292, 122, 26), T.citron, 3, 0.9) + who(look, 42, 96, 1.62));
}
export { TEINTE_LOI, colline, svg as cadre };
