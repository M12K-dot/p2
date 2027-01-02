import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Gazon du soir et dalles rondes éparses. */
const GAZON = /* glsl */ `void main(){float n=fbm(vUv*6.,6.),b=fbm(vUv*vec2(90.,36.)+n*2.,8.);vec3 c=mix(vec3(.30,.50,.34),vec3(.42,.62,.40),b);c*=.82+.3*n;vec2 q=vUv*20.,k=floor(q),g=fract(q)-.5;float h=h21(k+7.);vec2 o=vec2(h21(k+1.),h21(k+2.))*.5-.25;float r=length(g-o);if(h>.9){c=mix(c,vec3(1.,.93,.78),smoothstep(.14,.1,r));c=mix(c,vec3(1.,.7,.3),smoothstep(.05,.035,r));}gl_FragColor=vec4(c,.95);}`;
/** L'étang, peint au sol : bord de sable, fond sarcelle, et les lanternes qui s'y étirent. */
const ONDE = /* glsl */ `{vec2 e=vec2(vLoc.x/3.3,(vLoc.z+1.95)/1.85);float r=length(e);float w=sin(vLoc.x*9.+vLoc.z*5.)*.5+.5;float v=sin(vLoc.z*21.+sin(vLoc.x*6.)*1.4)*.5+.5;float eau=1.-smoothstep(.965,.985,r);vec3 a=mix(vec3(.03,.24,.32),vec3(.08,.40,.46),smoothstep(0.,1.,r));a=mix(a,vec3(.55,.70,.66),.16*v*w);a+=vec3(.95,.55,.22)*.30*v*(exp(-pow(vLoc.x*1.6,2.))+exp(-pow((vLoc.x-1.5)*1.6,2.))+exp(-pow((vLoc.x+1.5)*1.6,2.)))*smoothstep(.2,-3.2,vLoc.z);float s=smoothstep(1.16,1.02,r)*(1.-eau);base=mix(base,vec3(.80,.66,.52),s*.85);base=mix(base,a,eau);rough=mix(rough,.16,eau);}`;
export const ETANG: PlanLieu = { nom: "etang", sol: GAZON, pasSol: 4.4, trace: ONDE, miroir: 0.55, cone: 0, ombre: [4, 22], poussiere: { boite: [[-3.4, 0.3, -4], [3.4, 3.4, 2]], c: 0xffe7a0 } };
export const REFLETS_ETANG: Carte[] = [[0xffdcb0, 13, [-5.5, 6.5, 6], 3.4, 3.4], [0xffc08a, 2.4, [-7, 2.5, 0], 8, 5], [0x9fd8e0, 2, [7, 4, 0], 8, 5], [0xffcf9a, 2.2, [0, 3, -8], 12, 3], [0x7fc4dc, 1.3, [0, 9, 0], 16, 16], [0x5f9a86, 0.6, [0, -0.6, 0], 20, 20], [0xffeede, 1.5, [0, 3, 9], 12, 6]];
/** Les invités du bal, sur deux bancs de chaque côté. */
export const INVITES: Siege[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => Array.from({ length: 4 }, (_, i): Siege => { const a = -s * 0.95, x = -1.08 + i * 0.72, z = -0.06 - k * 0.66; return { x: s * 4.1 + x * Math.cos(a) + z * Math.sin(a), y: 0.01 + k * 0.34, z: -0.5 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.9 + Math.sin(i * 5 + k) * 0.14 }; })));
