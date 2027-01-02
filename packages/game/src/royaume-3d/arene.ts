import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Grandes dalles blondes et miel, joints de sable, un carreau corail de loin en loin. Se répète. */
const DALLES = /* glsl */ `void main(){vec2 p=vUv*vec2(6.,6.);p.x+=mod(floor(p.y),2.)*.5;vec2 i=vec2(mod(floor(p.x),6.),mod(floor(p.y),6.)),f=abs(fract(p)-.5);float id=h21(i+2.7),w=fbm(vUv*6.,6.),g=vn(vUv*90.,90.);vec3 a=mix(vec3(.86,.68,.46),vec3(.94,.79,.57),id);a=mix(a,vec3(.91,.56,.42),step(.9,id)*.55);a*=.9+.14*w+.05*g;float e=smoothstep(.5,.472,max(f.x,f.y));a=mix(vec3(.78,.62,.42),a,e);gl_FragColor=vec4(a,.62+.22*w);}`;
export const ARENE: PlanLieu = { nom: "arene", sol: DALLES, pasSol: 4.6, cone: 0, miroir: 0.3, ombre: [4, 24] };
export const REFLETS_ARENE: Carte[] = [[0xfff0d8, 13, [-5, 8, 7], 3.6, 3.6], [0xffd2c2, 2.2, [7, 4, 0], 8, 6], [0xa6e4e8, 2.2, [-7, 4, 0], 8, 6], [0x86d6e4, 1.5, [0, 8.5, 0], 16, 16], [0xffe2b4, 1.6, [0, 3, -7], 12, 5], [0xe6c596, 0.8, [0, -0.6, 3], 20, 16], [0xf6f2ea, 1.5, [0, 3, 9], 14, 7]];
/** Trois rangs de chaque côté, sous les vélums. */
export const TRIBUNES: Siege[] = [-1, 1].flatMap((s) => [0, 1, 2].flatMap((k) => Array.from({ length: 6 }, (_, i): Siege => { const a = -s * 1.12, x = -1.72 + i * 0.69 + (k % 2) * 0.16, z = -0.04 - k * 0.68; return { x: s * 4.05 + x * Math.cos(a) + z * Math.sin(a), y: 0.05 + k * 0.4, z: 0.35 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.85 + Math.sin(i * 5 + k) * 0.14 }; })));
