import { PLACE_AT, STREETS } from "@p2/pedagogy/client";
import type { Carte, PlanLieu } from "../trois-d/lieu";

export const KX = 0.205, KZ = 0.235;
export const placeEn = (i: number): [number, number] => [(PLACE_AT[i]![0] - 50) * KX, (PLACE_AT[i]![1] - 50) * KZ];
/** Les rues qui partent d'une place. */
export const voisines = (a: number) => STREETS.flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : []));
/** Herbe et terre des jardins, entre les rues. Quatre mètres, se répète. */
const HERBE = /* glsl */ `void main(){float a=fbm(vUv*6.,64.),b=fbm(vUv*40.+3.,256.);vec3 c=mix(vec3(.05,.10,.09),vec3(.12,.17,.10),a)*(.6+.8*b);c=mix(c,vec3(.17,.13,.10),smoothstep(.6,.72,fbm(vUv*9.+5.,64.))*.6);gl_FragColor=vec4(c,.92);}`;
const CIEL = /* glsl */ `void main(){float y=vUv.y;vec3 c=mix(vec3(.20,.15,.34),vec3(.03,.035,.12),smoothstep(.1,.7,y));vec2 s=floor(vUv*vec2(180.,80.)),f=fract(vUv*vec2(180.,80.))-.5;float h=h21(s);c+=step(.97,h)*smoothstep(.2*h,0.,length(f))*smoothstep(.25,.6,y);c=mix(c,vec3(.25,.2,.42),smoothstep(.5,.75,fbm(vUv*vec2(6.,12.),64.))*.4);gl_FragColor=vec4(c,1.);}`;
export const QUARTIER: PlanLieu = { nom: "quartier", sol: HERBE, pasSol: 4, mur: CIEL, tailleMur: [60, 26], cone: 0, ombre: [6, 32] };
export const REFLETS_QUARTIER: Carte[] = [[0xc4d4ff, 14, [-7, 11, 4], 3, 3], [0xffa850, 5, [3, 1.5, 3], 1.4, 0.8], [0xffa850, 5, [-4, 1.5, -2], 1.4, 0.8], [0x4a3a78, 1, [0, 4, 10], 14, 8], [0x2a2430, 0.6, [0, -1, 0], 14, 14]];
