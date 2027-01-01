import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Dallage de musée : grands carreaux prune et crème, joints de laiton. L'alpha garde la rugosité. 3,4 m, un carreau de salle, se répète. */
const DALLES = /* glsl */ `void main(){vec2 p=vUv*4.,i=floor(p),f=fract(p);float d=mod(i.x+i.y,2.);float id=h21(i+3.);float v=fbm(vUv*9.+id*7.,64.),w=smoothstep(.47,.5,v)*smoothstep(.56,.5,v);vec3 c=mix(vec3(.25,.16,.26),vec3(.40,.33,.33),d);c*=.82+.3*id;c=mix(c,c*1.25,w*.4);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.012,.022,e);c=mix(vec3(.5,.33,.12)*.6,c,j);gl_FragColor=vec4(c,mix(.35,.14+.1*v,j));}`;
export const GALERIE: PlanLieu = { nom: "galerie", sol: DALLES, pasSol: 3.4, cone: 0, ombre: [4, 24] };
export const REFLETS_GALERIE: Carte[] = [[0xb9ccff, 14, [-5, 10, 4], 3, 3], [0x86a4ff, 5, [0, 11, 0], 5, 5], [0xffb45a, 4, [6, 4, -4], 1.2, 1.2], [0x3a2a5a, 0.9, [0, 3, 10], 14, 8], [0x241a30, 0.6, [0, -1, 0], 14, 14]];
/** Côté d'une salle. */
export const COTE = 3.4;
