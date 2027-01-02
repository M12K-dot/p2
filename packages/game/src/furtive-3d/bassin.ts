import type { Carte, PlanLieu } from "../trois-d/lieu";

/** L'encre : noire, lisse, un peu violette là où les lampes du fond la traversent. */
const ENCRE = /* glsl */ `void main(){float n=fbm(vUv*5.,5.),m=fbm(vUv*13.+2.,13.);float w=fbm(vUv*3.+vec2(n,m)*.55,3.),v=pow(1.-abs(w*2.-1.),9.);vec3 c=mix(vec3(.03,.016,.07),vec3(.15,.045,.3),smoothstep(.4,.72,n))*(.8+.4*m)+vec3(.34,.07,.5)*v*.55;gl_FragColor=vec4(c,clamp(.03+.1*smoothstep(.55,.8,m),0.,1.));}`;
/** Les lampes noyées le long du bassin font une lueur qui s'éteint vers le milieu. */
const FOND = /* glsl */ `{float l=0.;for(int i=0;i<5;i++){vec2 o=vec2(3.5,6.-float(i)*3.);l+=exp(-length((vec2(abs(vLoc.x),vLoc.z)-o)*vec2(1.,.8))*1.9);}base+=vec3(.5,.08,.62)*l*.55;}`;
/** Le fond de la piscine : carreaux verts, trois hautes baies en arc, une frise, l'horloge. */
const CARREAUX = /* glsl */ `float bt(vec2 p){vec2 f=fract(p),b=vec2(.045);vec2 a=smoothstep(vec2(0.),b,f)*smoothstep(vec2(0.),b,1.-f);return a.x*a.y;}
void main(){vec2 p=vUv*vec2(16.,9.);float j=bt(p/.24);vec2 id=floor(p/.24);vec3 c=mix(vec3(.16,.46,.42),vec3(.24,.58,.52),h21(id))*(.8+.3*fbm(vUv*6.,6.));if(p.y<1.45)c=mix(vec3(.09,.25,.3),vec3(.12,.32,.36),h21(id));if(abs(p.y-1.56)<.12)c=vec3(.86,.72,.36);if(abs(p.y-7.7)<.24)c=mix(vec3(.9,.86,.72),vec3(.75,.24,.14),step(.5,fract(p.x/.96+.0)));c*=mix(.42,1.,j);float r=.18+.5*(1.-j);
for(int i=0;i<3;i++){float x=p.x-(3.4+float(i)*4.6);float h=5.1;float d=p.y<h?abs(x)-1.25:length(vec2(x,p.y-h))-1.25;if(p.y>2.3){if(d<.16&&d>0.){c=vec3(.88,.84,.72)*(.8+.3*fbm(p*.4,64.));r=.7;}if(d<=0.){vec3 n=mix(vec3(.95,.5,.34),vec3(.24,.2,.5),smoothstep(2.3,6.3,p.y));n+=vec3(.5,.25,.1)*smoothstep(1.4,0.,abs(x+.3))*smoothstep(4.4,2.4,p.y);float m=min(smoothstep(.0,.035,abs(fract(x/.62+.5)-.5)*.62-.0),smoothstep(.0,.035,abs(fract((p.y-2.3)/.9+.5)-.5)*.9));c=n*1.25*mix(.12,1.,m);r=.1;}}}gl_FragColor=vec4(c,clamp(r,0.,1.));}`;
/** Les murs de côté : les mêmes carreaux, sans baies. */
const COTE = /* glsl */ `float bt(vec2 p){vec2 f=fract(p),b=vec2(.045);vec2 a=smoothstep(vec2(0.),b,f)*smoothstep(vec2(0.),b,1.-f);return a.x*a.y;}void main(){vec2 p=vUv*vec2(20.,9.);float j=bt(p/.24);vec2 id=floor(p/.24);vec3 c=mix(vec3(.15,.43,.4),vec3(.22,.55,.5),h21(id));if(p.y<1.45)c=mix(vec3(.09,.25,.3),vec3(.12,.32,.36),h21(id));if(abs(p.y-1.56)<.12)c=vec3(.86,.72,.36);c*=mix(.42,1.,j);gl_FragColor=vec4(c,clamp(.18+.5*(1.-j),0.,1.));}`;
export const BASSIN: PlanLieu = { nom: "bassin", sol: ENCRE, pasSol: 9, trace: FOND, miroir: 3, mur: CARREAUX, tailleMur: [16, 9], toile: COTE, tailleToile: [20, 9], origineToile: [0, 4.5, 0], cone: 0.04, rais: [{ de: [-4.6, 6.2, -9], a: [-2, 0, -1], r0: 0.9, r1: 1.6, c: [1.2, 0.6, 0.35], force: 0.14 }, { de: [0, 6.2, -9], a: [0.6, 0, 0], r0: 0.9, r1: 1.6, c: [1.2, 0.6, 0.35], force: 0.12 }], poussiere: { boite: [[-4, 0.1, -8], [4, 5, 5]], c: 0xffc8a0 }, ombre: [4, 22] };
export const REFLETS_BASSIN: Carte[] = [[0xffe0b0, 9, [3, 8, 5], 3, 3], [0xff8a5a, 0.8, [0, 6, -10], 12, 4], [0x9a3ae0, 3, [-4, 0.2, 0], 1, 12], [0x9a3ae0, 3, [4, 0.2, 0], 1, 12], [0x2f7a70, 1, [0, 4, 9], 16, 8]];
/** Là où l'élève se tient, et les trois pas qui s'offrent à lui : prudent, franc, osé. */
export const ICI = [0, 0, 1.55] as const;
export const PAS3 = [[-0.98, 0, 0.1], [1.02, 0, -0.85], [0.02, 0.62, -2.5]] as const;
/** Les autres, chacun sur son couloir ; puis le bord du fond, pour ceux qui sont tombés. */
export const RANGS = [[-1.72, 0, 1.05], [1.78, 0, 1], [-2.05, 0, -1.5], [2.1, 0, -1.9], [-1.25, 0, -2.9], [1.4, 0, -3.3], [-2.5, 0, -3.5], [2.6, 0, -3.7]] as const;
export const BORD = { y: 0.34, z: -6.35 } as const;
