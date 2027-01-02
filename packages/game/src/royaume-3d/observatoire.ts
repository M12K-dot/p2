import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Dalles hexagonales de pierre rose et lilas, joints clairs, une étoile d'or de loin en loin. Se répète. */
const HEXAS = /* glsl */ `void main(){vec2 p=vUv*vec2(8.,8.);float r=floor(p.y);p.x+=mod(r,2.)*.5;vec2 i=vec2(mod(floor(p.x),8.),mod(r,8.)),f=fract(p)-.5;float e=.5-max(abs(f.x)*.94+abs(f.y)*.34,abs(f.y)*1.);float id=h21(i+6.1),w=fbm(vUv*7.,7.);vec3 a=mix(vec3(.56,.44,.66),vec3(.70,.57,.74),id);a=mix(a,vec3(.80,.60,.62),step(.8,id)*.8);a*=.9+.18*w;a=mix(vec3(.84,.74,.78),a,smoothstep(.0,.03,e));float an=atan(f.y,f.x),d=length(f)-.1-.05*cos(an*5.);a=mix(a,vec3(.86,.62,.26),step(.93,id)*smoothstep(.01,-.01,d));gl_FragColor=vec4(a,.4+.18*w);}`;
export const OBSERVATOIRE: PlanLieu = { nom: "observatoire", sol: HEXAS, pasSol: 4.2, cone: 0, miroir: 0.4, ombre: [4, 24], poussiere: { boite: [[-3.4, 0.4, -3], [3.4, 5, 3]], c: 0xffe9c8 } };
export const REFLETS_OBSERVATOIRE: Carte[] = [[0xffead0, 13, [-5, 7, 6.5], 3.4, 3.4], [0xffc9b8, 2.4, [-7, 3, 0], 8, 5], [0xb9b4f2, 2.2, [7, 4, 0], 8, 5], [0xffd6c4, 2.4, [0, 3, -8], 12, 4], [0x9aa4ee, 1.4, [0, 9, 0], 16, 16], [0xb8a0c4, 0.7, [0, -0.6, 0], 20, 20], [0xfff0e8, 1.5, [0, 3, 9], 12, 6]];
/** Les astronomes, sur deux bancs de chaque côté. */
export const ASTRONOMES: Siege[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => Array.from({ length: 4 }, (_, i): Siege => { const a = -s * 1.05, x = -1.08 + i * 0.72, z = -0.06 - k * 0.66; return { x: s * 3.55 + x * Math.cos(a) + z * Math.sin(a), y: 0.03 + k * 0.34, z: 0.9 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.85 + Math.sin(i * 5 + k) * 0.14 }; })));
