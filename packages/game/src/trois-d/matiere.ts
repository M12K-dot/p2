import { Color, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, UnsignedByteType, Vector3, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";

/** Bruit qui se répète : le grain de toutes les matières, calculé sur place au lancement. Rien à télécharger. */
export const BRUIT = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=h21(mod(i,P)),b=h21(mod(i+vec2(1,0),P)),c=h21(mod(i+vec2(0,1),P)),d=h21(mod(i+vec2(1,1),P));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p,float P){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,P);p*=2.;P*=2.;a*=.5;}return s/.96875;}`;
/** Dessine une fois un nuanceur dans une texture. */
export function peint(r: WebGLRenderer, w: number, h: number, frag: string, o: { srgb?: boolean; uniforms?: Record<string, { value: unknown }>; repete?: boolean; mip?: boolean } = {}): WebGLRenderTarget {
  const t = new WebGLRenderTarget(w, h, { depthBuffer: false, type: UnsignedByteType, generateMipmaps: o.mip !== false, minFilter: LinearMipmapLinearFilter }); if (o.repete !== false) t.texture.wrapS = t.texture.wrapT = RepeatWrapping; t.texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
  const m = new ShaderMaterial({ uniforms: o.uniforms ?? {}, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `varying vec2 vUv;${BRUIT}\n${frag}`, depthTest: false, depthWrite: false, toneMapped: false }), q = new Mesh(new PlaneGeometry(2, 2), m), s = new Scene(); q.frustumCulled = false; s.add(q);
  const old = r.getRenderTarget(); r.setRenderTarget(t); r.render(s, new OrthographicCamera()); r.setRenderTarget(old); m.dispose(); q.geometry.dispose(); return t;
}
/** R rayures, V nuages, B fil du bois, A trame et grain fin. */
const DETAIL = /* glsl */ `
float ray(vec2 uv,float s){float m=0.;for(int k=0;k<14;k++){float f=float(k)+s;float a=h21(vec2(f,1.3))*6.283;vec2 c=vec2(h21(vec2(f,7.1)),h21(vec2(f,3.7))),d=vec2(cos(a),sin(a));vec2 p=fract(uv-c+.5)-.5;float t=dot(p,d),n=abs(dot(p,vec2(-d.y,d.x))+.012*sin(t*9.+f));float l=.05+.3*h21(vec2(f,5.5));m=max(m,smoothstep(.0022,.0002,n)*smoothstep(l,l*.55,abs(t))*(.35+.65*h21(vec2(f,2.2))));}return m;}
void main(){vec2 u=vUv;
  float r=max(ray(u,0.),ray(u*2.,31.)*.6);
  float g=fbm(u*6.+fbm(u*5.,5.)*1.5,6.);
  float w=fbm(vec2(u.x*26.,u.y*3.)+vec2(0.,0.),26.);float an=.5+.5*sin((u.x*14.+fbm(vec2(u.x*4.,u.y*2.),4.)*2.2)*6.2831853);float b=mix(w,an,.35)*.8+.2*vn(vec2(u.x*256.,u.y*16.),256.);
  float a=.5+.25*sin(u.x*6.2831853*64.)*sign(sin(u.y*6.2831853*32.))+.25*(vn(u*256.,256.)-.5)*2.;
  gl_FragColor=vec4(r,g,b,a);}`;

export type Commun = { detail: { value: Texture | null }; lueur: { value: number }; teinteLueur: { value: Color }; lisere: { value: Color }; /** Lumière d'appoint sur la peau seule : à monter dans un lieu sombre, sans rien toucher au décor. */ visage: { value: number }; r0d: { value: Vector3 }; r0c: { value: Color }; r1d: { value: Vector3 }; r1c: { value: Color }; amb: { value: Color } };
/** Réglages partagés par toutes les matières d'une scène. */
export const commun = (r: WebGLRenderer, taille = 512): Commun => ({ detail: { value: peint(r, taille, taille, DETAIL).texture }, lueur: { value: 1 }, teinteLueur: { value: new Color(1, 1, 1) }, lisere: { value: new Color(0, 0, 0) }, visage: { value: 0.13 }, r0d: { value: new Vector3(-0.6, 0.5, -0.62).normalize() }, r0c: { value: new Color(0.5, 0.7, 1.4) }, r1d: { value: new Vector3(0.75, 0.15, -0.64).normalize() }, r1c: { value: new Color(1, 0.35, 0.12) }, amb: { value: new Color(1, 1, 1) } });

const PARS_V = /* glsl */ `attribute vec4 teinte;attribute vec4 matiere;attribute float motif;varying vec4 vTeinte;varying vec4 vMat;varying float vMotif;varying vec3 vLoc;varying vec3 vLn;
#ifdef DECOR
attribute vec4 lumiere;varying vec3 vLum;
#endif`;
const PARS_F = /* glsl */ `varying vec4 vTeinte;varying vec4 vMat;varying float vMotif;varying vec3 vLoc;varying vec3 vLn;uniform sampler2D uDetail;uniform float uLueur;uniform vec3 uTeinteLueur;uniform vec3 uLisere;uniform float uVisage;
uniform vec3 uR0d;uniform vec3 uR0c;uniform vec3 uR1d;uniform vec3 uR1c;uniform vec3 uAmb;
#ifdef DECOR
varying vec3 vLum;uniform sampler2D uSol;uniform sampler2D uMur;uniform sampler2D uToile;uniform vec3 uTeinteMur;
#endif
#ifdef REFLET
uniform sampler2D uReflet;uniform float uRefletOn;uniform vec2 uEcran;
#endif
uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;
vec4 tri(vec3 p,vec3 w){return texture2D(uDetail,p.zy)*w.x+texture2D(uDetail,p.xz)*w.y+texture2D(uDetail,p.xy)*w.z;}
vec3 bosse(vec3 n,float h,float k){vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);vec3 a=cross(Y,n),b=cross(n,X);float d=dot(X,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-k*g);}`;
const COULEUR = /* glsl */ `
vec3 pw=pow(abs(vLn),vec3(5.));pw/=pw.x+pw.y+pw.z+1e-5;int mo=int(vMotif+.5);float hB=0.,rough=vMat.x,metal=vMat.y;
vec3 base=pow(clamp(vTeinte.rgb,0.,1.),vec3(2.2));float dt_g=.5,peau=mo==9?1.:0.;vec4 dt=vec4(0.,.5,.5,.5),df=dt;
#ifdef COULEURS
  if(vTeinte.b>.999&&vTeinte.r<.001){float q=vTeinte.g;base=q<.16?uC0:q<.5?uC1:q<.83?uC2:uC3;}
#endif
rough=max(rough,.62*peau);
#ifdef FIN
dt=tri(vLoc*1.15,pw);df=tri(vLoc*3.7+.37,pw);dt_g=dt.g;
if(mo==0){float us=smoothstep(.5,.9,vMat.w*1.15+(df.g-.5)*1.5);float sc=dt.r*.55;base*=mix(.82,1.1,dt.g);base=mix(base,base*1.5+.03,sc*.35);base=mix(base,vec3(.42,.41,.4),us*.9);metal=mix(metal,.9,us);rough=mix(rough+(dt.g-.5)*.3+sc*.25,.42,us);hB=(df.g*.25-sc*.5-us*.5);}
else if(mo<=3){vec3 q=mo==1?vLoc.yxz:mo==3?vLoc.xzy:vLoc.xyz;vec3 ln=mo==1?pw.yxz:mo==3?pw.xzy:pw;float g=texture2D(uDetail,vec2(q.x*2.2+q.z*.7,q.y*.55)).b*(ln.z+ln.y*.5)+texture2D(uDetail,vec2(q.z*2.2,q.y*.55+.3)).b*(ln.x+ln.y*.5);base*=mix(.45,1.35,g);base*=mix(.85,1.08,dt.g);base=mix(base,base*1.5+.04,vMat.w*.6*df.g);rough+=(.5-g)*.35+dt.r*.15;hB=g*.5;}
else if(mo==4){base*=mix(.72,1.12,dt.g);rough=clamp(rough+(dt.g-.55)*.45+df.r*.3,.08,1.);base*=mix(1.,1.18,vMat.w);hB=-df.r*.25;}
else if(mo==5){float t=tri(vLoc*4.,pw).a;base*=mix(.78,1.14,t)*mix(.9,1.08,dt.g);hB=t*.9;}
else if(mo==6){base*=mix(.85,1.25,dt.g);rough+=(dt.g-.5)*.25;hB=df.a*.2;}
else if(mo==8){base*=mix(.9,1.06,df.g)*mix(.95,1.03,df.a);hB=df.a*.15;}
else if(mo==10){float s=texture2D(uDetail,vec2(atan(vLoc.x,vLoc.z)*1.6,vLoc.y*.35)).b;base*=mix(.84,1.14,s);rough+=(.5-s)*.25;hB=s*.14;}
#endif
#ifdef DECOR
if(mo==11){vec4 q=texture2D(uSol,vLoc.xz/PAS_SOL);base=pow(q.rgb,vec3(2.2));rough=q.a+(dt_g-.5)*.16;metal=0.;
TRACE_SOL
}
else if(mo==12){vec4 q=texture2D(uMur,vec2(vLoc.x/MUR_L+.5,vLoc.y/MUR_H));base=pow(q.rgb,vec3(2.2))*mix(.82,1.08,dt_g);rough=q.a;metal=0.;}
else if(mo==13){vec3 o=vLoc-TOILE_O,n=abs(vLn);vec2 k=n.x>.6?vec2(-o.z*sign(vLn.x),o.y):n.y>.6?vec2(o.x,-o.z):vec2(o.x*sign(vLn.z),o.y);vec4 q=texture2D(uToile,k/vec2(TOILE_L,TOILE_H)+.5);base=pow(q.rgb,vec3(2.2))*mix(.86,1.06,dt_g);rough=q.a;metal=0.;}
#endif
// la crasse se loge dans les creux, jamais sur la peau : elle garde sa couleur, même à l'ombre
base*=mix(vec3(.5,.45,.45),vec3(1.),max(peau,smoothstep(.15,.85,vTeinte.a)));
rough=clamp(rough,.06,1.);diffuseColor.rgb=base;`;

/** Ce qui est propre à un lieu : ses surfaces peintes et leurs tailles. */
export type Peintures = { sol: { value: Texture | null }; mur: { value: Texture | null }; toile?: { value: Texture | null }; teinte: { value: Color }; /** Côté du motif du sol, en mètres. */ pasSol: number; tailleMur: [number, number]; tailleToile?: [number, number]; origineToile?: [number, number, number]; /** GLSL ajouté sur le sol : marquages, flaques, usure. */ trace?: string; /** Force du miroir au sol : 1 pour un sol ciré, 3 ou 4 pour un liquide noir. */ miroir?: number; nom: string };
export type Options = {
  /** Grain, rayures et relief : pas sur un petit téléphone. */ fin: boolean;
  /** Quatre couleurs propres à un personnage. Dans l'atelier : `CANAL` de `maille.ts`. */ couleurs?: [Color, Color, Color, Color];
  /** Décor fixe : sa lumière est cuite, ses grandes surfaces ont leur texture. */ decor?: Peintures & { /** Reflet du sol, rendu à part. */ reflet?: { image: { value: unknown }; actif: { value: number }; ecran: { value: unknown } } };
  /** Laisse voir à travers : verre, fantôme, encre. 1 : opaque. */ opacite?: number;
};
const f1 = (x: number) => x.toFixed(3);
/** La matière de toutes les pièces sorties de l'atelier. */
export function matiere(c: Commun, o: Options): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 }), cols = o.couleurs;
  if (o.opacite !== undefined) { m.transparent = true; m.opacity = o.opacite; }
  const D = o.decor; m.defines = { ...m.defines, ...(o.fin ? { FIN: 1 } : {}), ...(cols ? { COULEURS: 1 } : {}), ...(D ? { DECOR: 1, PAS_SOL: f1(D.pasSol), MIROIR: f1(D.miroir ?? 1), MUR_L: f1(D.tailleMur[0]), MUR_H: f1(D.tailleMur[1]), TOILE_L: f1(D.tailleToile?.[0] ?? 4), TOILE_H: f1(D.tailleToile?.[1] ?? 4), TOILE_O: `vec3(${(D.origineToile ?? [0, 0, 0]).map(f1).join(",")})` } : {}), ...(o.decor?.reflet ? { REFLET: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uDetail = c.detail; s.uniforms.uLueur = c.lueur; s.uniforms.uTeinteLueur = c.teinteLueur; s.uniforms.uLisere = c.lisere; s.uniforms.uVisage = c.visage; s.uniforms.uR0d = c.r0d; s.uniforms.uR0c = c.r0c; s.uniforms.uR1d = c.r1d; s.uniforms.uR1c = c.r1c; s.uniforms.uAmb = c.amb; if (o.decor) { s.uniforms.uSol = o.decor.sol; s.uniforms.uMur = o.decor.mur; s.uniforms.uToile = o.decor.toile ?? { value: null }; s.uniforms.uTeinteMur = o.decor.teinte; if (o.decor.reflet) { s.uniforms.uReflet = o.decor.reflet.image; s.uniforms.uRefletOn = o.decor.reflet.actif; s.uniforms.uEcran = o.decor.reflet.ecran; } } s.uniforms.uC0 = { value: cols?.[0] ?? new Color() }; s.uniforms.uC1 = { value: cols?.[1] ?? new Color() }; s.uniforms.uC2 = { value: cols?.[2] ?? new Color() }; s.uniforms.uC3 = { value: cols?.[3] ?? new Color() };
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${PARS_V}`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvTeinte=teinte;vMat=matiere;vMotif=motif;vLoc=position;vLn=normal;\n#ifdef DECOR\nvec3 lq=lumiere.rgb*lumiere.a;vLum=lq*lq*16.;\n#endif");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vViewPosition;\n" + PARS_F).replace("varying vec3 vViewPosition;\n#include <common>", "#include <common>")
      .replace("#include <map_fragment>", o.decor ? COULEUR.replace("TRACE_SOL", o.decor.trace ?? "") : COULEUR).replace("#include <roughnessmap_fragment>", "float roughnessFactor=rough;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=metal;")
      .replace("#include <normal_fragment_maps>", o.fin ? "#include <normal_fragment_maps>\nnormal=bosse(normal,hB,.0045);" : "#include <normal_fragment_maps>")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=mo==7?base*vMat.z*6.*uLueur*uTeinteLueur:vec3(0.);")
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
#ifndef DECOR
{IncidentLight q;q.visible=true;float oc=max(peau*.8,smoothstep(.1,.7,vTeinte.a));q.direction=normalize((viewMatrix*vec4(uR0d,0.)).xyz);q.color=uR0c*oc;RE_Direct(q,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
q.direction=normalize((viewMatrix*vec4(uR1d,0.)).xyz);q.color=uR1c*oc;RE_Direct(q,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
#endif`)
      .replace("#include <aomap_fragment>", `
#ifdef DECOR
reflectedLight.indirectDiffuse=vLum*uTeinteMur*BRDF_Lambert(material.diffuseColor);reflectedLight.indirectSpecular*=clamp(dot(vLum,vec3(.4))*1.4,.02,1.);
#else
reflectedLight.indirectDiffuse*=uAmb;reflectedLight.indirectSpecular*=uAmb;
#endif
float ao=mix(clamp(vTeinte.a,0.,1.),1.,peau*.75);reflectedLight.indirectDiffuse+=peau*diffuseColor.rgb*uVisage;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.)*mix(.35,1.,ao);reflectedLight.directDiffuse*=mix(.6,1.,ao);
      // liseré de contre-jour : détache la silhouette du fond
      float fr=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);reflectedLight.indirectDiffuse+=uLisere*fr*ao*(.35+.65*saturate((viewMatrix*vec4(0.,1.,0.,0.)).xyz.y*geometryNormal.y+.3))*(.25+diffuseColor.rgb);
// une peau brune reste brune en plein soleil : la lumière de trop est retenue
if(peau>.5){vec3 w=vec3(.3,.5,.2);float e=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,w)/max(dot(diffuseColor.rgb,w),.004),k=e>.45?(.45+(e-.45)/(1.+(e-.45)*2.2))/e:1.;reflectedLight.directDiffuse*=k;reflectedLight.indirectDiffuse*=k;reflectedLight.indirectSpecular*=.3;reflectedLight.directSpecular*=.5;}`);
    if (o.decor?.reflet) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `#ifdef REFLET
if(uRefletOn>.5){vec2 ru=gl_FragCoord.xy/uEcran;ru.x=1.-ru.x;ru+=(vec2(dt_g,df.g)-.5)*vec2(.012,.03)*MIROIR;float f=.035*MIROIR*MIROIR+.75*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),4.);vec3 rf=textureLod(uReflet,ru,clamp(rough*7.-.8,0.,5.)).rgb;outgoingLight+=min(rf,vec3(6.))*f*(1.15-rough);}
#endif
#include <opaque_fragment>`);
    // `vViewPosition` est déjà déclaré par Three plus haut : une seule fois suffit
    const k = s.fragmentShader.indexOf("varying vec3 vViewPosition;"), l = s.fragmentShader.indexOf("varying vec3 vViewPosition;", k + 10); if (l > 0) s.fragmentShader = s.fragmentShader.slice(0, l) + s.fragmentShader.slice(l + "varying vec3 vViewPosition;".length);
  };
  m.customProgramCacheKey = () => `atelier-${o.fin}-${!!cols}-${D?.nom ?? ""}-${!!D?.reflet}-${o.opacite !== undefined}`;
  return m;
}
