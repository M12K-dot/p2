import type { MeshStandardMaterial } from "three";

/**
 * Les matières propres à l'Académie, dessinées par pixel : elles donnent du détail sans un octet de plus. Elles se greffent à
 * la suite du sol de chaque lieu (`PlanLieu.trace`), et ne touchent donc pas au code commun. Dans l'atelier, une matière `mat`
 * dont `e` dépasse 0,17 porte ici son numéro : 4 roche, 5 feuillage, 6 herbe, 7 frise gravée, 8 grand sceau, 9 nuage,
 * 10 fougère, 11 sceau brodé, 12 écorce, 13 bouquet de feuilles, 14 étendard. Ses deux autres réglages (rugosité, métal) servent alors de coordonnées ou de dosage.
 */
const CORPS = /* glsl */ `if(mo==8&&vMat.z>.17){int su=int(vMat.z*20.+.5);vec3 P=vLoc;vec2 uv=vMat.yx;metal=0.;rough=.9;
#define HS(p) fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453)
#define TRAIT(d,l) (1.-smoothstep(l,l+fw,abs(d)))
float nd=abs(dot(normalize(vNormal),normalize(vViewPosition)));
if(su==4){float s=.5+vMat.x*3.;vec4 a=tri(P*.11*s,pw),b=tri(P*.47*s+.3,pw);float y=P.y*1.15*s+(a.g-.5)*1.5+(b.g-.5)*.5+.16*sin(P.x*.9+P.z*1.3),st=fract(y),id=HS(vec2(floor(y),3.)),jo=smoothstep(0.,.09,st)*(1.-smoothstep(.93,1.,st)),y2=y*4.+b.g*1.2,i2=HS(vec2(floor(y2),8.));
  float x=(pw.x>pw.z?P.z:P.x)*.55*s*(.7+.6*id)+id*9.+(b.g-.5)*1.3+(a.g-.5)*2.,jx=smoothstep(0.,.05,abs(fract(x)-.5)),ib=HS(vec2(floor(x+.5),floor(y)));
  float to=clamp(id*.75+ib*.35+(b.g-.5)*.8-.05,0.,1.);base*=mix(vec3(.5,.42,.43),vec3(2.1,1.95,1.7),to*to)*mix(.74,1.14,i2)*mix(.5,1.,jo)*mix(.62,1.,jx)*mix(.86,1.1,b.a);
  float mu=smoothstep(.5,.74,vLn.y+(b.g-.5)*1.9)*vMat.y;base=mix(base,mix(vec3(.07,.15,.02),vec3(.27,.42,.07),clamp(b.a*.5+a.g*.8-.2,0.,1.)),mu);hB=(jo*1.5+jx*1.1+ib*1.6+i2*.35)*(1.-mu)+b.g*1.4;}
else if(su==5){vec3 an=abs(vLn);vec2 u=an.y>max(an.x,an.z)?P.xz:an.x>an.z?P.zy:P.xy;float k=2.+vMat.x*22.,pr=-1.,ee=0.,hh=0.,ne=0.;vec2 q0=u*k;float fl=smoothstep(.22,.7,length(fwidth(q0)));
  for(int l=0;l<2;l++){vec2 q=q0*(1.+.27*float(l))+float(l)*7.3-.5,i0=floor(q);for(int n=0;n<4;n++){vec2 i=i0+vec2(float(n&1),float(n>>1)),h=vec2(HS(i+float(l)*3.1),HS(i*1.7+9.2)),d=q-i-(h-.5)*.7;float t=h.x*6.283,c=cos(t),s=sin(t);d=vec2(d.x*c+d.y*s,d.y*c-d.x*s);float w=.36*(1.-.55*d.x),e=1.-d.x*d.x*2.4-(d.y*d.y)/(w*w);float z=h.y+float(1-l)*.5;if(e>0.&&z>pr){pr=z;ee=e;hh=h.y;ne=smoothstep(.0,.06,abs(d.y));}}}
  float vu=pr>0.?1.:0.;if(vu<.5&&fl<.6&&nd<.2+.5*vMat.y)discard;vec3 f=mix(base*.26,base*mix(.72,1.5,hh)*(.72+.4*sqrt(ee))*mix(1.18,1.,ne),vu);f=mix(f,f*vec3(1.28,1.08,.62),vu*smoothstep(.7,1.,hh));base=mix(f,base*.92,fl);base*=mix(.9,1.14,tri(P*.4,pw).g);rough=.72;hB=(vu*(.5+hh*.9)+ee*.35)*(1.-fl);}
else if(su==13){float pr=-1.,ee=0.,hh=0.;vec2 q0=(uv-.5)*7.;for(int l=0;l<2;l++){vec2 q=q0+float(l)*.5-.5,i0=floor(q);for(int n=0;n<4;n++){vec2 i=i0+vec2(float(n&1),float(n>>1)),h=vec2(HS(i+float(l)*3.1+floor(P.xy)),HS(i*1.7+9.2)),d=q-i-(h-.5)*.7,ce=i+(h-.5)*.7-float(l)*.5+.5;if(length(ce)>2.6+h.x*.8)continue;float t=atan(ce.y,ce.x)+(h.x-.5)*1.6,c=cos(t),s=sin(t);d=vec2(d.x*c+d.y*s,d.y*c-d.x*s);float w=.38*(1.-.55*d.x),e=1.-d.x*d.x*1.7-(d.y*d.y)/(w*w),z=h.y+float(1-l)*.5;if(e>0.&&z>pr){pr=z;ee=e;hh=h.y;}}}
  if(pr<0.)discard;base*=mix(.62,1.5,hh)*(.7+.4*sqrt(ee))*mix(.72,1.15,uv.y);base=mix(base,base*vec3(1.28,1.08,.62),smoothstep(.7,1.,hh));rough=.72;hB=hh*.9+ee*.35;}
else if(su==6){float x=uv.x*9.,al=0.,t=0.;for(int n=-1;n<2;n++){float i=floor(x)+float(n),h=HS(vec2(i,floor(P.x*3.)+2.)),H=.5+.5*h,c=i+.5+(h-.5)*.6+(HS(vec2(i,8.))-.5)*2.2*uv.y*uv.y,w=.34*(1.-uv.y/H);if(uv.y<H&&abs(x-c)<w){al=1.;t=h;}}if(al<.5)discard;base*=mix(.62,1.5,uv.y)*mix(.8,1.25,t);base.r*=1.+.35*uv.y*t;rough=.8;}
else if(su==10){float x=abs(uv.x-.5)*2.,L=sin(3.14*pow(clamp(uv.y,0.,1.),.62))*.98,f=fract(uv.y*13.-x*1.6),a=step(x,L)*step(abs(f-.5),.44*(1.-x/max(L,.01))+.06);if(x>.05&&a<.5)discard;base*=mix(.62,1.35,uv.y)*mix(1.25,.9,smoothstep(0.,.5,abs(f-.5)))*(1.-.25*step(x,.05));rough=.75;}
else if(su==7||su==8||su==11){float N=max(1.,floor(vTeinte.b*32.+.5)),yy=uv.y*(su==7?N:1.),m=floor(yy);vec2 q=vec2(uv.x,su==7?fract(yy):uv.y)*2.-1.;vec2 dq=fwidth(vec2(uv.x,yy))*2.;float fw=clamp(max(dq.x,dq.y),.004,.5),r=length(q),an=atan(q.x,q.y),o=0.;
  if(su==7){float k=mod(m,3.),b=abs(abs(q.x)-.9);o=max(TRAIT(b,.035),TRAIT(abs(q.x)-.78,.012));o=max(o,max(TRAIT(r-.64,.045),TRAIT(r-.5,.014)));float l=abs(q.x)+(1.-abs(q.y));o=max(o,(1.-smoothstep(.2,.2+fw,l)));
    float g=k<.5?pow(abs(q.x),.62)+pow(abs(q.y),.62)-.56:k<1.5?max(abs(q.x)*.866+q.y*.5,-q.y)-.2:abs(length(vec2(abs(q.x)+.2,q.y))-.42)-.03;o=max(o,k<1.5&&k>.5?TRAIT(g,.035):1.-smoothstep(0.,fw,g));}
  else{o=max(TRAIT(r-.93,.03),max(TRAIT(r-.86,.01),TRAIT(r-.6,.018)));float a5=fract(an/6.2831853*5.+.5)-.5,p=abs(a5)*6.2831853/5.;o=max(o,(1.-smoothstep(0.,fw,p*r-.16*(1.-r/.58)))*step(r,.58)*smoothstep(.1,.12,r));o=max(o,1.-smoothstep(.07,.07+fw,r));float a=fract(an/6.2831853*30.)-.5;o=max(o,TRAIT(a*.2094*r,.012)*step(.66,r)*step(r,mod(floor(an/6.2831853*30.),3.)<.5?.82:.74));}
  vec4 a=tri(P*.55,pw),b=tri(P*2.1,pw);vec3 or=vec3(.78,.47,.14)*mix(.72,1.12,b.g);if(su==11){if(o<.5)discard;base=or;metal=.55;rough=.5;}
  else{float ve=1.-smoothstep(0.,.02,abs(a.g-.5+.06*(b.g-.5)));base=vec3(vTeinte.r*vTeinte.r)*vec3(.82,1.,1.08)*mix(.75,1.25,b.g)+ve*.018;o*=mix(.78,1.,smoothstep(.3,.5,b.g));base=mix(base,or,o);metal=o*.9;rough=mix(.34+.2*b.g,.34,o);hB=-o*.9+b.g*.2;}}
else if(su==14){vec2 q=vec2(uv.x-.5,(uv.y-.58)*2.5)*2.9;float fw=clamp(fwidth(q.y)+fwidth(q.x),.01,.5)*.7,r=length(q),an=atan(q.x,q.y),a5=fract(an/6.2831853*5.+.5)-.5,o=max(TRAIT(r-.93,.035),TRAIT(r-.62,.02));o=max(o,(1.-smoothstep(0.,fw,abs(a5)*1.2566*r-.17*(1.-r/.6)))*step(r,.6));float a=fract(an/6.2831853*20.)-.5;o=max(o,TRAIT(a*.314*r,.016)*step(.7,r)*step(r,.84));vec2 e=abs(uv-.5);o=max(o,max(TRAIT(e.x-.455,.012),TRAIT(e.y-.478,.006)));float t=tri(P*4.,pw).a;base*=mix(.78,1.14,t);base=mix(base,vec3(.72,.42,.12),o);metal=o*.5;rough=mix(.82,.45,o);hB=t*.9*(1.-o)+o*.6;}
else if(su==9){vec4 a=tri(P*.16,pw),b=tri(P*.52+.2,pw);float n=a.g*.6+b.g*.4;if(nd<.55*smoothstep(.4,.62,b.g*.7+a.g*.3)-.04)discard;base*=mix(.9,1.06,n);rough=1.;hB=n*3.2;}
else if(su==12){vec3 q=vec3(P.x*2.,P.y*.35,P.z*2.);vec4 a=tri(q,pw),b=tri(P*1.3,pw);float f=abs(fract(a.g*3.2)-.5)*2.;base*=mix(.5,1.25,smoothstep(.1,.7,f))*mix(.8,1.2,b.g);float mu=smoothstep(.55,.8,b.g*.7+(1.-clamp(P.y*.4,0.,1.))*.5)*vMat.y;base=mix(base,vec3(.12,.22,.04),mu*.8);hB=f*1.4;}
`;
export const SURFACES = `}\nelse ${CORPS}`;
/** Les mêmes matières pour les pièces qui bougent. */
export function habille<M extends MeshStandardMaterial>(m: M): M {
  const base = m.onBeforeCompile.bind(m), cle = m.customProgramCacheKey(); m.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace("base*=mix(vec3(.5,.45,.45)", `${CORPS}}\nbase*=mix(vec3(.5,.45,.45)`); }; m.customProgramCacheKey = () => `${cle}-habit`; return m;
}
