import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Goudron de cour : grains, rustines, flaques. L'alpha garde la rugosité. Huit mètres, se répète. */
const GOUDRON = /* glsl */ `void main(){float a=fbm(vUv*5.,5.),b=fbm(vUv*40.+2.,40.),g=vn(vUv*420.,420.);vec3 c=mix(vec3(.27,.25,.28),vec3(.41,.38,.4),a)*(.9+.18*b);c*=.93+.13*smoothstep(.3,.9,g);float r=.9-.1*b;
  float f=smoothstep(.012,.0,abs(fbm(vUv*3.+5.,3.)-.5));c*=1.-.45*f;vec2 q=fract(vUv*2.+.3);float p=step(.3,q.x)*step(q.x,.72)*step(.55,q.y)*step(q.y,.8);c=mix(c,c*vec3(.72,.72,.78),p);
  float w=smoothstep(.55,.63,fbm(vUv*3.+9.,3.));r=mix(r,.04,w);c*=mix(1.,.5,w);gl_FragColor=vec4(c,clamp(r,.03,1.));}`;
/** Le ciel du soir : braise à l'horizon, violet en haut, nuages éclairés par dessous, premières étoiles, une lune. */
const CIEL = /* glsl */ `void main(){vec2 u=vec2((vUv.x-.5)*2.+.5,vUv.y*1.3);vec3 h=vec3(1.,.5,.22),m=vec3(.72,.27,.38),t=vec3(.13,.11,.3);vec3 c=mix(h,m,smoothstep(.12,.45,u.y));c=mix(c,t,smoothstep(.35,.95,u.y));
  float n=fbm(vec2(u.x*6.,u.y*16.)+2.,64.);float k=smoothstep(.52,.72,n)*smoothstep(.95,.3,u.y);c=mix(c,mix(vec3(1.,.55,.34),vec3(.4,.2,.38),smoothstep(.3,.7,u.y)),k*.75);
  float s=step(.9965,h21(floor(u*vec2(560.,280.))))*smoothstep(.55,.9,u.y);c+=s*.7;float d=length((u-vec2(.63,.8))*vec2(2.,1.));c=mix(c,vec3(1.,.95,.84),smoothstep(.036,.033,d));c+=vec3(.5,.4,.5)*exp(-d*16.)*.35;gl_FragColor=vec4(c,1.);}`;
/** Ligne de partage, marelle, rond central, à la craie et à la peinture. */
const LIGNES = /* glsl */ `float us=smoothstep(.15,.6,dt_g+q.r*.5),fw=fwidth(vLoc.z)+.004;float l=1.-smoothstep(.05,.05+fw,abs(vLoc.z+1.6));l=max(l,1.-smoothstep(.04,.04+fw,abs(length(vLoc.xz-vec2(0.,-1.6))-1.25)));base=mix(base,vec3(.72,.68,.6),l*us*.8);
vec2 mq=vec2(vLoc.x+2.,vLoc.z-.1)/.42;if(mq.y>-7.&&mq.y<1.&&abs(mq.x)<1.5){vec2 f=abs(fract(mq)-.5);float e=smoothstep(.44,.47,max(f.x,f.y))*(mod(floor(mq.y),3.)<.5?step(abs(mq.x),1.):step(abs(mq.x),.5));base=mix(base,vec3(.8,.72,.28),e*us*.7);}`;
export const COUR: PlanLieu = { nom: "cour", sol: GOUDRON, pasSol: 8, mur: CIEL, tailleMur: [68, 23], trace: LIGNES, cone: 0, poussiere: { boite: [[-6, 0.2, -9], [6, 5, 6]], c: 0xffc890 }, ombre: [7, 30] };
export const REFLETS_COUR: Carte[] = [[0xffdcae, 20, [4, 7, 6], 2.2, 2.2], [0xff8a4a, 1.6, [0, 1.5, -12], 24, 4], [0xa06ab0, 0.9, [0, 9, -8], 24, 9], [0x5a5090, 0.7, [0, 12, 4], 24, 20], [0xffc070, 5, [-5, 2.5, -11], 1.2, 1.6], [0xffc070, 5, [4, 4.5, -11], 1.2, 1.6], [0x443c42, 0.5, [0, -0.5, 0], 24, 24]];
