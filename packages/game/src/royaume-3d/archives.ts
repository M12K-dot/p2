import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Lames larges de noyer clair, posées droit, avec leurs chevilles. Se répète tous les 2,4 m. */
const LAMES = /* glsl */ `void main(){vec2 p=vUv*vec2(8.,2.);float c=floor(p.x);p.y+=h21(vec2(mod(c,8.),3.))*2.;float i=mod(floor(p.y),2.);vec2 f=vec2(fract(p.x),fract(p.y));float id=h21(vec2(mod(c,8.),i)+1.3),g=fbm(vec2(vUv.x*56.+id*9.,vUv.y*6.+id*4.),8.);vec3 a=mix(vec3(.74,.50,.31),vec3(.90,.68,.45),id);a*=.84+.3*g;float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y)*4.);a=mix(a*.5,a,smoothstep(.0,.03,j));vec2 k=vec2((abs(f.x-.5)-.3)*.3,min(f.y,1.-f.y)*1.2-.04);a=mix(a*.62,a,smoothstep(.007,.012,length(k)));gl_FragColor=vec4(a,.42+.16*g);}`;
export const ARCHIVES: PlanLieu = { nom: "archives", sol: LAMES, pasSol: 2.4, cone: 0, miroir: 0.35, ombre: [3, 15], rais: [{ de: [-3.4, 5.2, 0.6], a: [-0.6, 0.1, 1.6], r0: 0.2, r1: 0.75, c: [1, 0.9, 0.62], force: 0.07 }], poussiere: { boite: [[-3, 0.3, -2.4], [3, 4.6, 3]], c: 0xfff0c8 } };
export const REFLETS_ARCHIVES: Carte[] = [[0xfff0d0, 12, [-4, 7, 6], 3, 3], [0xcdeeff, 4, [0, 7, 0], 5, 5], [0x9fdcd8, 1.8, [-6, 2.6, 1], 8, 5], [0xffdcb0, 1.9, [6, 2.6, 1], 8, 5], [0xfff6e6, 1.2, [0, 8, 1], 12, 12], [0xc08a58, 0.7, [0, -0.6, 1], 14, 14], [0xfff2e0, 1.5, [0, 3, 9], 12, 6]];
/** Les scribes, sur deux bancs de chaque côté. */
export const SCRIBES: Siege[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => Array.from({ length: 4 }, (_, i): Siege => { const a = -s * 1.05, x = -1.08 + i * 0.72, z = -0.06 - k * 0.66; return { x: s * 3.55 + x * Math.cos(a) + z * Math.sin(a), y: 0.03 + k * 0.34, z: 0.9 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.85 + Math.sin(i * 5 + k) * 0.14 }; })));
