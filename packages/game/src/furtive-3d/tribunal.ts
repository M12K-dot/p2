import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Parquet sombre en losanges, ciré presque comme un miroir. */
const PARQUET = /* glsl */ `void main(){vec2 p=vUv*8.;vec2 q=vec2(p.x+p.y,p.x-p.y);vec2 id=floor(q);vec2 f=fract(q);float k=mod(id.x+id.y,2.);float v=k<.5?f.x:f.y;float n=fbm(vUv*vec2(k<.5?6.:40.,k<.5?40.:6.),8.);vec3 c=mix(vec3(.2,.085,.035),vec3(.34,.16,.065),h21(mod(id,16.)))*(.7+.6*n);float j=smoothstep(.0,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c*=mix(.35,1.,j);c+=vec3(.25,.14,.03)*step(.47,abs(fract(v*3.)-.5))*.25;gl_FragColor=vec4(c,clamp(.16+.25*(1.-j)+.12*n,0.,1.));}`;
/** La piste : un tapis rouge bordé d'or, et la ligne où l'on se salue. */
const PISTE = /* glsl */ `{vec2 a=abs(vLoc.xz);float fw=fwidth(vLoc.z)+.004;float m=(1.-smoothstep(.78,.78+fw,a.y))*(1.-smoothstep(3.3,3.3+fw,a.x));vec3 t=vec3(.33,.018,.03);float b=1.-smoothstep(.022,.022+fw,abs(a.y-.68));b+=1.-smoothstep(.009,.009+fw,abs(a.y-.6));b+=(1.-smoothstep(.02,.02+fw,abs(a.x-.32)))*step(a.y,.6);float d=length(vLoc.xz*vec2(1.,1.)-vec2(0.));float ang=atan(vLoc.z,vLoc.x);float e=step(d,.2+.07*cos(ang*5.))*step(.1,d);t=mix(t,vec3(.7,.43,.08),clamp(b+e,0.,1.));t*=.72+.5*dt_g;base=mix(base,t,m);rough=mix(rough,.93,m);}`;
/** Le fond : lambris, damas rouge à motifs d'or, pilastres. */
const DAMAS = (l: string) => /* glsl */ `void main(){vec2 p=vUv*vec2(${l},9.);vec3 c;float r=.8;vec2 q=vec2(p.x/.62,p.y/.86);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)-.5;float a=atan(f.y,f.x),d=length(f*vec2(1.,1.15));float m=smoothstep(.02,0.,abs(d-.27-.07*cos(a*4.))-.022)+smoothstep(.02,0.,d-.1-.04*cos(a*6.));c=mix(vec3(.3,.016,.03),vec3(.44,.13,.05),clamp(m,0.,1.)*.75)*(.72+.5*fbm(vUv*6.,6.));
if(p.y<1.75){float u=fract(p.x/.8),v=p.y/1.75;float cad=min(min(u,1.-u)*.8,min(v-.12,.93-v)*1.75);c=mix(vec3(.13,.055,.025),vec3(.24,.11,.045),smoothstep(.03,.09,cad))*(.75+.5*fbm(vUv*vec2(90.,8.),8.));c*=1.-.55*smoothstep(.03,.0,abs(cad-.06));r=.4;}if(abs(p.y-1.79)<.06){c=vec3(.62,.4,.1);r=.3;}
float x=abs(fract(p.x/2.6+.5)-.5)*2.6;if(x<.24&&p.y>1.84){float s=.5+.5*cos(x*52.);c=mix(vec3(.16,.07,.03),vec3(.34,.17,.07),s);r=.35;if(x>.2)c=vec3(.6,.38,.1);}gl_FragColor=vec4(c,clamp(r,0.,1.));}`;
export const TRIBUNAL: PlanLieu = { nom: "tribunal", sol: PARQUET, pasSol: 4, trace: PISTE, miroir: 1.5, mur: DAMAS("14."), tailleMur: [14, 9], toile: DAMAS("16."), tailleToile: [16, 9], origineToile: [0, 4.5, 0], cone: 0.05, rais: [{ de: [-4.4, 8.2, -3], a: [-0.6, 0, 0], r0: 0.5, r1: 1.5, c: [0.6, 0.75, 1.2], force: 0.16 }, { de: [3.6, 8.4, -2.4], a: [0.9, 0, 0.1], r0: 0.45, r1: 1.3, c: [1.3, 0.85, 0.45], force: 0.16 }], poussiere: { boite: [[-3, 0.2, -4], [3, 5, 3]], c: 0xffd9a0 }, ombre: [4, 20] };
export const REFLETS_TRIBUNAL: Carte[] = [[0xffe2b8, 14, [3, 7, 6], 3, 3], [0xffb060, 7, [0, 6, -2], 3, 3], [0x8fb4ff, 7, [-7, 5, -2], 2, 5], [0x7a1410, 1.2, [0, 3, -9], 14, 6], [0x2a160c, 1, [0, 3, 9], 14, 8]];
/** Les deux bouts de la piste, la table du conseil, la tribune des élèves. */
export const PISTE_X = 0.82;
export const SIEGE = { y: 0.34, z: -3.95, pas: 1.16 } as const;
export const TRIBUNE = { y: 2.62, z: -4.95 } as const;
/** Le rang des bougies, devant la piste : à gauche ses touches, à droite celles du champion. */
export const BOUGIES = { z: 1.02, x: 0.34, pas: 0.27 } as const;
