/** Cherche des parties gagnées et perdues, pour en photographier la fin : banc3d/lance.sh graines.mts <univers> <mode> [combien]. Réglages : VARIANTE, N, COURT=1. */
import { E, UNIVERS, partie } from "./outils.mts";
const [u = "comptoir", mode = "", n = "24"] = process.argv.slice(2), l: string[] = [];
for (let g = 1; g <= Number(n); g++) for (const ok of [1, 0]) { const p = partie(UNIVERS[u]?.code ?? u, mode, { N: E.N ? Number(E.N) : undefined, graine: g, variante: E.VARIANTE, semaine: 1, court: E.COURT === "1" }); let k = 0, o = p.manche(ok); while (!o.fin && k < 60) { k++; o = p.manche(ok); } const r = o.fin?.results.find((x: { seat: number }) => x.seat === (p.modele(false).me ?? 0)); l.push(`${ok ? "juste" : "raté"} graine ${g} : ${k} manches puis la fin, ${r?.won ? "GAGNE" : "perd"} (${o.fin?.reason})`); }
console.log(l.join("\n")); process.exit(0);
