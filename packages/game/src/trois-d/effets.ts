import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { BRUIT } from "./matiere";

/** Cône de lumière visible dans la poussière. `a` : la lampe ; `b` : ce qu'elle éclaire. */
export function faisceau(a: Vector3, b: Vector3, r0: number, r1: number, couleur: Color, force: number, temps: { value: number }): Mesh {
  const n = 40, L = a.distanceTo(b), pos: number[] = [], t: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const q = (i / n) * Math.PI * 2; for (const k of [0, 1]) { const r = k ? r1 : r0; pos.push(Math.cos(q) * r, Math.sin(q) * r, k * L); t.push(i / n, k); } } for (let i = 0; i < n; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(t), 2)); g.setIndex(idx); const pente = (r1 - r0) / L;
  const m = new Mesh(g, new ShaderMaterial({ uniforms: { c: { value: couleur }, f: { value: force }, temps, pente: { value: pente } }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv;varying vec3 vN;varying vec3 vV;varying vec3 vW;uniform float pente;void main(){vUv=uv;vec3 n=normalize(vec3(position.xy,-pente*length(position.xy)));vN=normalMatrix*n;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vV=-v.xyz;gl_Position=projectionMatrix*v;}",
    fragmentShader: `varying vec2 vUv;varying vec3 vN;varying vec3 vV;varying vec3 vW;uniform vec3 c;uniform float f;uniform float temps;${BRUIT}void main(){float a=pow(abs(dot(normalize(vN),normalize(vV))),2.2);float b=(1.-smoothstep(.55,1.,vUv.y))*smoothstep(0.,.03,vUv.y)*(1.-.72*vUv.y);float q=.6+.8*vn(vW.xy*1.3+vec2(temps*.07,-temps*.04),64.)*vn(vW.zy*2.1-temps*.05,64.);float pr=smoothstep(.4,2.5,length(vV));gl_FragColor=vec4(c*f*a*b*q*pr,1.);}` }));
  m.position.copy(a); m.lookAt(b); m.frustumCulled = false; m.renderOrder = 5; return m;
}
/** Poussière en suspension, plus brillante dans la poursuite. */
export function poussiere(n: number, boite: [Vector3, Vector3], lampe: Vector3, vers: Vector3, ang: number, temps: { value: number }, dens: { value: number }, teinte: { value: Color }): Points {
  const p = new Float32Array(n * 3), s = new Float32Array(n), [a, b] = boite; for (let i = 0; i < n; i++) { const r = (k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; p[i * 3] = a.x + (b.x - a.x) * r(1); p[i * 3 + 1] = a.y + (b.y - a.y) * r(2); p[i * 3 + 2] = a.z + (b.z - a.z) * r(3); s[i] = r(4); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("s", new BufferAttribute(s, 1));
  const m = new Points(g, new ShaderMaterial({ uniforms: { temps, dens, l: { value: lampe }, d: { value: vers.clone().sub(lampe).normalize() }, co: { value: Math.cos(ang) }, c: teinte }, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
    vertexShader: "attribute float s;uniform float temps;uniform float dens;uniform vec3 l;uniform vec3 d;uniform float co;varying float v;void main(){vec3 p=position;p.x+=sin(temps*.13+s*40.)*.5;p.y+=sin(temps*.1+s*70.)*.35;p.z+=cos(temps*.11+s*50.)*.4;float q=dot(normalize(p-l),d);v=.1+smoothstep(co-.01,co+.05,q);vec4 w=viewMatrix*vec4(p,1.);v*=smoothstep(.5,1.6,-w.z)*(.55+.45*sin(temps*.9+s*90.));gl_PointSize=clamp(dens*(5.+9.*s)/-w.z,1.,9.*dens);gl_Position=projectionMatrix*w;}",
    fragmentShader: "varying float v;uniform vec3 c;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*v*smoothstep(.5,0.,r)*.55,1.);}" })); m.frustumCulled = false; m.renderOrder = 6; return m;
}

export type Grain = { p: Vector3; v: Vector3; vie: number; taille: number; c: Color; /** 0 étincelle étirée, 1 goutte d'encre, 2 fumée, 3 confetti, 4 onde, 5 éclat de lumière */ sorte: 0 | 1 | 2 | 3 | 4 | 5; poids?: number; frein?: number; grandit?: number; rebond?: boolean };
/** Un seul tirage pour toutes les particules : étincelles, encre, fumée, confettis, ondes de choc. */
export class Particules {
  readonly mesh: Mesh; private g: InstancedBufferGeometry; private a: InstancedBufferAttribute; private b: InstancedBufferAttribute; private c: InstancedBufferAttribute; private d: InstancedBufferAttribute; private l: (Grain & { age: number; rot: number })[] = [];
  constructor(private max: number) {
    const q = new PlaneGeometry(1, 1), g = (this.g = new InstancedBufferGeometry()); g.index = q.index; g.setAttribute("position", q.getAttribute("position")); g.setAttribute("uv", q.getAttribute("uv")); const at = (n: number) => new InstancedBufferAttribute(new Float32Array(max * n), n);
    g.setAttribute("a", (this.a = at(4))); g.setAttribute("b", (this.b = at(4))); g.setAttribute("c", (this.c = at(4))); g.setAttribute("d", (this.d = at(2))); g.instanceCount = 0;
    // alpha prémultiplié : une même passe sait ajouter de la lumière (alpha 0) et couvrir (alpha 1)
    this.mesh = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a;attribute vec4 b;attribute vec4 c;attribute vec2 d;varying vec2 u;varying vec4 k;varying vec2 e;void main(){u=uv*2.-1.;k=c;e=d;vec4 v=viewMatrix*vec4(a.xyz,1.);float s=d.x;
        if(s<.5){vec3 w=(viewMatrix*vec4(b.xyz,0.)).xyz;vec2 x=normalize(w.xy+1e-4);float L=a.w+length(w)*.028;v.xy+=x*position.x*L+vec2(-x.y,x.x)*position.y*a.w*.35;v.z+=w.z*.028*position.x;}
        else if(s>3.5&&s<4.5){v=viewMatrix*vec4(a.xyz+vec3(position.x,0.,position.y)*a.w*2.,1.);}
        else{float r=b.w,q=cos(r),w=sin(r);vec2 p=position.xy*a.w;if(s>2.5&&s<3.5)p.y*=.55*abs(cos(r*3.1))+.08;v.xy+=mat2(q,w,-w,q)*p;}
        gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 u;varying vec4 k;varying vec2 e;${BRUIT}void main(){float r=length(u),s=e.x,a=k.a;vec3 c=k.rgb;
        if(s<.5){float f=smoothstep(1.,.0,abs(u.y))*smoothstep(1.,.2,abs(u.x));gl_FragColor=vec4(c*f*f*a*7.,0.);}
        else if(s<1.5){float w=r+.22*(vn(u*2.3+e.y*9.,64.)-.5);float m=smoothstep(.62,.55,w);if(m*a<.02)discard;vec3 q=c+pow(max(0.,1.-length(u-vec2(-.22,.26))*2.6),3.)*.9;gl_FragColor=vec4(q*m*a,m*a);}
        else if(s<2.5){float m=smoothstep(1.,.1,r)*(.35+.9*fbm(u*1.6+e.y*11.,64.));m*=a;gl_FragColor=vec4(c*m,m);}
        else if(s<3.5){if(max(abs(u.x),abs(u.y))>.96)discard;gl_FragColor=vec4(c*a,a);}
        else if(s<4.5){float m=smoothstep(.72,.95,r)*smoothstep(1.,.97,r);gl_FragColor=vec4(c*m*a*2.,0.);}
        else{float m=pow(max(0.,1.-r),2.5)+.5*pow(max(0.,1.-abs(u.x*u.y)*14.-r),2.);gl_FragColor=vec4(c*m*a*5.,0.);}}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  get nombre() { return this.l.length; }
  jette(o: Grain) { if (this.l.length >= this.max) this.l.shift(); this.l.push({ ...o, age: 0, rot: (o.p.x * 91 + o.p.y * 57 + this.l.length) % 6.28 }); }
  avance(dt: number) {
    const l = this.l; for (let i = l.length - 1; i >= 0; i--) { const q = l[i]!; q.age += dt; if (q.age >= q.vie) { l.splice(i, 1); continue; } q.v.y -= (q.poids ?? 0) * 9.8 * dt; if (q.frein) q.v.multiplyScalar(Math.exp(-q.frein * dt)); q.p.addScaledVector(q.v, dt); q.rot += dt * (q.sorte === 3 ? 7 : 0.6) * (i % 2 ? 1 : -1); if (q.rebond && q.p.y < 0.03) { q.p.y = 0.03; q.v.y *= -0.32; q.v.x *= 0.6; q.v.z *= 0.6; } }
    l.forEach((q, i) => { const t = q.age / q.vie, s = q.taille * (1 + (q.grandit ?? 0) * (q.sorte === 4 ? 1 - (1 - t) ** 3 : t)), f = q.sorte === 1 || q.sorte === 3 ? Math.min(1, (1 - t) * 5) : q.sorte === 2 ? Math.sin(Math.min(1, t * 1.2 + 0.08) * Math.PI) : 1 - t; this.a.setXYZW(i, q.p.x, q.p.y, q.p.z, s); this.b.setXYZW(i, q.v.x, q.v.y, q.v.z, q.rot); this.c.setXYZW(i, q.c.r, q.c.g, q.c.b, f); this.d.setXY(i, q.sorte, (i * 0.37) % 1); });
    this.g.instanceCount = l.length; if (l.length) for (const x of [this.a, this.b, this.c, this.d]) x.needsUpdate = true; this.mesh.visible = l.length > 0;
  }
  detruit() { this.g.dispose(); (this.mesh.material as ShaderMaterial).dispose(); }
}

/** Taches d'encre collées aux volumes : une plaque sombre et brillante par impact, attachée à la pièce touchée. */
export class Taches {
  private l: Mesh[] = []; private g = new PlaneGeometry(1, 1);
  constructor(private max: number) {}
  pose(sur: Object3D, p: Vector3, n: Vector3, r: number, c: Color, graine: number): Mesh {
    const m = new Mesh(this.g, new ShaderMaterial({ uniforms: { c: { value: c }, g: { value: graine }, k: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false,
      vertexShader: "varying vec2 u;varying vec3 vN;varying vec3 vV;void main(){u=uv*2.-1.;vec4 v=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-v.xyz;gl_Position=projectionMatrix*v;}",
      fragmentShader: `varying vec2 u;varying vec3 vN;varying vec3 vV;uniform vec3 c;uniform float g;uniform float k;${BRUIT}void main(){float a=atan(u.y,u.x),r=length(u)/max(k,.01);float q=.42+.2*vn(vec2(a*1.9+g*7.,g),64.)+.26*pow(vn(vec2(a*5.5+9.+g*3.,g*2.),64.),3.);float d=q-r;float coul=(u.x*u.x<.006*(1.+g)&&u.y<0.)?.0:1.;float m=smoothstep(0.,.03,d);vec2 o=u*3.1+g*5.;vec2 i=floor(o),f=fract(o)-.5;float gp=h21(i+g*3.);m=max(m,smoothstep(.16*gp,.1*gp,length(f))*step(.62,gp)*step(r,.95));if(m<.02)discard;vec3 n=normalize(normalize(vN)+vec3(u*.5*smoothstep(.16,0.,d),0.));vec3 h=normalize(normalize(vV)+normalize(vec3(.35,.8,.5)));float s=pow(max(dot(n,h),0.),60.)*1.6+pow(1.-max(dot(n,normalize(vV)),0.),3.)*.12;gl_FragColor=vec4(c*(.75+.25*coul)+s,m);}` }));
    m.position.copy(p); m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n); m.rotateZ(graine * 9); m.scale.setScalar(r * 2); m.renderOrder = 3; sur.add(m); this.l.push(m); if (this.l.length > this.max) this.ote(this.l.shift()!); return m;
  }
  /** L'encre s'étale en un instant. */
  avance(dt: number) { for (const m of this.l) { const k = (m.material as ShaderMaterial).uniforms.k!; if ((k.value as number) < 1) k.value = Math.min(1, (k.value as number) + dt * 9 * (1.15 - (k.value as number))); } }
  private ote(m: Mesh) { m.removeFromParent(); (m.material as ShaderMaterial).dispose(); }
  vide() { for (const m of this.l) this.ote(m); this.l = []; }
  detruit() { this.vide(); this.g.dispose(); }
}
export type { Texture };
