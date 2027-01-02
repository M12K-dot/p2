/**
 * Rejoue dans la vraie scène 3D ce qu'un élève a reçu pendant une partie à deux contre le vrai serveur, l'autre élève étant en Classique.
 *   TRACES=/tmp/traces npx vitest run <univers>-deux-versions   (dans apps/web), puis   banc3d/lance.sh rejoue.mts <univers> <mode> /tmp/traces/<mode>.json
 * NUMERO=<n> : la n-ième ouverture de la scène dans cette partie (un changement de version la ferme puis la rouvre).
 */
import { readFileSync, writeFileSync } from "node:fs"; import { E, monteAuBanc } from "./outils.mts"; import { png } from "./gl.mjs"; void png; void writeFileSync;
type Pas = { set?: unknown; phase?: string; play?: unknown; puis?: unknown }; const [u = "furtive", mode = "la-cible", f = ""] = process.argv.slice(2), l = JSON.parse(readFileSync(f, "utf8")) as { m: unknown; suite: Pas[] }[], k = Number(E.NUMERO ?? 0), { m, suite } = l[k]!;
const erreurs: string[] = [], dit = console.error; console.error = (...x: unknown[]) => { const t = x.map(String).join(" "); if (!/extension|THREE\.WebGL/.test(t)) erreurs.push(t.slice(0, 200)); dit(...x); };
const b = await monteAuBanc(u, mode, m as never, [200, 380], "legere", "/tmp"); let recits = 0, long = 0, bloques = 0;
for (const p of suite) { if (p.set) b.s.set(p.set as never); else if (p.phase) { b.s.phase(p.phase as never); await b.tic(0.2); } else if (p.play) { let fini = false, t = 0; void b.s.play(p.play as never, p.puis as never).then(() => { fini = true; }); while (!fini && t < 30) { await b.tic(0.1); t += 0.1; } recits++; long = Math.max(long, t); if (!fini) bloques++; } }
await b.tic(1); if (E.PHOTO) b.photo(`${mode}-${k}`); b.s.detruit(); console.log(mode, "ouverture", k + 1, "sur", l.length, "récits", recits, "plus long", long.toFixed(1), "bloqués", bloques, "erreurs", erreurs.length, erreurs[0] ?? ""); process.exit(bloques || erreurs.length ? 1 : 0);
