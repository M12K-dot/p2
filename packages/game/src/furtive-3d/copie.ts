import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Un bureau vu par des élèves hauts comme une gomme : la feuille géante, le sous-main de cuir vert, le bois autour. */
const BOIS = /* glsl */ `void main(){vec2 p=vUv*8.;float l=floor(p.y/2.),g=fbm(vec2(p.x*1.4+l*7.,p.y*13.),512.),n=fbm(vUv*5.,5.);vec3 c=mix(vec3(.3,.15,.08),vec3(.56,.32,.17),g)*(.75+.4*n);float j=smoothstep(0.,.02,fract(p.y/2.))*smoothstep(1.,.98,fract(p.y/2.));c*=mix(.4,1.,j);gl_FragColor=vec4(c,clamp(.2+n*.25,0.,1.));}`;
/** Les lignes, la marge rouge, les carreaux pâles, le cuir et son filet d'or : tout est tracé sur la même surface. */
const FEUILLE = /* glsl */ `{vec2 p=vLoc.xz;vec2 a=abs(p-vec2(0.,.2));float cu=step(a.x,6.6)*step(a.y,6.6);if(cu>.5){base=mix(vec3(.02,.12,.085),vec3(.035,.2,.14),q.r)*(.8+.4*dt_g);rough=.5;float f=abs(max(a.x,a.y)-6.3);base=mix(base,vec3(.62,.42,.12),smoothstep(.045,.03,f));}
vec2 r=mat2(.9994,-.0349,.0349,.9994)*(p-vec2(0.,.15));vec2 b=abs(r);if(b.x<4.9&&b.y<5.3){base=mix(vec3(.66,.6,.49),vec3(.8,.75,.63),smoothstep(6.,1.5,length(r)))*(.9+.14*dt_g);rough=.86;float z=fract(r.y/.34)*.34,x=fract(r.x/.34)*.34;base=mix(base,vec3(.45,.6,.78),.55*smoothstep(.02,.008,min(z,.34-z)));base=mix(base,vec3(.6,.7,.82),.25*smoothstep(.014,.005,min(x,.34-x)));base=mix(base,vec3(.75,.12,.08),.7*smoothstep(.022,.01,abs(r.x+4.1)));base*=mix(.72,1.,smoothstep(0.,.1,min(4.9-b.x,5.3-b.y)));}
else{float o=max(b.x-4.9,b.y-5.3);base*=mix(.45,1.,smoothstep(0.,.5,o));}}`;
/** Derrière : la salle d'examen la nuit, une haute fenêtre et la lune, flous comme vus de très près. */
const SALLE = /* glsl */ `void main(){vec2 u=vUv;vec3 c=mix(vec3(.05,.045,.07),vec3(.11,.085,.11),u.y);for(int i=0;i<3;i++){vec2 o=vec2(.2+.3*float(i),.56),d=abs(u-o);float f=smoothstep(.095,.07,d.x)*smoothstep(.34,.3,d.y);float b=smoothstep(.0,.012,abs(d.x))*smoothstep(0.,.02,abs(fract((u.y-.1)*4.)-.5)-.0);vec3 n=mix(vec3(.16,.24,.5),vec3(.4,.52,.85),u.y);n+=vec3(.9,.9,.8)*smoothstep(.06,.03,length((u-vec2(.53,.74))*vec2(2.4,1.)))*1.2;c=mix(c,n*mix(.35,1.,b),f);}gl_FragColor=vec4(c,.9);}`;
export const COPIE: PlanLieu = { nom: "copie", sol: BOIS, pasSol: 8, trace: FEUILLE, mur: SALLE, tailleMur: [44, 20], cone: 0.05, poussiere: { boite: [[-5, 0.3, -5], [5, 6, 5.5]], c: 0xffe2b0 }, ombre: [4, 24] };
export const REFLETS_COPIE: Carte[] = [[0xffe2b0, 18, [-5, 8, 6], 3, 3], [0xffc070, 7, [-4, 5, -6], 4, 2], [0x6f8fe0, 5, [5, 5, -9], 3, 5], [0x1f5a44, 0.9, [0, -1, 0], 20, 20], [0x4a3426, 0.7, [0, 3, 12], 20, 8]];
/** Le sablier compte les manches ; le tampon attend au-dessus de la copie. */
export const SABLIER = { x: 3.3, z: -6.1, h: 3.4 } as const;
export const TAMPON = { x: 0, y: 7.4, z: -0.2 } as const;
