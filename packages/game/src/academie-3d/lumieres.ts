import { AdditiveBlending, CircleGeometry, type BufferAttribute, Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { BRUIT } from "../trois-d/matiere";

type U = Record<string, { value: number }>;
/** Le disque de lumière d'un sceau : il se trace comme au compas, puis ses graduations tournent. Rayon 1. */
export function disque(couleur: Color, temps: { value: number }): { m: Mesh; u: { trace: { value: number }; force: { value: number }; fond: { value: number } }; detruit(): void } {
  const u = { c: { value: couleur }, temps, trace: { value: 1 }, force: { value: 0 }, fond: { value: 0.66 } }, g = new PlaneGeometry(2.9, 2.9), mat = new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, side: DoubleSide, toneMapped: false, vertexShader: "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform vec3 c;uniform float temps;uniform float trace;uniform float force;uniform float fond;
float an(float r,float R,float e){float w=fwidth(r);return 1.-smoothstep(e,e+w*1.4,abs(r-R));}
void main(){float r=length(v);if(r>1.44)discard;float nuit=fond*(1.-smoothstep(.9,.94,r));if(force<.004&&nuit<.01)discard;float a=atan(v.x,v.y)/6.2831853;a=fract(a+1.);float vu=1.-smoothstep(trace-.002,trace+.004,a);if(trace>.999)vu=1.;
float t=fract(a*5.+temps*.05),q=fract(a*60.-temps*.35);float m=an(r,1.2,.011)*vu+an(r,.66,.007)*vu*.7+an(r,1.29,.005)*step(.12,t)*vu*.8;
m+=step(1.215,r)*step(r,1.27)*(1.-smoothstep(.16,.2,abs(q-.5)))*vu*.65;
vec2 p=vec2(fract(a*5.+.5)-.5,r-1.2);float k=max(abs(p.x)*6.2831853*.24-max(0.,.13-p.y)*.5,abs(p.y-.06)-.075);m+=(1.-smoothstep(0.,fwidth(k)*1.4,k))*vu*.9;
float tete=trace<.999?exp(-pow(length(v-1.2*vec2(sin(trace*6.2831853),cos(trace*6.2831853)))*9.,2.)):0.;
float h=exp(-pow((r-1.2)*6.5,2.))*.16*vu+exp(-r*r*2.6)*.2*smoothstep(0.,1.,trace);gl_FragColor=vec4((c*(m*1.9+h)+vec3(1.,.97,.85)*tete*5.)*force+c*.035*nuit*(1.+.8*(1.-r)),nuit);}` }), m = new Mesh(g, mat); m.renderOrder = 4; return { m, u, detruit() { g.dispose(); mat.dispose(); } };
}
/** Toutes les flammes des bougies en un seul tirage. `force[i]` : 0 éteinte, 1 allumée ; la scène la fait glisser. */
export function flammes(p: [number, number, number][], temps: { value: number }): { m: Mesh; force: Float32Array; majeur(): void; detruit(): void } {
  const q = new PlaneGeometry(1, 1), g = new InstancedBufferGeometry(); g.index = q.index; g.setAttribute("position", q.getAttribute("position")); g.setAttribute("uv", q.getAttribute("uv")); const P = new Float32Array(p.length * 3); p.forEach((v, i) => P.set(v, i * 3)); const force = new Float32Array(p.length).fill(1), at = new InstancedBufferAttribute(force, 1); g.setAttribute("lieu", new InstancedBufferAttribute(P, 3)); g.setAttribute("force", at); g.instanceCount = p.length;
  const mat = new ShaderMaterial({ uniforms: { temps }, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, vertexShader: "attribute vec3 lieu;attribute float force;varying vec2 u;varying float f;varying float s;uniform float temps;void main(){u=uv*2.-1.;f=force;s=fract(lieu.x*7.3+lieu.z*3.1);vec4 v=viewMatrix*vec4(lieu,1.);v.xy+=position.xy*.62;v.z+=.05;gl_Position=projectionMatrix*v;}",
    fragmentShader: `varying vec2 u;varying float f;varying float s;uniform float temps;${BRUIT}void main(){if(f<.01)discard;vec2 p=u/.62*.31*3.1;float vac=.86+.14*vn(vec2(temps*6.+s*40.,s*9.),64.);float y=p.y/max(.3,f*vac)+.12;float pen=(vn(vec2(temps*2.3+s*30.,y*1.3),64.)-.5)*.22*max(0.,y);float l=.105*sqrt(max(0.,y+.02))*(1.-smoothstep(.1,.5,y))*2.1;float d=abs(p.x+pen)/max(l,.001);float corps=(1.-smoothstep(.35,1.,d))*step(0.,y)*step(y,.52);vec3 c=mix(vec3(1.,.38,.08),vec3(1.,.86,.5),(1.-d)*(1.-smoothstep(.1,.42,y)*.6));c=mix(vec3(.15,.3,1.),c,smoothstep(0.,.07,y));
float r=length(p-vec2(0.,.06));float h=.085*exp(-r*r*14.)+.03*exp(-r*r*3.2);float bord=smoothstep(1.,.55,length(u));gl_FragColor=vec4((c*corps*5.2+vec3(1.,.46,.16)*h*vac*1.5)*f*bord,1.);}` });
  const m = new Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; return { m, force, majeur() { at.needsUpdate = true; }, detruit() { g.dispose(); mat.dispose(); q.dispose(); } };
}
/** Le ciel derrière l'ouverture : la grande lune de la saison des pluies, ses nuages, puis l'aube. */
export function ciel(centre: Vector3, r: number, temps: { value: number }): { m: Mesh; u: { aube: { value: number }; force: { value: number } }; detruit(): void } {
  const u = { temps, aube: { value: 0 }, force: { value: 1 } }, g = new CircleGeometry(r, 64), mat = new ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform float temps;uniform float aube;uniform float force;${BRUIT}void main(){vec2 p=v;float d=length(p-vec2(0.,.42));vec2 q=vec2(p.x*.42+temps*.012,p.y*.95);float n=fbm(q*2.+fbm(q*2.3+5.,64.)*1.2+20.,64.),b=fbm(vec2(p.x*.5-temps*.02,p.y*1.5)*2.+40.,64.);
vec3 nuit=mix(vec3(.006,.04,.05),vec3(.014,.1,.12),smoothstep(-2.6,1.6,p.y));nuit+=vec3(.06,.24,.25)*exp(-d*d*.26);float lune=smoothstep(2.06,2.,d);float cr=fbm(p*1.1+9.,64.)*.5+fbm(p*2.6+3.,64.)*.5;vec3 l=mix(vec3(.42,.66,.62),vec3(1.,.97,.82),smoothstep(.28,.66,cr))*(.7-.16*smoothstep(1.,2.05,d));nuit=mix(nuit,l,lune);
float nu=smoothstep(.5,.78,n);nuit=mix(nuit,vec3(.016,.08,.09)+vec3(.24,.42,.38)*exp(-d*d*.5)*(1.-nu*.5),nu*.6);float ba=smoothstep(-1.1,-2.5,p.y+b*.9);nuit=mix(nuit,vec3(.06,.22,.22),ba*.55);
vec3 jour=mix(vec3(.95,.34,.15),vec3(.26,.36,.44),smoothstep(-2.4,2.6,p.y+n*.8));jour+=vec3(1.3,.72,.3)*exp(-pow(length(p-vec2(0.,-1.5))*.62,2.));jour=mix(jour,vec3(1.05,.5,.36),nu*.5);gl_FragColor=vec4(mix(nuit,jour,aube)*force,1.);}` }), m = new Mesh(g, mat); m.position.copy(centre); return { m, u, detruit() { g.dispose(); mat.dispose(); } };
}
/** Brume couchée sur les marches. */
export function brume(r: number, y: number, c: Color, temps: { value: number }): { m: Mesh; u: U; detruit(): void } {
  const u = { temps, c: { value: c }, force: { value: 0.5 } }, g = new PlaneGeometry(r * 2, r * 2), mat = new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 v;uniform vec3 c;uniform float temps;uniform float force;${BRUIT}void main(){float r=length(v);float n=fbm(v*3.+vec2(temps*.05,-temps*.03)+20.,64.)*fbm(v*5.-vec2(temps*.04,0.)+30.,64.);gl_FragColor=vec4(c*n*force*smoothstep(1.,.25,r)*2.2,1.);}` }), m = new Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 3; return { m, u: u as unknown as U, detruit() { g.dispose(); mat.dispose(); } };
}

/**
 * Ce qu'il y a derrière l'équipe, hors du champ de netteté : une colonnade, des bouquets de bougies, une lucarne de lune.
 * Peint par nuanceur sur un demi-cylindre, on ne le voit que dans les gros plans. `teinte` : la lumière froide du lieu.
 */
export function arriere(centre: Vector3, rayon: number, haut: number, temps: { value: number }, teinte = new Color(0.1, 0.42, 0.44), chaud = new Color(1, 0.5, 0.2)): { m: Mesh; u: { force: { value: number } }; detruit(): void } {
  const u = { temps, force: { value: 1 }, froid: { value: teinte }, chaud: { value: chaud } }, g = new PlaneGeometry(Math.PI * 0.72, haut, 40, 1), at = g.getAttribute("position") as BufferAttribute; for (let i = 0; i < at.count; i++) { const a = at.getX(i); at.setXYZ(i, Math.sin(a) * rayon, at.getY(i), Math.cos(a) * rayon); } g.computeBoundingSphere(); const mat = new ShaderMaterial({ uniforms: u, side: DoubleSide, toneMapped: false, depthWrite: true, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 v;uniform float temps;uniform float force;uniform vec3 froid;uniform vec3 chaud;${BRUIT}
float rond(vec2 p,vec2 c,float r,float e){return 1.-smoothstep(r-e,r+e,length(p-c));}
void main(){float L=${(rayon * Math.PI * 0.72).toFixed(2)},H=${haut.toFixed(2)};vec2 p=vec2((v.x-.5)*L,v.y*H);vec3 c=froid*.035*(.5+fbm(p*.5+7.,64.))+froid*.1*exp(-p.y*1.1);
float k=p.x/2.15,i=floor(k+.5),x=(k-i)*2.15;float fond=exp(-pow(x/.95,2.)*1.4);float arc=1.-smoothstep(-.25,.35,p.y-3.3-sqrt(max(0.,1.-x*x))*.6);c+=froid*.3*(1.-exp(-x*x*.8))*arc*smoothstep(-.2,1.6,p.y)*(.7+.3*vn(vec2(i*3.1,1.),64.));
float col=1.-smoothstep(.26,.44,abs(x));float bord=exp(-pow((x+.3)*6.,2.))*.85+exp(-pow((x-.3)*6.,2.))*.35;c=mix(c,froid*.05,col*.85);c+=froid*bord*.55*smoothstep(0.,1.2,p.y)*(1.-smoothstep(3.6,5.2,p.y));c+=chaud*exp(-pow((x-.24)*7.,2.))*exp(-pow((p.y-1.)*.9,2.))*.3;
vec2 m=p-vec2(-2.3*sign(1.),4.35);c+=froid*2.1*(1.-smoothstep(.62,.95,length(m)))*.8+froid*.32*exp(-dot(m,m)*.5);m=p-vec2(4.3,4.35);c+=froid*1.2*(1.-smoothstep(.5,.85,length(m)))*.7;
for(int q=0;q<26;q++){float n=float(q),h=fract(sin(n*12.989)*437.58),h2=fract(sin(n*78.23+2.)*937.3),gr=floor(n/5.);float gx=(fract(sin(gr*4.7+1.3)*91.7)-.5)*L*.92;vec2 o=vec2(gx+(h-.5)*1.5,.55+h2*1.35+mod(n,5.)*.12);float r=.085+.1*h2,va=.82+.18*vn(vec2(temps*3.+n*9.,n),64.);float d=length(p-o);c+=chaud*va*((1.-smoothstep(r*.72,r*1.12,d))*(.85+.35*smoothstep(r*.5,r,d))+.1*exp(-d*d*9.));}
c*=.72*mix(.16,1.,smoothstep(-.1,1.5,p.y));gl_FragColor=vec4(c*force,1.);}` }), m = new Mesh(g, mat); m.position.set(centre.x, centre.y + haut / 2, centre.z); return { m, u, detruit() { g.dispose(); mat.dispose(); } };
}
