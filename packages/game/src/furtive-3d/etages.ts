import type { Carte, PlanLieu } from "../trois-d/lieu";

/** L'école coupée en deux : cinq étages l'un sur l'autre, de la cour au toit. */
export const ETAGE = { h: 1.66, l: 2.5, fond: -1.25, bord: 0.85 } as const;
export const plancher = (f: number) => f * ETAGE.h;
/** La ligne va de -3 à 3 ; un cran vaut tant de mètres. */
export const CRAN = 0.56;
export const CAMPS2 = ["#d0220e", "#0c8a6c"] as const;
const H = ETAGE.h.toFixed(3);
/** La cour de récréation : enrobé bleu-gris, marelle et lignes de jeu à la craie. */
const COUR = /* glsl */ `void main(){float n=fbm(vUv*6.,6.),m=fbm(vUv*40.,40.);vec3 c=mix(vec3(.3,.34,.42),vec3(.42,.46,.52),n)*(.86+.26*m);gl_FragColor=vec4(c,.92);}`;
const MARELLE = /* glsl */ `{vec2 q=vLoc.xz;float fw=fwidth(q.x)+.004;float l=0.;for(int i=0;i<5;i++){vec2 d=abs(q-vec2(-1.9+float(i)*.56,3.1));float e=max(d.x,d.y);l=max(l,1.-smoothstep(.018,.018+fw,abs(e-.27)));}float r=length(q-vec2(2.1,3.4));l=max(l,1.-smoothstep(.022,.022+fw,abs(r-.9)));l=max(l,(1.-smoothstep(.022,.022+fw,abs(q.y-2.)))*step(abs(q.x),4.4));base=mix(base,vec3(.93,.9,.8),l*(.55+.4*dt_g));}`;
/** Un grand ciel de mi-journée, ses nuages, et la ville au loin. */
const CIEL = /* glsl */ `void main(){vec2 p=vUv*vec2(40.,26.);vec3 c=mix(vec3(.62,.82,.95),vec3(.13,.4,.8),smoothstep(2.,22.,p.y));float n=fbm(vUv*vec2(7.,8.)+vec2(0.,.3),7.),m=fbm(vUv*vec2(17.,20.),17.);float k=smoothstep(.56,.7,n*.72+m*.3);float bas=smoothstep(.5,.66,fbm(vUv*vec2(7.,8.)+vec2(.02,.26),7.)*.72+m*.3);c=mix(c,mix(vec3(1.,.98,.95),vec3(.7,.78,.9),clamp(bas*1.2-.35,0.,1.)),k*.92);float v=0.;for(int i=0;i<3;i++){float e=float(i);float x=floor(p.x/(1.7-e*.25)+e*3.7);float h=(3.6-e*.9)+2.1*h21(vec2(mod(x,40.),e+2.));float s=step(p.y,h);vec3 t=mix(vec3(.56,.74,.86),vec3(.66,.6,.58),e*.45);c=mix(c,t,s);}gl_FragColor=vec4(c,1.);}`;
/** Le mur du fond de chaque étage, chacun son papier : brique, carrelage, bois du gymnase, boiserie, ciel du toit. */
const FONDS = /* glsl */ `void main(){vec2 p=vUv*vec2(5.,8.3);float f=floor(p.y/${H});vec2 q=vec2(p.x,p.y-f*${H});float n=fbm(vUv*vec2(9.,14.),16.);vec3 c=vec3(.93,.9,.82);float r=.9;
if(f<.5){vec2 b=vec2(q.x/.24+mod(floor(q.y/.09),2.)*.5,q.y/.09);vec2 g=fract(b);float j=smoothstep(.0,.06,min(g.x,1.-g.x))*smoothstep(.0,.14,min(g.y,1.-g.y));c=mix(vec3(.8,.76,.68),mix(vec3(.82,.52,.4),vec3(.9,.66,.52),h21(floor(b))),j);}
else if(f<1.5){vec2 g=fract(q/.16);float j=smoothstep(.0,.05,min(min(g.x,1.-g.x),min(g.y,1.-g.y)));vec2 id=floor(q/.16);c=mix(vec3(.72,.7,.6),mix(vec3(.96,.93,.84),vec3(.95,.8,.4),step(.5,fract((id.x+id.y)*.5))*step(q.y,.66)),j);r=mix(.8,.3,j);}
else if(f<2.5){float u=fract(q.x/.2);c=mix(vec3(.74,.52,.3),vec3(.88,.68,.43),h21(vec2(floor(q.x/.2),3.)))*(.85+.25*fbm(vec2(vUv.x*90.,vUv.y*6.),90.));c*=smoothstep(.0,.05,min(u,1.-u))*.4+.6;if(q.y>1.05)c=vec3(.72,.85,.92);if(abs(q.y-1.05)<.025)c=vec3(.96,.94,.88);r=.55;}
else if(f<3.5){float u=fract(q.x/.62)*.62;c=mix(vec3(.55,.5,.62),vec3(.64,.58,.7),step(.5,fract(q.x/.1)));if(q.y<.56){c=vec3(.5,.3,.18)*(.8+.3*n);float cd=min(min(u,.62-u),min(q.y-.05,.5-q.y));c*=.72+.28*smoothstep(.03,.05,abs(cd-.07)+.02);}r=.8;}
else{c=vec3(.94,.9,.8);if(q.y>.62)c=vec3(.8,.9,.97);}gl_FragColor=vec4(c*(.9+.16*n),r);}`;
export const ECOLE: PlanLieu = { nom: "etages", sol: COUR, pasSol: 6, trace: MARELLE, mur: CIEL, tailleMur: [40, 26], toile: FONDS, tailleToile: [5, 8.3], origineToile: [0, 4.15, 0], cone: 0, poussiere: { boite: [[-4, 0.5, -1], [4, 8.5, 3]], c: 0xfff2d0 }, ombre: [5, 30] };
export const REFLETS_ECOLE: Carte[] = [[0xfff2dc, 11, [-5, 9, 7], 4, 4], [0x9fd0ff, 2.6, [0, 12, 0], 16, 16], [0xbfe0ff, 1.6, [0, 4, 12], 18, 12], [0xe8c8a0, 0.9, [0, -6, 4], 16, 12]];
