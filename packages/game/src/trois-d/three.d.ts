/**
 * Ce que P2 emploie de Three.js, et rien de plus. Le paquet n'apporte pas ses types, et `@types/three`
 * en installerait six autres : ces quelques lignes suffisent à la vérification.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
declare module "three" {
  type Libre = { [k: string]: any };
  export class Vector2 { constructor(x?: number, y?: number); x: number; y: number; set(x: number, y: number): this; copy(v: Vector2): this }
  export class Vector3 {
    constructor(x?: number, y?: number, z?: number); x: number; y: number; z: number; set(x: number, y: number, z: number): this; copy(v: Vector3): this; clone(): Vector3; add(v: Vector3): this; sub(v: Vector3): this; dot(v: Vector3): number; length(): number; lengthSq(): number; normalize(): this; distanceTo(v: Vector3): number;
    multiplyScalar(k: number): this; divideScalar(k: number): this; addScaledVector(v: Vector3, k: number): this; crossVectors(a: Vector3, b: Vector3): this; lerp(v: Vector3, k: number): this; lerpVectors(a: Vector3, b: Vector3, k: number): this; applyMatrix4(m: Matrix4): this; applyEuler(e: Euler): this; project(c: PerspectiveCamera): this;
  }
  export class Vector4 { constructor(x?: number, y?: number, z?: number, w?: number); x: number; y: number; z: number; w: number; set(x: number, y: number, z: number, w: number): this; dot(v: Vector4): number; multiplyScalar(k: number): this }
  export class Euler { x: number; y: number; z: number; set(x: number, y: number, z: number): this; copy(e: Euler): this }
  export class Quaternion { constructor(); copy(q: Quaternion): this; premultiply(q: Quaternion): this; setFromAxisAngle(a: Vector3, r: number): this; setFromUnitVectors(a: Vector3, b: Vector3): this; setFromRotationMatrix(m: Matrix4): this }
  export class Matrix4 { constructor(); elements: number[]; copy(m: Matrix4): this; clone(): Matrix4; invert(): this; multiply(m: Matrix4): this; premultiply(m: Matrix4): this; multiplyMatrices(a: Matrix4, b: Matrix4): this; makeScale(x: number, y: number, z: number): this; makeBasis(x: Vector3, y: Vector3, z: Vector3): this }
  export class Color { constructor(r?: number | string | Color, g?: number, b?: number); r: number; g: number; b: number; setRGB(r: number, g: number, b: number): this; copy(c: Color): this; clone(): Color; multiplyScalar(k: number): this; setScalar(k: number): this }
  export class Plane { constructor(); normal: Vector3; constant: number; setComponents(x: number, y: number, z: number, w: number): this; applyMatrix4(m: Matrix4): this }
  export const MathUtils: { clamp(x: number, a: number, b: number): number; lerp(a: number, b: number, k: number): number };
  export class BufferAttribute { constructor(a: ArrayLike<number>, n: number, normalise?: boolean); array: ArrayLike<number> & Libre; count: number; needsUpdate: boolean }
  export class InterleavedBuffer { constructor(a: ArrayLike<number>, pas: number); array: ArrayLike<number> }
  export class InterleavedBufferAttribute { constructor(b: InterleavedBuffer, n: number, decalage: number, normalise?: boolean); data: InterleavedBuffer; array: ArrayLike<number>; count: number }
  export class InstancedBufferAttribute extends BufferAttribute { setXY(i: number, x: number, y: number): this; setXYZW(i: number, x: number, y: number, z: number, w: number): this }
  export class BufferGeometry { constructor(); index: BufferAttribute | null; setAttribute(n: string, a: BufferAttribute | InterleavedBufferAttribute): this; getAttribute(n: string): BufferAttribute | InterleavedBufferAttribute; setIndex(i: BufferAttribute | number[]): this; computeBoundingSphere(): void; dispose(): void }
  export class InstancedBufferGeometry extends BufferGeometry { instanceCount: number }
  export class PlaneGeometry extends BufferGeometry { constructor(w?: number, h?: number) }
  export class CylinderGeometry extends BufferGeometry { constructor(a?: number, b?: number, h?: number, n?: number, m?: number) }
  export class Object3D { position: Vector3; rotation: Euler; quaternion: Quaternion; scale: Vector3 & { setScalar(k: number): Vector3 }; matrix: Matrix4; matrixWorld: Matrix4; matrixAutoUpdate: boolean; matrixWorldAutoUpdate: boolean; parent: Object3D | null; children: Object3D[]; visible: boolean; castShadow: boolean; receiveShadow: boolean; frustumCulled: boolean; renderOrder: number; userData: Libre; layers: { enable(n: number): void; enableAll(): void; disableAll(): void; isEnabled(n: number): boolean }; add(...o: Object3D[]): this; remove(...o: Object3D[]): this; removeFromParent(): this; traverse(f: (o: Object3D) => void): void; traverseVisible(f: (o: Object3D) => void): void; updateMatrix(): void; updateMatrixWorld(force?: boolean): void; updateWorldMatrix(parents: boolean, enfants: boolean): void; getWorldPosition(v: Vector3): Vector3; getWorldQuaternion(q: Quaternion): Quaternion; worldToLocal(v: Vector3): Vector3; lookAt(x: Vector3 | number, y?: number, z?: number): void; rotateZ(a: number): this }
  export class Group extends Object3D {}
  export class Scene extends Object3D { background: unknown; environment: Texture | null; environmentIntensity: number }
  export class Mesh extends Object3D { constructor(g?: BufferGeometry, m?: Material); isMesh: true; geometry: BufferGeometry; material: Material }
  export class Points extends Object3D { constructor(g: BufferGeometry, m: Material) }
  export class Material { dispose(): void; customProgramCacheKey: () => string; defines: Libre; onBeforeCompile: (s: { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }) => void }
  export class MeshStandardMaterial extends Material { constructor(o?: Libre) }
  export class MeshBasicMaterial extends Material { constructor(o?: Libre) }
  export class ShaderMaterial extends Material { constructor(o?: Libre); uniforms: Record<string, { value: unknown }>; uniformsNeedUpdate: boolean }
  export class PerspectiveCamera extends Object3D { constructor(fov: number, aspect: number, pres: number, loin: number); fov: number; aspect: number; projectionMatrix: Matrix4; projectionMatrixInverse: Matrix4; matrixWorldInverse: Matrix4; setViewOffset(W: number, H: number, x: number, y: number, w: number, h: number): void; updateProjectionMatrix(): void; clone(): PerspectiveCamera }
  export class OrthographicCamera extends Object3D { constructor() }
  export class SpotLight extends Object3D { constructor(c: unknown, i: number, d: number, a: number, p: number, k: number); color: Color; intensity: number; target: Object3D; shadow: Libre }
  export class PointLight extends Object3D { constructor(c: unknown, i: number, d: number, k: number); color: Color; intensity: number }
  export class Texture { wrapS: number; wrapT: number; anisotropy: number; minFilter: number; magFilter: number; dispose(): void }
  export class DepthTexture extends Texture { constructor(w: number, h: number, t?: number) }
  export class WebGLRenderTarget { constructor(w: number, h: number, o?: Libre); texture: Texture; depthTexture: Texture | null; width: number; height: number; dispose(): void }
  export class PMREMGenerator { constructor(r: WebGLRenderer); fromScene(s: Scene, flou?: number): WebGLRenderTarget; dispose(): void }
  export class WebGLRenderer { constructor(o?: Libre); toneMapping: number; autoClear: boolean; shadowMap: { enabled: boolean; type: number; autoUpdate: boolean }; info: { autoReset: boolean; reset(): void; render: { calls: number; triangles: number } }; capabilities: { getMaxAnisotropy(): number }; getContext(): WebGL2RenderingContext; setPixelRatio(k: number): void; setSize(w: number, h: number, style?: boolean): void; setRenderTarget(t: WebGLRenderTarget | null): void; getRenderTarget(): WebGLRenderTarget | null; setClearColor(c: number, a: number): void; clear(): void; render(s: Object3D, c: Object3D): void; compileAsync(s: Object3D, c: Object3D): Promise<unknown>; dispose(): void; forceContextLoss(): void }
  export const AdditiveBlending: number, CustomBlending: number, DoubleSide: number, HalfFloatType: number, LinearFilter: number, LinearMipmapLinearFilter: number, NearestFilter: number, NoToneMapping: number, OneFactor: number, OneMinusSrcAlphaFactor: number, PCFShadowMap: number, RepeatWrapping: number, UnsignedByteType: number, UnsignedIntType: number;
}
declare module "three/examples/jsm/libs/fflate.module.js" { export function gunzipSync(u: Uint8Array): Uint8Array }
