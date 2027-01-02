import { Color, Group, Mesh, MeshBasicMaterial, PMREMGenerator, PlaneGeometry, Scene, SpotLight, Vector3, type WebGLRenderTarget, type WebGLRenderer } from "three";
import { faisceau, poussiere } from "./effets";
import type { Pieces } from "./lire";
import { matiere, peint, type Commun, type Peintures } from "./matiere";
import { REFLETE, type Rendu } from "./rendu";

/** La lampe principale d'un lieu : la seule qui fasse de vraies ombres. L'atelier l'écrit dans le fichier du décor. */
export type PlanLampe = { p: [number, number, number]; vers: [number, number, number]; c: [number, number, number]; force: number; angle: number; doux: number };
/** Carte de lumière : une plaque brillante que le métal et le vernis renvoient. Couleur, force, place, largeur, hauteur. */
export type Carte = [couleur: number, force: number, p: [number, number, number], l: number, h: number];
export type Rai = { de: [number, number, number]; a: [number, number, number]; r0: number; r1: number; c: [number, number, number]; force: number };
export type PlanLieu = {
  /** Nuanceurs peints une fois au chargement : sol (qui se répète), mur, et une troisième surface libre. */ sol: string; /** Côté du motif du sol, en mètres. */ pasSol?: number; mur?: string; /** Largeur et hauteur du mur peint, en mètres. */ tailleMur?: [number, number]; toile?: string; tailleToile?: [number, number]; /** Son centre, en mètres. */ origineToile?: [number, number, number];
  /** GLSL ajouté sur le sol (marquages, flaques). Lit `vLoc`, `dt_g`, `q` ; écrit `base`, `rough`. */ trace?: string; /** Force du miroir au sol (1 par défaut). */ miroir?: number; /** Nom court du lieu : deux lieux n'ont jamais le même programme. */ nom: string;
  /** Cône visible de la lampe ; 0 : aucun. */ cone?: number; rais?: Rai[]; /** Poussière en suspension : sa boîte et sa teinte. */ poussiere?: { boite: [[number, number, number], [number, number, number]]; c: number }; /** Étendue de la carte d'ombre. */ ombre?: [pres: number, loin: number];
};
export type Lieu = { groupe: Group; /** La lampe aux vraies ombres. */ lampe: SpotLight; cone: Mesh | null; lueurCone: Color; /** Teinte de toute la lumière cuite : on assombrit ou on rougit la salle d'un coup. */ teinte: Color; plan: PlanLampe; detruit(): void };

/** Monte un décor sorti de l'atelier : lumière cuite sur les sommets, sol qui reflète, une lampe en vraies ombres, rais et poussière. */
export function monteLieu(r: Rendu, scene: Scene, c: Commun, p: Pieces, temps: { value: number }, o: PlanLieu): Lieu {
  const gl = r.gl, q = r.r, petit = q.niveau === "legere", texs: WebGLRenderTarget[] = [peint(gl, petit ? 512 : 1024, petit ? 512 : 1024, o.sol)], g = new Group(), teinte = new Color(1, 1, 1);
  const grand = (f: string, [l, h]: [number, number]) => { const k = petit ? 1024 : 2048, x = l >= h ? [k, Math.max(256, 2 ** Math.round(Math.log2((k * h) / l)))] : [Math.max(256, 2 ** Math.round(Math.log2((k * l) / h))), k], t = peint(gl, x[0]!, x[1]!, f, { repete: false }); texs.push(t); return t.texture; };
  const mur = o.mur ? grand(o.mur, o.tailleMur ?? [16, 8]) : null, toile = o.toile ? grand(o.toile, o.tailleToile ?? [4, 4]) : null, d: Peintures = { sol: { value: texs[0]!.texture }, mur: { value: mur }, toile: { value: toile }, teinte: { value: teinte }, pasSol: o.pasSol ?? 8, tailleMur: o.tailleMur ?? [16, 8], tailleToile: o.tailleToile ?? [4, 4], origineToile: o.origineToile, trace: o.trace, miroir: o.miroir, nom: o.nom };
  const m = matiere(c, { fin: q.fin, decor: d }), ms = q.reflet ? matiere(c, { fin: q.fin, decor: { ...d, reflet: { image: r.reflet, actif: r.refletOn, ecran: r.ecran } } }) : m;
  for (const [n, geo] of Object.entries(p.geo)) { const x = new Mesh(geo, n === "sol" ? ms : m); x.receiveShadow = true; x.castShadow = false; if (n !== "sol") x.layers.enable(REFLETE); x.matrixAutoUpdate = false; x.name = n; g.add(x); }
  const L = p.plus.lampe as PlanLampe, s = new SpotLight(new Color(...L.c), L.force, 0, L.angle, L.doux, 2); s.position.set(...L.p); s.target.position.set(...L.vers); s.castShadow = true; s.shadow.mapSize.set(q.ombre, q.ombre); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.022; s.shadow.radius = petit ? 1.5 : 2.6; s.shadow.camera.near = o.ombre?.[0] ?? 3; s.shadow.camera.far = o.ombre?.[1] ?? 14; s.layers.enableAll(); g.add(s, s.target);
  const a = new Vector3(...L.p), b = new Vector3(...L.vers), lueurCone = new Color(...L.c); let cone: Mesh | null = null; if (o.cone !== 0) { const bout = b.clone().add(b.clone().sub(a).normalize().multiplyScalar(1.4)); cone = faisceau(a, bout, 0.14, Math.tan(L.angle * 0.86) * a.distanceTo(bout), lueurCone, o.cone ?? 0.16, temps); g.add(cone); }
  for (const x of o.rais ?? []) g.add(faisceau(new Vector3(...x.de), new Vector3(...x.a), x.r0, x.r1, new Color(...x.c), x.force, temps));
  if (q.poussiere && o.poussiere) g.add(poussiere(q.poussiere, [new Vector3(...o.poussiere.boite[0]), new Vector3(...o.poussiere.boite[1])], a, b, L.angle, temps, { value: Math.min(globalThis.devicePixelRatio || 1, q.dpr) }, { value: new Color(o.poussiere.c) }));
  scene.add(g); return { groupe: g, lampe: s, cone, teinte, lueurCone, plan: L, detruit() { texs.forEach((x) => x.dispose()); m.dispose(); if (ms !== m) ms.dispose(); g.traverse((x) => { const y = x as Mesh; y.geometry?.dispose(); }); s.shadow.map?.dispose(); } };
}
/** Petites cartes de lumière : ce que le métal et le vernis renvoient. */
export function reflets(gl: WebGLRenderer, fond: number, cartes: Carte[], flou = 0.02): WebGLRenderTarget {
  const e = new Scene(); e.background = new Color(fond); for (const [c, f, p, w, h] of cartes) { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(f), side: 2, toneMapped: false })); m.position.set(...p); m.lookAt(0, 1.5, 0); e.add(m); }
  const p = new PMREMGenerator(gl), t = p.fromScene(e, flou); p.dispose(); e.traverse((x) => { const y = x as Mesh; y.geometry?.dispose(); (y.material as MeshBasicMaterial | undefined)?.dispose(); }); return t;
}
