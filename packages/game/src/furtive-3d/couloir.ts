import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Un damier crème et vert d'eau, ciré de la veille. */
const DAMIER = /* glsl */ `void main(){vec2 p=vUv*4.;vec2 id=floor(p),f=fract(p);float k=mod(id.x+id.y,2.);float n=fbm(vUv*9.,9.),m=fbm(vUv*31.+3.,31.);vec3 c=mix(vec3(.82,.76,.62),vec3(.16,.42,.4),k)*(.82+.26*n);c*=1.-.25*smoothstep(.62,.8,m);float j=smoothstep(.0,.025,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c*=mix(.5,1.,j);gl_FragColor=vec4(c,clamp(.14+.3*(1.-j)+.2*m,0.,1.));}`;
/** Le mur des casiers : plâtre corail, soubassement de bois clair, une frise. */
const CORAIL = (l: string) => /* glsl */ `void main(){vec2 p=vUv*vec2(${l},4.6);float n=fbm(vUv*vec2(7.,4.),8.),m=fbm(vUv*40.,40.);vec3 c=vec3(.86,.44,.3)*(.86+.22*n)+m*.03;float r=.9;if(p.y<.6){float u=fract(p.x/.34);c=mix(vec3(.36,.21,.1),vec3(.58,.37,.18),fbm(vec2(vUv.x*60.,vUv.y*4.),60.))*(.8+.2*smoothstep(.0,.04,min(u,1.-u)));r=.5;}if(abs(p.y-.62)<.035){c=vec3(.95,.86,.62);r=.5;}if(abs(p.y-3.72)<.14){float q=fract(p.x/.56);c=mix(vec3(.96,.9,.74),vec3(.1,.42,.38),step(.5,q));}if(p.y>3.86)c=vec3(.94,.88,.74)*(.9+.12*n);gl_FragColor=vec4(c,clamp(r,0.,1.));}`;
/** Le soleil du matin découpé par les carreaux, posé sur le sol. */
const SOLEIL = /* glsl */ `{vec2 q=vLoc.xz;float s=0.;for(int i=0;i<3;i++){vec2 o=vec2(-1.1,-.2+float(i)*2.2);vec2 d=q-o;d.x+=d.y*.0;d.y-=d.x*.42;vec2 a=abs(d)/vec2(1.5,.62);float w=(1.-smoothstep(.94,1.,a.x))*(1.-smoothstep(.9,1.,a.y));w*=smoothstep(.02,.05,abs(fract(d.x/1.)-.5))*smoothstep(.02,.06,abs(d.y));s+=w;}base+=vec3(1.,.66,.3)*s*.2*base/(dot(base,vec3(.33))+.12);}`;
export const COULOIR: PlanLieu = { nom: "couloir", sol: DAMIER, pasSol: 2, trace: SOLEIL, miroir: 1.5, mur: CORAIL("12."), tailleMur: [12, 4.6], toile: CORAIL("12."), tailleToile: [12, 4.6], origineToile: [0, 2.3, 1], cone: 0.03, rais: [0, 1, 2].map((k) => ({ de: [-3.95, 3, 1.4 + k * 1.9] as [number, number, number], a: [-0.2, 0, -0.1 + k * 2] as [number, number, number], r0: 0.55, r1: 0.9, c: [1.3, 0.9, 0.5] as [number, number, number], force: 0.07 })), poussiere: { boite: [[-3, 0.2, -0.2], [2, 3, 5]], c: 0xffe2b0 }, ombre: [4, 18] };
export const REFLETS_COULOIR: Carte[] = [[0xfff0d0, 6, [-8, 4, 3], 2, 9], [0xffd6a0, 2.4, [0, 7, 2], 6, 3], [0xe07a58, 1.6, [0, 2, -8], 12, 5], [0x9fd8d0, 2.2, [0, -6, 2], 12, 12], [0xbcd8ff, 2, [3, 3, 9], 10, 5]];
/** Les huit casiers : quatre colonnes, deux rangs. Les premiers servis sont au milieu. */
export const CASIER = { l: 0.68, h: 0.82, pl: 0.7, ph: 0.84, base: 0.62, prof: 0.46 } as const;
export const SLOTS = [5, 6, 1, 2, 4, 7, 0, 3] as const;
export const casierEn = (s: number) => ({ x: ((s % 4) - 1.5) * CASIER.pl, y: CASIER.base + (s >> 2) * CASIER.ph });
/** Le casier de l'élève, seul contre le mur de droite. `u` vers la droite quand on lui fait face, `d` vers nous. */
export const MIEN = { x: 3.9, z: 2.3 } as const;
export const chezMoi = (u: number, y: number, d: number): [number, number, number] => [MIEN.x - d, y, MIEN.z + u];
