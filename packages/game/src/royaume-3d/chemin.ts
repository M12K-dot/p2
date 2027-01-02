import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** La mer vue d'en haut : houle turquoise, moutons d'écume, traînée de soleil. */
const MER = /* glsl */ `void main(){vec2 p=vUv*6.;float w=fbm(vUv*vec2(10.,16.),16.),q=abs(fbm(vUv*vec2(14.,26.)+w*.3,64.)-.5);vec3 a=mix(vec3(.10,.50,.64),vec3(.26,.74,.78),w);a=mix(vec3(.80,.96,.94),a,smoothstep(.0,.045,q));a=mix(a,vec3(.62,.92,.90),.25*step(.72,vn(p*9.,54.)));gl_FragColor=vec4(a,.34);}`;
export const CHEMIN: PlanLieu = { nom: "chemin", sol: MER, pasSol: 9, cone: 0, miroir: 0, ombre: [4, 24] };
export const REFLETS_CHEMIN: Carte[] = [[0xffe2b4, 13, [5.4, 8, 7], 3.6, 3.6], [0x8fd6f0, 2.2, [-7, 4, 0], 8, 6], [0xffc89a, 2.4, [7, 4, 0], 8, 6], [0x8fc8ee, 1.5, [0, 8.5, 0], 16, 16], [0xffd0b0, 1.5, [0, 3, -7], 8, 4], [0xe8c898, 0.8, [0, -0.6, 3], 20, 16], [0xfff0e0, 1.5, [0, 3, 9], 14, 7]];
/** La piste : longueur d'un tronçon, combien il y en a, où commence la boucle. Mêmes cotes que l'atelier. */
export const TRONCON = 4.8, NB_TRONCONS = 5, DEBUT = -16.2, BOUCLE = TRONCON * NB_TRONCONS;
/** Derrière les parapets, des deux côtés, tout le long de la boucle : ils défilent avec la piste. */
export const BADAUDS_CHEMIN: Siege[] = [-1, 1].flatMap((s) => Array.from({ length: 19 }, (_, i): Siege => ({ x: s * (2.5 + (i % 3) * 0.16), y: 0.22, z: DEBUT + ((i + (s > 0 ? 0.5 : 0)) * BOUCLE) / 19, cap: -s * 1.05 + Math.sin(i * 4) * 0.2, e: 1.02 })));
