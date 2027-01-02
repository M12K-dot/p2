import { BufferGeometry, Color, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";
import type { Rendu } from "../trois-d/rendu";
import { relief } from "./ile";

const VAGUES = /* glsl */ `float vague(vec2 p,float t){return .055*sin(p.x*.9+t*.9)+.04*sin(p.y*1.5-t*1.15+p.x*.5)+.022*sin(p.x*2.7-p.y*1.9+t*1.9);}`;
/** Hauteur de l'eau sous un radeau : la même houle que le nuanceur. */
export const houle = (x: number, z: number, t: number) => 0.055 * Math.sin(x * 0.9 + t * 0.9) + 0.04 * Math.sin(z * 1.5 - t * 1.15 + x * 0.5) + 0.022 * Math.sin(x * 2.7 - z * 1.9 + t * 1.9);
/** La mer : une seule surface, serrée près de l'île, qui connaît son fond. Écume au bord, turquoise sur le sable, reflet du phare et du soleil. */
export function mer(r: Rendu, temps: { value: number }) {
  const N = r.r.niveau === "legere" ? 56 : 92, pos: number[] = [], fond: number[] = [], idx: number[] = [], e = (k: number, L: number) => { const u = (k / N) * 2 - 1; return Math.sign(u) * (Math.abs(u) * 0.28 + Math.abs(u) ** 3.2 * 0.72) * L; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = e(i, 42), z = e(j, 34) + 2; pos.push(x, 0, z); fond.push(-relief(x, z)); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("fond", new Float32BufferAttribute(fond, 1)); g.setIndex(idx);
  const u = { uT: temps, uNuit: { value: 0 }, uPhare: { value: 0 }, uAngle: { value: 0 }, uTempete: { value: 0 }, uReflet: r.reflet, uRefletOn: r.refletOn, uEcran: r.ecran, uLoin: { value: new Color(0.9, 0.5, 0.32) } };
  const m = new ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: `attribute float fond;uniform float uT,uTempete;varying vec3 vP;varying float vF;${VAGUES}void main(){vec3 p=position;vF=fond;p.y+=vague(p.xz,uT)*(1.+uTempete)*smoothstep(-.05,.6,fond);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT,uNuit,uPhare,uAngle,uRefletOn,uTempete;uniform sampler2D uReflet;uniform vec2 uEcran;uniform vec3 uLoin;varying vec3 vP;varying float vF;${VAGUES}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float d(vec2 p){return vague(p,uT)*(1.+uTempete)+.03*n(p*2.3+vec2(uT*.5,-uT*.35))+.016*n(p*6.1+vec2(-uT*.8,uT*.6));}
void main(){if(vF<-.12)discard;vec2 p=vP.xz;float e=.07;vec3 N=normalize(vec3(d(p-vec2(e,0))-d(p+vec2(e,0)),2.*e,d(p-vec2(0,e))-d(p+vec2(0,e)))),V=normalize(cameraPosition-vP),R=reflect(-V,N);R.y=abs(R.y);
float jour=1.-.86*uNuit,prof=1.-exp(-max(vF,0.)*2.6);vec3 eau=mix(vec3(.16,.5,.46),vec3(.012,.085,.14),prof)*jour;eau+=vec3(.02,.12,.11)*max(0.,vague(p,uT)*9.)*jour;
vec3 ciel=mix(vec3(.95,.5,.3),vec3(.16,.2,.42),smoothstep(0.,.55,R.y))*jour;vec2 s=gl_FragCoord.xy/uEcran+N.xz*.09;if(uRefletOn>.5)ciel=mix(ciel,texture2D(uReflet,vec2(1.-s.x,s.y)).rgb,.8);
float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 c=mix(eau,ciel,clamp(F*1.15+.05,0.,1.));vec3 S=normalize(vec3(-.42,.3,-.86));float g=pow(max(dot(R,S),0.),190.)*2.4+pow(max(dot(R,S),0.),22.)*.1;c+=vec3(1.,.62,.32)*g*jour*(1.-uTempete*.7);
float b=n(p*3.1+uT*.25)*.5+n(p*8.+vec2(uT*.3,-uT*.4))*.5,bord=smoothstep(.34+.1*sin(uT*.8+p.x),.0,vF)*smoothstep(.3,.62,b+.25*(1.-vF*3.)),lig=smoothstep(.06,.0,abs(vF-.3-.16*sin(uT*.55+p.x*.8)))*smoothstep(.42,.7,b);float cr=smoothstep(.085,.13,d(p))*smoothstep(.5,.8,b)*(.35+uTempete);c=mix(c,vec3(.92,.9,.84)*(.25+.75*jour),clamp(bord*.9+lig*.55+cr*.5,0.,1.));
float a=atan(p.x,-(p.y+12.3)),L=length(p-vec2(0.,-12.3)),k=cos(a-uAngle);c+=vec3(1.,.72,.34)*uPhare*smoothstep(.985,1.,k)*.5/(1.+L*.05);
float f=smoothstep(16.,40.,length(vP-cameraPosition));c=mix(c,uLoin*jour,f*.85);gl_FragColor=vec4(c,1.);}` });
  const x = new Mesh(g, m); x.frustumCulled = false; x.renderOrder = -1; return { mesh: x, u, detruit() { g.dispose(); m.dispose(); } };
}
