import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Dallage de la tour : grands carreaux de terre cuite et de pierre miel, joints creux. Quatre carreaux de 70 cm, se répète. */
const TERRE = /* glsl */ `void main(){vec2 p=vUv*4.;vec2 i=floor(p),f=fract(p);float id=h21(i+7.),pair=mod(i.x+i.y,2.);
  float w=fbm(vUv*8.+id,8.),v=fbm(vUv*26.,26.);vec3 a=vec3(.86,.72,.5),b=vec3(.72,.43,.34);vec3 c=mix(a,b,pair);c*=.84+.22*w+.08*v+.05*id;
  float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)),j=smoothstep(.008,.014,e);c=mix(vec3(.42,.25,.2),c,j);c*=.9+.1*smoothstep(.014,.04,e);
  gl_FragColor=vec4(c,clamp(.34+.2*w+(1.-j)*.4,0.,1.));}`;
export const TOUR3D: PlanLieu = {
  nom: "tour-a-l-envers", sol: TERRE, pasSol: 2.8, cone: 0, ombre: [6, 22],
  rais: [{ de: [-3.05, 4.0, -0.6], a: [0.2, 0.3, 1.1], r0: 0.22, r1: 0.62, c: [1, 0.72, 0.4], force: 0.2 }, { de: [-2.1, 4.9, -2.2], a: [0.9, 1.0, 0.9], r0: 0.2, r1: 0.5, c: [1, 0.72, 0.42], force: 0.15 }, { de: [3.0, 5.0, -0.5], a: [1.2, 0.5, 1.2], r0: 0.22, r1: 0.55, c: [1, 0.66, 0.44], force: 0.12 }],
  poussiere: { boite: [[-2.8, 0.3, -2], [2.8, 5.8, 2]], c: 0xffdf9e },
};
/** Ce que l'or et le velours renvoient : le soir, par les fenêtres et par la coupe. */
export const REFLETS_TOUR: Carte[] = [[0xffdca0, 11, [6, 7, 7], 4, 4], [0xffc27a, 5, [-5, 4, -1], 1.4, 5], [0xffb07a, 4, [5, 4, -2], 1.4, 4], [0xffe3c0, 1.5, [0, 3, 9], 14, 8], [0xe9a8a0, 1.1, [0, 8, 0], 14, 14], [0xc98a70, 0.7, [0, -0.6, 0], 20, 20]];
/** Le public : une marche sur deux de l'escalier, et les terrasses des tours voisines. Mêmes cotes que l'atelier. */
export const PUBLIC_TOUR: Siege[] = [
  ...Array.from({ length: 11 }, (_, i) => { const k = i * 2 + 1, a = 1.5 - k * 0.137, y = 0.24 + k * 0.205, r = 3.3 - 0.42; return { x: Math.sin(a) * r, y, z: 0.3 - Math.cos(a) * r, cap: -a * 0.75 }; }),
  ...([[-5.35, 1.53, 0.1, 1.05], [5.35, 1.13, 0.1, 1.05], [-7.5, 3.53, -1.4, 0.95], [7.5, 3.13, -1.4, 0.95]] as const).flatMap(([x, y, z, r]) => [[-0.5, 0.35], [0.1, 0.5], [0.55, 0.05], [-0.25, -0.3]].map(([u, v]) => ({ x: x + u! * r, y, z: z + v! * r, cap: (x < 0 ? 1 : -1) * 0.7 }))),
];
