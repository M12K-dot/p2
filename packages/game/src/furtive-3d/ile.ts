import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Sable, herbe et roche se partagent ce grain ; leur couleur vient de l'atelier. */
const GRAIN = /* glsl */ `void main(){float a=fbm(vUv*6.,6.),b=fbm(vUv*40.+3.,40.);vec3 c=vec3(.62+.5*a)*(.86+.28*b);gl_FragColor=vec4(c,clamp(.82+.16*b,0.,1.));}`;
/** Le ciel du large : soleil bas à gauche, longs nuages, premières étoiles en haut. */
const CIEL = /* glsl */ `void main(){vec2 u=vUv;vec3 bas=vec3(1.,.62,.36),mil=vec3(.55,.42,.55),haut=vec3(.11,.16,.34);vec3 c=mix(bas,mil,smoothstep(.1,.42,u.y));c=mix(c,haut,smoothstep(.32,.85,u.y));c+=vec3(1.,.55,.2)*exp(-length((u-vec2(.3,.16))*vec2(3.2,2.4))*3.2)*.9;
  float n=fbm(vec2(u.x*7.,u.y*24.)+3.,64.);c=mix(c,mix(vec3(1.,.66,.46),vec3(.34,.28,.42),smoothstep(.2,.6,u.y)),smoothstep(.5,.72,n)*smoothstep(.95,.25,u.y)*.7);float s=step(.9972,h21(floor(u*vec2(620.,260.))))*smoothstep(.5,.85,u.y);c+=s*.75;gl_FragColor=vec4(c,1.);}`;
export const ILE: PlanLieu = { nom: "ile", sol: GRAIN, pasSol: 6, mur: CIEL, tailleMur: [90, 34], cone: 0, poussiere: { boite: [[-4, 0.3, -14], [4, 6, 11]], c: 0xffe0b0 }, ombre: [6, 46] };
export const REFLETS_ILE: Carte[] = [[0xffd8a0, 18, [-8, 7, 6], 3, 3], [0xff9a5a, 3, [-4, 2, -16], 20, 4], [0x8fa4d8, 1.4, [0, 12, 0], 30, 30], [0x2f6a80, 0.9, [0, -1, 0], 30, 30], [0xffe6c0, 4, [6, 4, 10], 3, 2]];

const lisse = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Hauteur de l'île : une plage, une falaise, un plateau, une cuvette de marais, puis le piton du phare. L'atelier et la scène lisent la même. */
export function relief(x: number, z: number): number {
  const ax = Math.abs(x), bord = 1 - lisse(3.3 + 0.5 * Math.sin(z * 0.9) + 0.35 * Math.sin(z * 2.3 + (x > 0 ? 2 : 0)), 4.9 + 0.5 * Math.sin(z * 0.7 + 1), ax), plage = 0.36 * lisse(6.1, 4.7, z), mur = 2.85 * lisse(3.12, 2.78, z + 0.12 * Math.sin(x * 2.1)), cuve = -0.34 * lisse(-3.5, -4.3, z) * lisse(-9.3, -8.5, z) * lisse(3.4, 2.6, ax), piton = 0.95 * lisse(-8.9, -10.6, z);
  return (plage + mur + cuve + piton) * bord - 0.75 * (1 - bord) - 0.75 * lisse(5.2, 6.4, z);
}
export type Pt = readonly [number, number, number];
const s = (x: number, z: number, h = 0): Pt => [x, relief(x, z) + h, z];
/** Les deux chemins de chaque étape, du départ à l'arrivée. */
export const CHEMINS: Record<"recif" | "falaise" | "foret" | "marais" | "phare", readonly [readonly Pt[], readonly Pt[]]> = {
  recif: [[[-0.75, 0.12, 10.6], [-1.4, 0.12, 9.3], [-1.45, 0.12, 7.8], [-1.05, 0.14, 6.3], s(-0.7, 5)], [[0.75, 0.12, 10.6], [1.35, 0.12, 9.3], [1.5, 0.12, 7.9], [1.1, 0.14, 6.3], s(0.7, 5)]],
  falaise: [[s(-0.9, 4.6), s(-1.3, 3.7), [-1.35, 1.1, 3.38], [-1.35, 2.3, 3.34], s(-1.3, 2.3)], [s(0.9, 4.6), s(1.9, 3.7), [0.75, 1.25, 3.42], [1.85, 2.2, 3.38], s(1.2, 2.3)]],
  foret: [[s(-0.9, 2), s(-1.9, 0.9), s(-1.1, -0.5), s(-1.9, -1.9), s(-0.9, -3.1)], [s(0.9, 2), s(1.5, 1), s(1.85, -0.4), s(1.1, -1.7), s(0.9, -3.1)]],
  marais: [[s(-0.9, -3.5), [-1.5, 2.98, -4.7], [-0.85, 2.98, -5.9], [-1.6, 2.98, -7.2], s(-0.9, -8.9)], [s(0.9, -3.5), [1.2, 2.98, -4.8], [1.25, 2.98, -6.1], [1.15, 2.98, -7.4], s(0.9, -8.9)]],
  phare: [[s(-0.8, -9.6), [-1.45, 4.25, -11.1], [-1.72, 5.15, -12.4], [-1.25, 6.1, -11.15], [-0.45, 6.95, -10.85]], [s(0.8, -9.6), [1.45, 4.25, -11.1], [1.72, 5.15, -12.4], [1.25, 6.1, -11.15], [0.45, 6.95, -10.85]]],
};
/** Le phare : son axe et la hauteur de sa lanterne. */
export const PHARE = { x: 0, z: -12.3, pied: 4.15, galerie: 6.95, feu: 7.75 } as const;
/** Le ponton du départ : le sac ouvert, et la place de chaque outil autour. */
export const SAC: Pt = [0, 0.42, 12.35];
export const ETAL: readonly Pt[] = [[-1.02, 0.4, 12.05], [-0.62, 0.4, 12.98], [0, 0.4, 13.28], [0.62, 0.4, 12.98], [1.02, 0.4, 12.05]];
