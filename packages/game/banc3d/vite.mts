/**
 * Le banc rapide : plusieurs moments d'un mode en un seul passage. Entre deux images, la scène avance sans dessiner.
 *   banc3d/lance.sh vite.mts <univers> <mode> <dossier> [LxH] [niveau] <moment>…
 * moment : choix | vise:<point> | question:<point> | entree@0.5,1.2 | <faits>@<secondes,…> où <faits> est du JSON ou le nom d'un fait à chercher, `+RATE` pour ma réponse fausse.
 */
import { mkdirSync } from "node:fs"; import { E, UNIVERS, monteAuBanc, partie, taille } from "./outils.mts";
const [u = "academie", mode = "exorcisme", dir = "/tmp/banc3d/images", size = "390x844", niv = "haute", ...scen] = process.argv.slice(2), T = taille(size), haut = T[0] < T[1], pre = E.NOM ?? ""; mkdirSync(dir, { recursive: true });
for (const [q, x] of scen.entries()) {
  const p = partie(UNIVERS[u]?.code ?? u, mode, { N: E.N ? Number(E.N) : undefined, graine: Number(E.SEED ?? 7), court: E.COURT === "1" }); for (let i = 0; i < Number(E.MANCHES ?? 0); i++) if (p.manche().fin) break;
  const b = await monteAuBanc(u, mode, p.modele(true), T, niv as "haute", dir), r = (b.s as unknown as { r: { image: unknown } }).r, dessine = r.image, tic = async (s: number) => { const n = Math.max(1, Math.round(s * 30)); for (let i = 0; i < n; i++) { r.image = i < n - 5 ? () => {} : dessine; b.s.avance(1 / 30); for (let k = 0; k < 6; k++) await null; } }, nom = (k: number | string = "") => `${pre}${q}${k === "" ? "" : `-${k}`}`;
  if (x.startsWith("entree")) { void b.s.entree(); let t = 0; for (const [k, z] of x.split("@")[1]!.split(",").entries()) { await tic(Number(z) - t); t = Number(z); b.photo(nom(k)); } continue; }
  b.s.phase("choix"); await tic(1.5); if (x === "choix") { b.photo(nom()); continue; }
  if (x.startsWith("vise:")) { const at = Number(x.slice(5)); for (let i = 0; i < 24; i++) { const c = b.places()[at]!; b.s.vise({ x: c.x, y: c.y, force: Math.min(1, i / 20), x0: T[0] / 2, y0: T[1] * 0.8 }); await tic(1 / 30); } b.photo(nom()); continue; }
  const choix = E.CHOIX ? JSON.parse(E.CHOIX) : undefined; if (x.startsWith("question")) { b.s.set(p.modele(false, choix ?? { seal: Number(x.split(":")[1] ?? 0) })); b.s.cadre(haut ? 0.6 : 0, haut ? 0 : 0.4); b.s.phase("question"); await tic(1.8); b.photo(nom()); continue; }
  const [quoi = "", quand0 = ""] = x.split("@"), quand = quand0 === "face" ? "" : quand0, rate = quoi.endsWith("+RATE"), cle = quoi.replace("+RATE", ""); let avant = p.modele(false), faits: unknown[] = [], apres = avant, moi: unknown = null;
  if (cle.startsWith("[")) faits = JSON.parse(cle.replaceAll("§", "@")); else for (let i = 0; i < 40; i++) { avant = p.modele(false); const o = p.manche(rate ? 0 : 1, i ? undefined : choix, rate ? 0 : undefined); faits = o.faits; moi = o.moi; apres = p.modele(!o.fin); if (o.fin || (cle ? o.faits.some((f) => f.k === cle) : true)) break; }
  console.log(nom(), JSON.stringify(faits)); b.s.cadre(0, 0); b.s.set({ ...avant, pick: moi } as never); b.s.phase("recit"); await tic(0.3); let fini = false; void b.s.play(faits as never, apres as never).then(() => { fini = true; }); let t = 0; if (quand0 === "face") { const S = b.s as unknown as { face?: (...a: unknown[]) => Promise<void> }, f0 = S.face?.bind(S); let vu = 0; S.face = (...a) => { vu = 1; return f0!(...a); }; while (!fini && t < 20) { r.image = () => {}; b.s.avance(1 / 30); for (let k = 0; k < 6; k++) await null; t += 1 / 30; if (vu === 1) { await tic(0.5); b.photo(nom("face")); vu = 2; break; } } console.log(nom(), vu ? `face à ${t.toFixed(1)}` : "PAS DE FACE"); continue; } for (const [k, z] of quand.split(",").entries()) { await tic(Number(z) - t); t = Number(z); b.photo(nom(k)); } while (!fini && t < 30) { await tic(0.1); t += 0.1; } console.log(nom(), "finit à", t.toFixed(1));
}
process.exit(0);
