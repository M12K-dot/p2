/**
 * Combien dure chaque récit en 3D, manche par manche, sur des parties entières :
 *   banc3d/lance.sh durees.mts <univers> <mode> [fichier.json]
 * Le fichier garde les faits et les modèles : la version Classique peut raconter exactement les mêmes (dev/banc/durees.mts).
 */
import { writeFileSync } from "node:fs"; import { E, UNIVERS, monteAuBanc, partie } from "./outils.mts";
const [u = "furtive", mode = "la-cible", sortie] = process.argv.slice(2), manches: { faits: unknown; avant: unknown; apres: unknown; moi: unknown; s: number }[] = [];
for (const graine of [Number(E.SEED ?? 3)]) {
  const p = partie(UNIVERS[u]?.code ?? u, mode, { graine, semaine: graine % 4 }), b = await monteAuBanc(u, mode, p.modele(true), [200, 380], "legere", "/tmp"); let k = 0;
  for (let fin = false; !fin && k < 40; k++) {
    const avant = p.modele(false), o = p.manche(E.RATE === "1" ? 0 : k % 3 === 2 ? 0 : 1), apres = p.modele(!o.fin); fin = !!o.fin; b.s.set({ ...avant, pick: o.moi }); b.s.phase("recit"); await b.tic(0.1);
    let t = 0, fini = false; void b.s.play(o.faits, apres).then(() => { fini = true; }); while (!fini && t < 40) { await b.tic(0.1); t += 0.1; } manches.push({ faits: o.faits, avant: { ...avant, pick: o.moi }, apres, moi: o.moi, s: +t.toFixed(1) }); if (!fin) b.s.phase("choix");
  }
  b.s.detruit();
}
const s = manches.map((m) => m.s).sort((a, b) => a - b); if (sortie) writeFileSync(sortie, JSON.stringify(manches)); console.log(mode, "3D", "manches", s.length, "médiane", s[s.length >> 1], "plus longue", s.at(-1)); process.exit(0);
