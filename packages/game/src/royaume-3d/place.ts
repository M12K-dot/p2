import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Pavés ronds, lilas et rose cendré, en éventail ; quelques feuilles tombées. */
const PAVES = /* glsl */ `void main(){vec2 p=vUv*14.;p.y+=.35*sin(p.x*.897598);p.x+=mod(floor(p.y),2.)*.5;vec2 i=mod(floor(p),14.),f=fract(p)-.5;float id=h21(i+4.3),w=fbm(vUv*9.,9.);float e=.5-max(abs(f.x),abs(f.y)),r=length(max(abs(f)-.3,0.));float j=1.-smoothstep(.12,.19,r);vec3 a=mix(vec3(.72,.60,.70),vec3(.86,.74,.76),id);a=mix(a,vec3(.90,.72,.62),step(.82,id)*.8);a*=.88+.2*w;a*=mix(.86,1.06,smoothstep(.0,.3,e));
  vec3 c=mix(vec3(.56,.47,.55),a,j);gl_FragColor=vec4(c,.82);}`;
export const PLACE: PlanLieu = { nom: "marche", sol: PAVES, pasSol: 3.6, cone: 0, miroir: 0.2, ombre: [4, 24] };
export const REFLETS_PLACE: Carte[] = [[0xfff2dc, 12, [-4.8, 8, 7], 3.6, 3.6], [0xf7c9a8, 2, [-7, 4, 0], 8, 6], [0xa8dcd4, 2, [7, 4, 0], 8, 6], [0x9fd6f2, 1.5, [0, 8.5, 0], 16, 16], [0xffb090, 1.4, [0, 2.6, -2], 3, 3], [0xc8b0c4, 0.8, [0, -0.6, 3], 20, 16], [0xf6f2ee, 1.5, [0, 3, 9], 14, 7]];
/** Les chalands : en deux arcs de chaque côté de l'étal, et quelques-uns près de la fontaine. */
export const CHALANDS: Siege[] = [-1, 1].flatMap((s) => [...Array.from({ length: 9 }, (_, i): Siege => { const a = 0.78 + (i % 5) * 0.2 + (i > 4 ? 0.1 : 0), r = i > 4 ? 4.5 : 3.75; return { x: s * Math.sin(a) * r, y: -0.02, z: 1.6 - Math.cos(a) * r, cap: -s * a * 0.85 + Math.sin(i * 5) * 0.2, e: 1.05 }; }), { x: s * 1.75, y: -0.02, z: -3.4, cap: -s * 0.3, e: 1.05 }, { x: s * 2.5, y: -0.02, z: -3.9, cap: s * 0.5, e: 1.05 }]);
