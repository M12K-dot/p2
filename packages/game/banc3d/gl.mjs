// WebGL2 pour Node, rendu par Mesa. Sert à regarder nos scènes sans navigateur.
import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const req = createRequire(import.meta.url), g = req("/tmp/banc3d/gl.node");
const dts = readFileSync(new URL("../../../node_modules/typescript/lib/lib.dom.d.ts", import.meta.url), "utf8"), K = {};
for (const m of dts.matchAll(/^\s+readonly ([A-Z][A-Z0-9_]+): (0x[0-9A-Fa-f]+|\d+);/gm)) K[m[1]] = Number(m[2]);
class WebGL2RenderingContext {} globalThis.WebGL2RenderingContext = WebGL2RenderingContext;
class O { constructor(id) { this.id = id; } }
const un = (x) => (x instanceof O ? x.id : x == null ? 0 : x);
const store = { flip: 0, pre: 0 }; export const stats = { calls: 0, tris: 0, texBytes: 0, errors: [] };
const px = (s) => { if (s.data && s.width && !s.getContext) return new Uint8Array(s.data.buffer, s.data.byteOffset, s.data.byteLength); const c = s.getContext ? s : (() => { const q = globalThis.__canvas(s.width, s.height); q.getContext("2d").drawImage(s, 0, 0); return q; })(); return new Uint8Array(c.getContext("2d").getImageData(0, 0, c.width, c.height).data.buffer); };
const flip = (d, w, h) => { const o = new d.constructor(d.length), r = d.length / h; for (let y = 0; y < h; y++) o.set(d.subarray(y * r, (y + 1) * r), (h - 1 - y) * r); return o; };
const pad = 0;
export function context(w, h) {
  const v = g.init(w, h); if (!/OpenGL ES/.test(v)) throw new Error(v);
  const c = new WebGL2RenderingContext(); Object.assign(c, K); c.drawingBufferWidth = w; c.drawingBufferHeight = h; c.drawingBufferColorSpace = "srgb";
  for (const n of Object.keys(g)) if (typeof c[n] !== "function") c[n] = (...a) => g[n](...a.map(un));
  for (const [n, k] of [["Texture", "genTextures"], ["Buffer", "genBuffers"], ["Framebuffer", "genFramebuffers"], ["Renderbuffer", "genRenderbuffers"], ["VertexArray", "genVertexArrays"]]) { c[`create${n}`] = () => new O(g[k]()); const d = k.replace("gen", "delete"); c[`delete${n}`] = (o) => { if (o) g[d](o.id); }; }
  c.createProgram = () => new O(g.createProgram()); c.createShader = (t) => new O(g.createShader(t));
  c.shaderSource = (s, t) => { s.src = t; g.shaderSource(s.id, t); }; c.getShaderSource = (s) => s.src;
  c.compileShader = (s) => { g.compileShader(s.id); if (!g.getShaderiv(s.id, 0x8b81)) { const l = g.getShaderInfoLog(s.id); stats.errors.push(l); console.error("SHADER", l, s.src.split("\n").map((x, i) => `${i + 1}: ${x}`).filter((_, i) => l.match(/0:(\d+)/) && Math.abs(i + 1 - Number(l.match(/0:(\d+)/)[1])) < 4).join("\n")); } };
  c.getShaderParameter = (s, p) => { const r = g.getShaderiv(s.id, p); return p === 0x8b81 ? !!r : r; }; c.getProgramParameter = (s, p) => { const r = g.getProgramiv(s.id, p); return p === 0x8b82 || p === 0x8b83 ? !!r : r; };
  c.linkProgram = (p) => { g.linkProgram(p.id); if (!g.getProgramiv(p.id, 0x8b82)) console.error("LINK", g.getProgramInfoLog(p.id)); };
  c.getUniformLocation = (p, n) => { const l = g.getUniformLocation(p.id, n); return l < 0 ? null : new O(l); };
  for (const n of Object.keys(g).filter((x) => /^uniform\d/.test(x))) c[n] = /v$/.test(n) ? (l, d, o, len) => { if (l) { let a = ArrayBuffer.isView(d) ? d : /i|u/.test(n.slice(8)) ? new Int32Array(d) : new Float32Array(d); if (o !== undefined || len) a = a.subarray(o ?? 0, len ? (o ?? 0) + len : undefined); g[n](l.id, a); } } : (l, ...a) => { if (l) g[n](l.id, ...a); };
  for (const n of ["uniformMatrix2fv", "uniformMatrix3fv", "uniformMatrix4fv"]) c[n] = (l, t, d) => { if (l) g[n](l.id, t, ArrayBuffer.isView(d) ? d : new Float32Array(d)); };
  for (const n of [1, 2, 3, 4]) { c[`vertexAttrib${n}fv`] = (i, a) => g[`vertexAttrib${n}f`](i, ...Array.from(a).slice(0, n)); }
  c.bufferData = (t, d, u) => g.bufferData(t, d ?? 0, u); c.bufferSubData = (t, o, d, s, l) => { if (s !== undefined && l) d = d.subarray(s, s + l); g.bufferSubData(t, o, d); };
  c.pixelStorei = (k, v) => { if (k === 0x9240) store.flip = v; else if (k === 0x9241) store.pre = v; else if (k === 0x9243) return; else g.pixelStorei(k, Number(v)); };
  c.texParameteri = (t, p, v) => g.texParameteri(t, p, v);
  const upload = (w, h, src) => { let d = src; if (d && !ArrayBuffer.isView(d)) d = px(d); return d && store.flip ? flip(d, w, h) : d; };
  c.texImage2D = (...a) => { if (a.length === 6) { const s = a[5]; g.texImage2D(a[0], a[1], a[2], s.width, s.height, 0, a[3], a[4], upload(s.width, s.height, s)); } else g.texImage2D(...a.slice(0, 8), upload(a[3], a[4], a[8])); };
  c.texSubImage2D = (...a) => { if (a.length === 7) { const s = a[6]; g.texSubImage2D(a[0], a[1], a[2], a[3], s.width, s.height, a[4], a[5], upload(s.width, s.height, s)); } else g.texSubImage2D(...a.slice(0, 8), upload(a[4], a[5], a[8])); };
  c.texImage3D = (...a) => g.texImage3D(...a); c.texSubImage3D = (...a) => g.texSubImage3D(...a);
  c.drawBuffers = (l) => g.drawBuffers(new Int32Array(l)); c.invalidateFramebuffer = () => {}; c.clearDepth = (d) => g.clearDepthf(d);
  const main = { id: 0 }; c.bindFramebuffer = (t, f) => g.bindFramebuffer(t, f ? f.id : 0);
  const tri = (m, n, k = 1) => { stats.calls++; if (m === 4) stats.tris += (n / 3) * k; };
  for (const [n, f] of [["drawArrays", (m, _f, n) => tri(m, n)], ["drawElements", (m, n) => tri(m, n)], ["drawArraysInstanced", (m, _f, n, k) => tri(m, n, k)], ["drawElementsInstanced", (m, n, _t, _o, k) => tri(m, n, k)]]) c[n] = (...a) => { f(...a); g[n](...a); };
  c.getParameter = (p) => { if (p === 0x1f02) return "WebGL 2.0 (Mesa)"; if (p === 0x8b8c) return "WebGL GLSL ES 3.00"; if (p === 0x0c10 || p === 0x0ba2) return new Int32Array([0, 0, w, h]); if (p === 0x1f01 || p === 0x1f00) return g.getString(p); return g.getIntegerv(p); };
  const ex = new Set(["EXT_color_buffer_float", "EXT_color_buffer_half_float", "OES_texture_float_linear", "EXT_texture_filter_anisotropic"]);
  c.getExtension = (n) => (ex.has(n) ? { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84ff, TEXTURE_MAX_ANISOTROPY_EXT: 0x84fe } : null); c.getSupportedExtensions = () => [...ex];
  c.getContextAttributes = () => ({ alpha: false, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true }); c.isContextLost = () => false;
  c.getShaderPrecisionFormat = () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }); c.fenceSync = () => ({}); c.clientWaitSync = () => 0x911a; c.deleteSync = () => {};
  c.readPixels = (x, y, w, h, f, t, d) => g.readPixels(x, y, w, h, f, t, d);
  return c;
}
/** Un faux canvas, et l'image finale en PNG. */
export function canvas(w, h) { const c = context(w, h), ls = {}; const el = { width: w, height: h, clientWidth: w, clientHeight: h, style: {}, getContext: () => c, addEventListener: (n, f) => (ls[n] ??= []).push(f), removeEventListener() {}, setAttribute() {}, remove() {}, ownerDocument: globalThis.document, fire: (n, e) => (ls[n] ?? []).forEach((f) => f(e)) }; c.canvas = el; return el; }
const { createCanvas, loadImage, ImageData } = req("/opt/node-tools/node_modules/@napi-rs/canvas"); globalThis.__canvas = createCanvas;
export function png(el, jpg = false) { const w = el.width, h = el.height, d = new Uint8Array(w * h * 4); g.bindFramebuffer(0x8d40, 0); g.readPixels(0, 0, w, h, 0x1908, 0x1401, d); const f = flip(d, w, h); for (let i = 3; i < f.length; i += 4) f[i] = 255; const c = createCanvas(w, h); c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.buffer), w, h), 0, 0); return jpg ? c.toBuffer("image/jpeg", 92) : c.toBuffer("image/png"); }
export { createCanvas, loadImage };
