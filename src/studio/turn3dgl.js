/* ================= 3D OBJECT ON SCROLL · DRAWING (OGL) =================
   Builds the ready shapes (box, bag, can, mug, book, sheet) with the editor's artwork on them, or opens a .glb file, and
   draws the object at the angle and place it is told. Loaded only when a turn3d section comes near the screen. */
import { Renderer, Camera, Transform, Program, Mesh, Geometry, Plane, Cylinder, Torus, Texture, GLTFLoader, Raycast, Mat4, Vec3 } from 'ogl';
import { artArea, copies, standAngle } from './turn3d';

const VERTEX = `
attribute vec3 position, normal; attribute vec2 uv;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 cameraPosition;
varying vec2 vUv; varying vec3 vN, vV;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vUv = uv; vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/* soft studio light: a large lamp above and to the front, a softer one on the other side, a little light from below, a highlight and a bright rim.
   The artwork is laid on the base colour; outside its area (uArea) the base colour shows. */
const FRAGMENT = `
precision highp float;
uniform sampler2D tMap; uniform vec3 uColor; uniform vec4 uArea; uniform float uHas, uShine, uInside, uAlpha, uGlow, uTone; uniform vec3 uDark, uMid, uLight;
varying vec2 vUv; varying vec3 vN, vV;
void main(){
  vec3 v = normalize(vV), n = length(vN) > 0.001 ? normalize(vN) : v; if (dot(n, v) < 0.0) n = -n;
  vec2 q = (vUv - uArea.xy) * uArea.zw;
  vec3 base = uColor;
  if (uHas > 0.5) { vec4 c = texture2D(tMap, q); float on = uInside > 0.5 ? step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) : 1.0; base = mix(base, c.rgb, c.a * on); }
  if (uTone > 0.5) { float y = min(1.0, dot(base, vec3(0.2126, 0.7152, 0.0722))); base = y < 0.75 ? mix(uDark, uMid, y / 0.75) : mix(uMid, uLight, (y - 0.75) * 4.0); } // one colour in shades (modeltone.js)
  vec3 l = normalize(vec3(-0.45, 0.75, 0.85));
  float d = max(dot(n, l), 0.0), fill = max(dot(n, normalize(vec3(0.9, 0.3, 0.55))), 0.0), sky = 0.5 + 0.5 * n.y; // fill: a second, softer lamp so the artwork stays bright when its side turns away
  vec3 col = base * (0.46 + 0.14 * sky + 0.52 * d + 0.24 * fill);
  float s = pow(max(dot(n, normalize(l + v)), 0.0), 48.0), soft = pow(max(dot(n, normalize(l + v)), 0.0), 8.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += uShine * (0.55 * s + 0.12 * soft + 0.22 * rim);
  col = mix(col, base * 1.04, uGlow);
  float a = uAlpha < 1.0 ? min(1.0, uAlpha + 0.5 * s + 0.35 * rim) : 1.0; // clear material: its highlights and edges stay visible
  gl_FragColor = vec4(col * a, a);
}`;
const SHADE_V = `attribute vec3 position; attribute vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix; varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SHADE_F = `precision highp float; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = pow(max(1.0 - d, 0.0), 1.8) * 0.42; gl_FragColor = vec4(vec3(0.0), a); }`;

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const dark = (c, k) => c.map((v) => v * k);
const R = Math.PI / 180;

/** Every part is a mesh with its own colour and, when it carries the artwork, its picture. */
function maker(gl, shine, tone = null) {
  const D = tone ? rgb(tone.dark) : [0, 0, 0], C = tone ? rgb(tone.mid) : [1, 1, 1], L = tone ? rgb(tone.light) : [1, 1, 1];
  const blank = new Texture(gl, { image: new Uint8Array([255, 255, 255, 255]), width: 1, height: 1, generateMipmaps: false });
  const texture = (img, flipY = true) => { const t = new Texture(gl, { image: img, flipY, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, anisotropy: 8, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.CLAMP_TO_EDGE }); return t; };
  /** @param {any} geometry @param {{ color: number[], map?: any, area?: number[], inside?: boolean, both?: boolean, gloss?: number, alpha?: number, glow?: number, shades?: boolean }} o  shades: may be drawn in the one colour of a tone */
  const part = (geometry, { color, map = null, area = [0, 0, 1, 1], inside = false, both = false, gloss = shine, alpha = 1, glow = 0, shades = false }) => new Mesh(gl, { geometry, program: new Program(gl, { vertex: VERTEX, fragment: FRAGMENT, cullFace: both ? false : gl.BACK, transparent: alpha < 1, depthWrite: alpha >= 1,
    uniforms: { tMap: { value: map || blank }, uHas: { value: map ? 1 : 0 }, uColor: { value: color }, uArea: { value: area }, uInside: { value: inside ? 1 : 0 }, uShine: { value: gloss }, uAlpha: { value: alpha }, uGlow: { value: glow }, uTone: { value: tone && shades ? 1 : 0 }, uDark: { value: D }, uMid: { value: C }, uLight: { value: L } } }) });
  return { part, texture };
}
/** A flat panel w × h facing out along a direction, at a distance from the middle. */
const FACES = { front: [0, 0, 1, 0, 0], back: [0, 0, -1, 0, 180], right: [1, 0, 0, 0, 90], left: [-1, 0, 0, 0, -90], top: [0, 1, 0, -90, 0], bottom: [0, -1, 0, 90, 0] };

/** Cover: the picture fills w × h without stretching. */
const cover = (art, w, h) => { const want = w / h, sx = art > want ? want / art : 1, sy = art > want ? 1 : art / want; return [(1 - 1 / sx) / 2, (1 - 1 / sy) / 2, sx, sy]; };

function box(gl, M, { w, h, d, art, back, color, both = false, noTop = false, rest = color }) {
  const g = new Transform();
  const add = (side, pw, ph, dist, img) => { const f = FACES[side], m = M.part(new Plane(gl, { width: pw, height: ph }), { color: side === 'front' || side === 'back' ? color : rest, both, map: img ? img.map : null, area: img ? cover(img.ratio, pw, ph) : undefined });
    m.position.set(f[0] * dist, f[1] * dist, f[2] * dist); m.rotation.set(f[3] * R, f[4] * R, 0); m.setParent(g); };
  add('front', w, h, d / 2, art); add('back', w, h, d / 2, back || art); add('right', d, h, w / 2); add('left', d, h, w / 2);
  if (!noTop) add('top', w, d, h / 2); add('bottom', w, d, h / 2);
  return g;
}
/** A sheet that bends gently, printed on both sides. */
function sheet(gl, M, { w, h, art, back, color }) {
  const g = new Transform(), N = 28, bend = 0.16;
  [1, -1].forEach((side) => {
    const pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= N; i++) { const u = i / N, x = (u - 0.5) * w, t = u * 2 - 1, z = bend * (Math.sin(t * 2.2) * 0.6 + t * t * 0.5), dz = (bend * (2.2 * Math.cos(t * 2.2) * 0.6 + t) * 2) / w, k = Math.hypot(dz, 1);
      pos.push(x, (j - 0.5) * h, z + side * 0.004); nor.push((-dz / k) * side, 0, side / k); uv.push(side > 0 ? u : 1 - u, j); }
    for (let i = 0; i < N; i++) { const a = i, b = i + 1, c = i + N + 1, e = i + N + 2; if (side > 0) idx.push(a, b, e, a, e, c); else idx.push(b, a, c, b, c, e); }
    const geo = new Geometry(gl, { position: { size: 3, data: new Float32Array(pos) }, normal: { size: 3, data: new Float32Array(nor) }, uv: { size: 2, data: new Float32Array(uv) }, index: { data: new Uint16Array(idx) } });
    const img = side > 0 ? art : back; M.part(geo, { color, map: img ? img.map : null, area: img ? cover(img.ratio, w, h) : undefined }).setParent(g);
  });
  return g;
}
/** A round wall; from and part say which piece of the circle (0 = the front). */
const tube = (gl, rt, rb, height, open = true, from = 0, part = 1) => new Cylinder(gl, { radiusTop: rt, radiusBottom: rb, height, radialSegments: Math.max(24, Math.round(72 * part)), openEnded: open, thetaStart: from * 2 * Math.PI, thetaLength: part * 2 * Math.PI });

function shape(gl, M, kind, S, art, back) {
  const color = rgb(S.color), edge = dark(color, 0.94), g = new Transform(), ratio = Math.max(0.55, Math.min(1.7, art ? art.ratio : kind === 'book' || kind === 'sheet' ? 0.72 : 0.75));
  const fit = (max) => (ratio > 1 ? [max, max / ratio] : [max * ratio, max]);
  if (kind === 'bag') {
    const w = 1.25, h = 1.5, d = 0.5; box(gl, M, { w, h, d, art, back, color, both: true, noTop: true, rest: edge }).setParent(g);
    [1, -1].forEach((z) => { const t = M.part(new Torus(gl, { radius: 0.24, tube: 0.016, radialSegments: 10, tubularSegments: 40, arc: Math.PI }), { color: dark(color, 0.5) }); t.position.set(0, h / 2 - 0.02, z * d * 0.47); t.setParent(g); });
    g.position.y = -0.1; return wrap(g);
  }
  if (kind === 'can') {
    const r = 0.46, h = 1.45, metal = [0.8, 0.81, 0.83], body = (2 * Math.PI * r) / h, N = art ? copies(art.ratio, body) : 1;
    /* the artwork goes round as many times as fits without stretching it, one copy facing the front */
    for (let i = 0; i < N; i++) M.part(tube(gl, r, r, h, true, (i - 0.5) / N, 1 / N), { color, map: art ? art.map : null, area: art ? cover(art.ratio, body / N, 1) : undefined }).setParent(g);
    [1, -1].forEach((s) => { const n = M.part(tube(gl, s > 0 ? r * 0.88 : r, s > 0 ? r : r * 0.88, 0.09), { color: metal, gloss: 0.9 }); n.position.y = s * (h / 2 + 0.045); n.setParent(g);
      const c = M.part(tube(gl, r * 0.88, r * 0.88, 0.02, false), { color: dark(metal, 0.94), gloss: 0.9 }); c.position.y = s * (h / 2 + 0.085); c.setParent(g); });
    return wrap(g);
  }
  if (kind === 'mug') {
    const r = 0.56, h = 1.2, around = 2 * Math.PI * r; let area;
    /* the print sits on the front, whole, like a real mug print (up to 42% of the way round) */
    if (art) { const pw = Math.min(around * 0.42, h * 0.76 * art.ratio), ph = pw / art.ratio, u = pw / (around / 2), v = ph / h; area = [(1 - u) / 2, (1 - v) / 2, 1 / u, 1 / v]; }
    M.part(tube(gl, r, r, h, true, -0.25, 0.5), { color, map: art ? art.map : null, area, inside: true }).setParent(g);
    M.part(tube(gl, r, r, h, true, 0.25, 0.5), { color }).setParent(g);
    M.part(tube(gl, r * 0.93, r * 0.93, h - 0.02), { color: edge, both: true }).setParent(g);
    const rim = M.part(new Torus(gl, { radius: r * 0.965, tube: r * 0.036, radialSegments: 10, tubularSegments: 72 }), { color }); rim.position.y = h / 2; rim.rotation.x = 90 * R; rim.setParent(g);
    const floor = M.part(tube(gl, r * 0.98, r * 0.98, 0.04, false), { color: edge }); floor.position.y = -h / 2 + 0.02; floor.setParent(g);
    const handle = M.part(new Torus(gl, { radius: 0.32, tube: 0.075, radialSegments: 16, tubularSegments: 40, arc: Math.PI }), { color }); handle.rotation.z = -90 * R; handle.position.x = r * 0.97; handle.setParent(g);
    return wrap(g);
  }
  if (kind === 'book') {
    const [w, h] = fit(1.6), d = 0.17, white = [0.96, 0.95, 0.92];
    const c = (z, img, flip) => { const b = box(gl, M, { w, h, d: 0.016, color, art: flip ? null : img, back: flip ? img : null, rest: color }); b.position.z = z; b.setParent(g); };
    c(d / 2, art, false); c(-d / 2, back, true);
    const p = box(gl, M, { w: w - 0.05, h: h - 0.05, d: d - 0.012, color: white, rest: white }); p.position.x = 0.008; p.setParent(g);
    const sp = box(gl, M, { w: 0.02, h, d, color, rest: color }); sp.position.x = -w / 2 + 0.01; sp.setParent(g);
    return wrap(g);
  }
  if (kind === 'sheet') { const [w, h] = fit(1.75); sheet(gl, M, { w, h, art, back, color }).setParent(g); return wrap(g); }
  const [w, h] = fit(1.55); box(gl, M, { w, h, d: Math.min(w, h) * 0.42, art, back, color, rest: edge }).setParent(g); return wrap(g);
}
const wrap = (g) => { const o = new Transform(); g.setParent(o); return o; };
/** A model may come without picture positions or without normals: the drawing needs both. */
function complete(geo) {
  const A = geo.attributes, n = A.position.count || A.position.data.length / 3;
  if (!A.uv) geo.addAttribute('uv', { size: 2, data: new Float32Array(n * 2) });
  if (A.normal) return;
  const p = A.position, out = new Float32Array(n * 3), ix = A.index && A.index.data, packed = p.data.length === n * 3;
  if (packed) for (let i = 0, l = ix ? ix.length : n; i + 2 < l; i += 3) {
    const t = [0, 1, 2].map((k) => (ix ? ix[i + k] : i + k)), P = t.map((k) => [p.data[k * 3], p.data[k * 3 + 1], p.data[k * 3 + 2]]), u = P[1].map((x, k) => x - P[0][k]), w = P[2].map((x, k) => x - P[0][k]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; t.forEach((k) => c.forEach((x, q) => { out[k * 3 + q] += x; }));
  }
  geo.addAttribute('normal', { size: 3, data: out }); // still zero: the shader lights it from the front
}

/** How much of a glTF material you can't see through (1 = solid): clear plastic and glass, or an ordinary see-through colour. */
const solid = (p) => { const t = p.extensions && p.extensions.KHR_materials_transmission; return t && t.transmissionFactor > 0 ? Math.max(0.12, 1 - 0.9 * t.transmissionFactor) : p.alphaMode === 'BLEND' && p.baseColorFactor ? Math.min(1, p.baseColorFactor[3]) : 1; };
/** A picture as it lies on a surface of a model. */
const layOf = (M, s) => ({ map: M.texture(s.image, false), area: artArea(s.ratio, s.surface, s.fit), color: s.color ? rgb(s.color) : [1, 1, 1] });
/** A .glb file, in the middle and brought to the size of the ready shapes. skins: other pictures for its surfaces, by
    material name ({ image, ratio, surface, fit, color }). */
async function model(gl, M, url, S, skins = {}) {
  const gltf = await GLTFLoader.load(gl, url), g = new Transform(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], v = new Vec3();
  const roots = Array.isArray(gltf.scene) ? gltf.scene : [gltf.scene]; roots.forEach((r) => r && r.setParent(g)); g.updateMatrixWorld();
  /* its own pictures first, so it never shows up blank for a moment (a picture that can't be read doesn't hold it back) */
  await Promise.race([Promise.all((gltf.images || []).map((i) => i && i.ready)), new Promise((r) => setTimeout(r, 4000))]);
  const laid = {}, faces = {}; Object.entries(skins).forEach(([k, s]) => { laid[k] = layOf(M, s); });
  g.traverse((n) => { if (!n.geometry) return;
    const p = (n.program && n.program.gltfMaterial) || {}, f = p.baseColorFactor || [1, 1, 1, 1], tex = p.baseColorTexture && p.baseColorTexture.texture;
    const skin = laid[p.name], alpha = solid(p), glow = Math.min(1, 2.4 * Math.max(0, ...(p.emissiveFactor || [0]))), gloss = S.shine * (p.roughnessFactor == null ? 0.7 : 1.2 - p.roughnessFactor);
    const q = skin ? M.part(n.geometry, { ...skin, inside: true, both: true, gloss, glow }) : M.part(n.geometry, { shades: true, alpha, glow, color: tex || p.baseColorFactor ? f.slice(0, 3).map((x) => Math.pow(x, 1 / 2.2)) : rgb(S.color), map: tex || null, both: true, gloss }); n.program = q.program;
    if (p.name) { const u = q.program.uniforms; (faces[p.name] = faces[p.name] || []).push({ u, was: Object.fromEntries(['tMap', 'uHas', 'uArea', 'uInside', 'uColor', 'uTone'].map((x) => [x, u[x].value])) }); }
    complete(n.geometry); });
  const measure = () => { lo.fill(1e9); hi.fill(-1e9); g.updateMatrixWorld(true); g.traverse((n) => { const b = n.geometry && n.geometry.attributes.position; if (!b || !b.min || !b.max) return;
    for (let i = 0; i < 8; i++) { v.set((i & 1 ? b.max : b.min)[0], (i & 2 ? b.max : b.min)[1], (i & 4 ? b.max : b.min)[2]).applyMatrix4(n.worldMatrix); [v.x, v.y, v.z].forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); } }); return hi.map((x, i) => x - lo[i]); };
  const up = standAngle(S.stands, measure()); if (up) { g.rotation.x = up * R; measure(); }
  const big = Math.max(hi[1] - lo[1], Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) * 0.8); if (!(big > 0) || big > 1e8) throw new Error('empty model');
  const k = 1.7 / big, mid = new Transform(); g.position.set(-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -(lo[2] + hi[2]) / 2); g.setParent(mid); mid.scale.set(k); const o = new Transform(); mid.setParent(o);
  o.faces = faces; o.base = (hi[1] - lo[1]) * k / 2; return o; // base: from its middle down to where it stands (the shadow)
}

/**
 * The scene on a canvas. It holds one object, or several of which one shows (add, use).
 * Points on an object are kept as [x, y, z, nx, ny, nz]: the place and the way its surface faces, in the object's own space.
 * @param {{ S: any, art?: any, back?: any, url?: string, skins?: any, tone?: any }} o  art/back: pictures ready to draw ({ image, ratio }); skins: see model(); tone: modeltone.js toneOf()
 */
export async function scene3d({ S, art = null, back = null, url = '', skins = {}, tone = null }) {
  const renderer = new Renderer({ dpr: Math.min(2, window.devicePixelRatio || 1), alpha: true, antialias: true, premultipliedAlpha: true });
  const gl = renderer.gl, camera = new Camera(gl, { fov: 26, near: 0.1, far: 40 }); camera.position.set(0, 0, 7);
  const M = maker(gl, S.shine, tone), ready = (a) => (a ? { map: M.texture(a.image), ratio: a.ratio } : null);
  const make = (o) => (o.S.kind === 'model' ? model(gl, M, o.url, o.S, o.skins) : Promise.resolve(shape(gl, M, o.S.kind, o.S, ready(o.art), ready(o.back))));
  const world = new Transform(), holder = new Transform(); holder.setParent(world);
  let object = await make({ S, art, back, url, skins }), floor = null; object.setParent(holder);
  if (S.shadow) { floor = new Mesh(gl, { geometry: new Plane(gl, { width: 2.3, height: 1.5 }), program: new Program(gl, { vertex: SHADE_V, fragment: SHADE_F, transparent: true, depthWrite: false, cullFace: false }) }); floor.rotation.x = -90 * R; floor.setParent(world); }
  const see = { w: 1, h: 1 }, a = new Vec3(), b = new Vec3();
  return {
    canvas: gl.canvas,
    /** Another object, ready but not showing: { S, art, back, url, skins }. */
    add: make,
    /** The object that shows. */
    current: () => object,
    use(o) { if (!o || o === object) return; object.setParent(null); object = o; object.setParent(holder); },
    /** Other pictures on a model's surfaces, straight away ({} = back to the ones it came with). */
    skin(o, list = {}) {
      Object.entries((o && o.faces) || {}).forEach(([name, meshes]) => { const s = list[name], l = s ? layOf(M, s) : null;
        meshes.forEach(({ u, was }) => { if (u.tMap.own) gl.deleteTexture(u.tMap.own.texture); u.tMap.own = null; Object.entries(was).forEach(([k, v]) => { u[k].value = v; });
          if (l) { u.tMap.value = l.map; u.uHas.value = 1; u.uArea.value = l.area; u.uInside.value = 1; u.uTone.value = 0; u.uColor.value = l.color; } });
        if (l && meshes[0]) meshes[0].u.tMap.own = l.map; });
    },
    size(w, h) { renderer.setSize(w, h); camera.perspective({ aspect: w / h }); see.h = 2 * 7 * Math.tan((26 * R) / 2); see.w = see.h * (w / h); },
    view: () => see,
    draw({ turn, tilt, x, y, k, lift = 0 }) {
      object.rotation.y = turn * R; holder.rotation.x = tilt * R; holder.position.set(x, y + lift, 0); holder.scale.set(k);
      if (floor) { floor.position.set(x, y - ((object.base || 0.85) + 0.13) * k, 0); floor.scale.set(k * (1 - lift), k * (1 - lift), 1); floor.rotation.x = (-90 + tilt * 0.9 + 4) * R; }
      renderer.render({ scene: world, camera });
    },
    /** What is under the pointer (nx, ny from -1 to 1, up is 1): a point on the object, or null. */
    pick(nx, ny) {
      world.updateMatrixWorld(true); const ray = new Raycast(), list = []; ray.castMouse(camera, [nx, ny]); object.traverse((n) => { if (n.geometry && n.geometry.attributes.position) list.push(n); });
      const packed = list.filter((n) => { const p = n.geometry.attributes.position; return !p.stride || p.stride === 12; }), hits = ray.intersectMeshes(packed, { cullFace: false, includeUV: false }), hit = hits[0]; if (!hit) return null;
      const inv = new Mat4().inverse(object.worldMatrix), at = hit.hit.point.clone().applyMatrix4(inv), nor = hit.hit.normal ? hit.hit.normal.clone() : ray.direction.clone().scale(-1);
      if (nor.dot(ray.direction) > 0) nor.scale(-1);
      const end = hit.hit.point.clone().add(nor).applyMatrix4(inv).sub(at).normalize();
      return [at.x, at.y, at.z, end.x, end.y, end.z].map((v) => Math.round(v * 1000) / 1000);
    },
    /** Where a point stands on the canvas: { x, y } from 0 to 1, and whether its side faces the visitor. */
    spot(p) {
      a.set(p[0], p[1], p[2]).applyMatrix4(object.worldMatrix); b.set(p[0] + p[3] * 0.1, p[1] + p[4] * 0.1, p[2] + p[5] * 0.1).applyMatrix4(object.worldMatrix).sub(a);
      const front = b.x * (camera.position.x - a.x) + b.y * (camera.position.y - a.y) + b.z * (camera.position.z - a.z) > 0; camera.project(a);
      return { x: (a.x + 1) / 2, y: (1 - a.y) / 2, front };
    },
    dispose() { try { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch { /* gone */ } gl.canvas.remove(); },
  };
}
