/* ================= CHOOSE PRINT IN 3D · DRAWING (OGL) =================
   Draws a printed thing from a look (printvisual.js): booklet, folded sheet, card, folder, envelope, sticker, or a large
   print beside a person. Everything is measured in centimetres, so sizes are true to each other. Every piece of paper is
   the same bendable slab: it hinges at s = 0 and can curl. Loaded with import() by printstage.js. WebGL 2. */
import { Renderer, Camera, Transform, Program, Mesh, Geometry, Plane, Cylinder, Torus, Texture, Vec3 } from 'ogl';
import { closed, leaves, pilesFor, sheetThick, stuffOf, thick } from './printvisual';

const R = Math.PI / 180;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const ENV = `
uniform float uLamp;
/* a dim studio with one large window lamp and a thin strip lamp; rough = how blurred they look in the paper */
vec3 env(vec3 r, float rough, float metal){
  vec3 l = normalize(vec3(-0.42 + uLamp, 0.72, 0.8)), u = normalize(cross(vec3(0.0, 1.0, 0.0), l)), w = cross(l, u);
  float f = max(dot(r, l), 0.001); vec2 q = vec2(dot(r, u), dot(r, w)) / f; float e = mix(0.03, 1.2, rough), a = mix(0.26, 0.62, rough);
  float m = (1.0 - smoothstep(a - e * 0.3, a + e, abs(q.x))) * (1.0 - smoothstep(0.34 - e * 0.2, 0.34 + e, abs(q.y))) * step(0.002, f);
  m *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.03 + rough, abs(q.x))) * (1.0 - rough);
  vec3 l2 = normalize(vec3(0.9, 0.15 , 0.5)); float s = smoothstep(0.93 - rough * 0.6, 1.0, dot(r, l2));
  float sky = smoothstep(-0.6, 1.0, r.y);
  return vec3(0.16 + 0.34 * sky) + vec3(1.0, 0.985, 0.95) * m * mix(1.5, 1.9, metal) + vec3(0.75, 0.85, 1.0) * s * mix(0.35, 0.8, metal);
}`;
const VERTEX = `#version 300 es
in vec3 position; in vec3 normal; in float side; // position: s along (0 = hinge), y (-0.5 to 0.5), t through (0 to 1); side: 0 top, 1 under, 2 edge
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 cameraPosition, uSize; uniform vec2 uBend, uAt; uniform float uLift, uOff, uDir, uY, uWave;
out vec3 vP, vN, vT, vB, vV; flat out float vSide;
void main(){
  float a0 = uBend.x, k = uBend.y, s = position.x, W = uSize.x, a = a0 + k * s; vec2 p;
  if (abs(k) < 0.002) p = vec2(cos(a0), sin(a0)) * W * s; else p = W / k * vec2(sin(a) - sin(a0), cos(a0) - cos(a));
  p += vec2(cos(a0), sin(a0)) * uOff; vec2 n = vec2(-sin(a), cos(a)), t = vec2(cos(a), sin(a)); p += n * (position.z * uSize.z + uLift) + uAt;
  float wx = 0.0; if (uWave != 0.0) { p.y += uWave * sin(s * 9.0 + position.y * 2.0) * (0.6 - position.y * 0.5); wx = uWave * 9.0 * cos(s * 9.0 + position.y * 2.0) * (0.6 - position.y * 0.5) / W; }
  vec3 nn = vec3(t.x * normal.x + n.x * normal.z - wx * normal.z, normal.y, t.y * normal.x + n.y * normal.z);
  vec4 w = modelMatrix * vec4(p.x * uDir, position.y * uSize.y + uY, p.y, 1.0);
  vP = vec3(s, position.y + 0.5, position.z); vSide = side; nn.x *= uDir;
  vN = mat3(modelMatrix) * nn; vT = mat3(modelMatrix) * vec3(t.x * uDir, 0.0, t.y); vB = mat3(modelMatrix) * vec3(0.0, 1.0, 0.0); vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vP, vN, vT, vB, vV; flat in float vSide; out vec4 o;
uniform sampler2D tTop, tUnder, tMask; uniform vec3 uSize, uBase, uUnder, uEdge, uFin, uFoil; uniform vec4 uTopU, uUnderU; uniform vec2 uHas, uWire;
uniform float uRough, uShine, uGrain, uWeave, uRound, uOuter, uCut, uStripe, uGutter, uFade;
${ENV}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 cm = vP.xy * uSize.xy;
  if (uRound > 0.0 && !(uOuter > 0.5 && vP.x < 0.5)) { vec2 q = abs(cm - uSize.xy * 0.5) - uSize.xy * 0.5 + uRound; if (length(max(q, 0.0)) > uRound) discard; }
  if (uCut > 0.5) { vec2 c = (vP.xy - 0.5) * 2.0;
    if (uCut < 1.5) { if (length(c) > 1.0) discard; }
    else if (uCut < 2.5) { float a = atan(c.y, c.x); if (length(c) > 0.88 + 0.1 * cos(a * 7.0)) discard; }
    else if (uCut < 3.5) { if (abs(c.y) > 1.0 - vP.x * 0.72) discard; }
    else { vec2 q = abs(vP.xy - vec2(uUnderU.z, 0.36)) - vec2(0.2, 0.15) ; if (max(q.x, q.y) < 0.0) discard; } }
  if (uWire.x > 0.0 && abs(cm.x - uWire.y) < 0.17) { float f = fract(vP.y * uWire.x); if (abs(f - 0.5) < 0.22) discard; }
  vec3 v = normalize(vV), n = normalize(vN); bool top = vSide < 0.5, edge = vSide > 1.5; if (dot(n, v) < 0.0) n = -n;
  vec3 paper = edge ? uEdge : top ? uBase : uUnder; float rough = uRough, shine = uShine, foil = 0.0;
  float g = noise(cm * 9.0) * 0.5 + noise(cm * vec2(28.0, 3.5)) * 0.5, close = clamp(1.0 - fwidth(cm.x) * 6.0, 0.0, 1.0); paper *= 1.0 - uGrain * (0.13 * (1.0 - g)) * mix(0.55, 1.0, close);
  if (uWeave > 0.5 && !edge) { float z = uWeave > 1.5 ? 9.0 : 5.0; vec2 q = cm * z, fw = fwidth(q); float vis = clamp(1.2 - max(fw.x, fw.y) * 1.6, 0.0, 1.0); vec2 s = 0.5 + 0.5 * cos(q * 6.2831);
    if (uWeave > 2.5) paper *= 1.0 - 0.6 * vis * step(0.6, s.x * s.y); else paper *= 1.0 - (uWeave > 1.5 ? 0.2 : 0.06) * vis * (1.0 - max(s.x, s.y)); }
  if (edge) { if (uStripe > 0.0) { float q = vP.z * uStripe, w = fwidth(q), l = abs(fract(q) - 0.5) * 2.0; paper *= 1.0 - 0.38 * smoothstep(0.55, 1.0, l) * clamp(1.4 - w * 1.5, 0.0, 1.0) - 0.05 * (1.0 - clamp(1.4 - w * 1.5, 0.0, 1.0)); } rough = 0.9; shine = 0.02; }
  vec3 c = paper;
  if (top && uHas.x > 0.5) { vec2 uv = vec2(mix(uTopU.x, uTopU.y, vP.x), mix(uTopU.z, uTopU.w, vP.y)); vec4 t = texture(tTop, uv); c *= mix(vec3(1.0), t.rgb, t.a);
    if (uFin.x + uFin.y + uFin.z > 0.0) { vec2 e = vec2(0.004); vec4 m = texture(tMask, uv);
      if (uFin.z > 0.0) { float dx = texture(tMask, uv + vec2(e.x, 0)).b - texture(tMask, uv - vec2(e.x, 0)).b, dy = texture(tMask, uv + vec2(0, e.y)).b - texture(tMask, uv - vec2(0, e.y)).b; float d = uTopU.y < uTopU.x ? -1.0 : 1.0; n = normalize(n - (normalize(vT) * dx * d + normalize(vB) * dy) * 1.2 * uFin.z); c *= 1.0 + 0.35 * uFin.z * clamp(dy - dx * d, -0.7, 0.7); }
      if (uFin.x > 0.0) { float a = m.r * uFin.x; rough = mix(rough, 0.03, a); shine = mix(shine, 0.62, a); c *= 1.0 - 0.12 * a; }
      foil = m.g * uFin.y; } }
  if (!top && !edge && uHas.y > 0.5) { vec4 t = texture(tUnder, vec2(mix(uUnderU.x, uUnderU.y, vP.x), vP.y)); c *= mix(vec3(1.0), t.rgb, t.a); }
  if (uGutter > 0.0 && !edge) c *= 1.0 - uGutter * exp(-cm.x * 1.1);
  vec3 r = reflect(-v, n), l = normalize(vec3(-0.3 + uLamp * 0.3, 0.62, 0.9)); float d = max(dot(n, l), 0.0), nv = max(dot(n, v), 0.0);
  vec3 col = c * (edge ? 0.86 : 0.46 + 0.08 * n.y + 0.5 * d + 0.1 * max(dot(n, normalize(vec3(0.9, 0.1, 0.5))), 0.0));
  float fres = 0.4 + 0.6 * pow(1.0 - nv, 3.0); vec3 sp = max(env(r, rough, 0.0) - 0.3 * (1.0 - fres), 0.0) * shine * fres * mix(1.0, 0.5, rough); col = col + sp * (1.0 - 0.45 * col);
  col = mix(col, 1.0 - exp(-col * 2.6) * 1.6, step(0.82, col) * 0.6);
  if (foil > 0.0) { /* metal: bright and dark bands that slide as the light or the sheet moves */
    float band = 0.5 + 0.5 * sin(dot(cm, vec2(0.62, 0.36)) * 0.55 + r.x * 5.0 + r.y * 3.0 + uLamp * 4.0), fine = 0.5 + 0.5 * sin(dot(cm, vec2(0.8, -0.3)) * 1.7 + r.x * 9.0);
    vec3 m = uFoil * (0.5 + 0.42 * band + 0.14 * fine) + vec3(1.0, 0.95, 0.8) * (0.42 * pow(band, 6.0)); col = mix(col, min(m * (0.75 + 0.3 * d), vec3(1.0)), foil); }
  o = vec4(col, 1.0) * uFade; }`;
const METAL_V = `#version 300 es
in vec3 position, normal; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 cameraPosition; out vec3 vN, vV;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const METAL_F = `#version 300 es
precision highp float; in vec3 vN, vV; out vec4 o; uniform vec3 uColor; uniform float uFade;
${ENV}
void main(){ vec3 v = normalize(vV), n = normalize(vN); if (dot(n, v) < 0.0) n = -n; o = vec4(uColor * (0.35 + env(reflect(-v, n), 0.2, 1.0) * 0.9), 1.0) * uFade; }`;
const FLAT_V = `#version 300 es
in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix; out vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SHADE_F = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform vec2 uBox; uniform float uSoft, uAlpha; // a soft shadow of a box: uBox = its size, the plane is uSoft larger on every side
void main(){ vec2 q = abs((vUv - 0.5) * (uBox + 2.0 * uSoft)) - uBox * 0.5 + uSoft * 0.4; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); o = vec4(0.0, 0.0, 0.0, uAlpha * (1.0 - smoothstep(-uSoft * 0.4, uSoft * 1.2, d))); }`;
const PIC_F = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tMap; uniform float uFade; void main(){ vec4 t = texture(tMap, vUv); o = vec4(t.rgb * (0.82 + 0.3 * vUv.y), 1.0) * t.a * uFade; }`;
const LINE_F = `#version 300 es
precision highp float; out vec4 o; uniform vec3 uColor; uniform float uFade; void main(){ o = vec4(uColor, 1.0) * uFade; }`;

/** The slab: top, underside and four edges, cut into N strips along s. */
function slab(gl, N) {
  const P = [], Q = [], S = [], I = [];
  const quadStrip = (f, nor, side) => { const at = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { P.push(...f(i / N, j)); Q.push(...nor); S.push(side); } for (let i = 0; i < N; i++) { const a = at + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  quadStrip((s, j) => [s, j - 0.5, 1], [0, 0, 1], 0); quadStrip((s, j) => [s, j - 0.5, 0], [0, 0, -1], 1);
  quadStrip((s, j) => [s, 0.5, j], [0, 1, 0], 2); quadStrip((s, j) => [s, -0.5, j], [0, -1, 0], 2);
  [0, 1].forEach((s) => { const at = P.length / 3; [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([y, t]) => { P.push(s, y - 0.5, t); Q.push(s ? 1 : -1, 0, 0); S.push(2); }); I.push(at, at + 1, at + 2, at + 2, at + 1, at + 3); });
  return new Geometry(gl, { position: { size: 3, data: new Float32Array(P) }, normal: { size: 3, data: new Float32Array(Q) }, side: { size: 1, data: new Float32Array(S) }, index: { data: new Uint16Array(I) } });
}
const FOIL = { foil: [1, 0.76, 0.33], silver: [0.9, 0.92, 0.95] };
const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** The scene. art: { front, mask, back, pages:[a, b], out, inn } (canvases, printart.js); person: a canvas. */
export function print3d({ person }) {
  const renderer = new Renderer({ dpr: Math.min(2, window.devicePixelRatio || 1), alpha: true, antialias: true, premultipliedAlpha: true, webgl: 2 }), gl = renderer.gl;
  if (!(gl instanceof WebGL2RenderingContext)) throw new Error('no webgl 2');
  const FOV = 24, FAR = 9, camera = new Camera(gl, { fov: FOV, near: 0.5, far: 60 }); camera.position.set(0, 0, FAR);
  const world = new Transform(), holder = new Transform(), turner = new Transform(); holder.setParent(world); turner.setParent(holder);
  const G = slab(gl, 28), lamp = { value: 0 }, texs = new Map(), blank = new Texture(gl, { image: new Uint8Array([0, 0, 0, 0]), width: 1, height: 1, generateMipmaps: false });
  const tex = (c) => { if (!c) return blank; if (!texs.has(c)) texs.set(c, new Texture(gl, { image: c, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, anisotropy: 8, wrapS: gl.REPEAT, wrapT: gl.CLAMP_TO_EDGE })); return texs.get(c); };
  /* every kind of surface is compiled once; each piece only brings its own settings */
  const made = new Map(), make = (vertex, fragment, uniforms, o = {}) => { if (!made.has(fragment)) made.set(fragment, new Program(gl, { vertex, fragment, uniforms: {}, cullFace: false, ...o })); const p = Object.create(made.get(fragment)); p.uniforms = uniforms; return p; };
  /** One piece of paper. o: size [w, h, t], stuff, top / under (canvas), topU, underU [at the hinge, at the far end], mask + fin, and the rest of the shader's settings. */
  const piece = (o, to) => {
    const s = o.stuff || {}, U = { uSize: o.size, uBend: [0, 0], uAt: [0, 0], uLift: 0, uOff: 0, uDir: o.dir || 1, uY: o.y || 0, uWave: 0, uBase: rgb(o.base || s.base || '#ffffff'), uUnder: rgb(o.underBase || s.back || o.base || s.base || '#ffffff'), uEdge: rgb(o.edge || s.base || '#f4f2ec'),
      uTopU: [...(o.topU || [0, 1]), 0, 1], uUnderU: [...(o.underU || [1, 0]), o.windowAt || 0.3, 0], uHas: [o.top ? 1 : 0, o.under ? 1 : 0], uWire: [0, 0], uFin: o.fin || [0, 0, 0], uFoil: o.foil || FOIL.foil, uRough: s.rough ?? 0.6, uShine: s.shine ?? 0.08, uGrain: s.grain || 0, uWeave: s.weave || 0, uRound: o.round || 0, uOuter: o.outer ? 1 : 0, uCut: o.cut || 0, uStripe: o.stripe || 0, uGutter: 0, uFade: 1 };
    const uniforms = Object.fromEntries(Object.entries(U).map(([k, v]) => [k, { value: v }])); Object.assign(uniforms, { uLamp: lamp, tTop: { value: tex(o.top) }, tUnder: { value: tex(o.under) }, tMask: { value: tex(o.mask) } });
    const m = new Mesh(gl, { geometry: G, program: make(VERTEX, FRAGMENT, uniforms), frustumCulled: false }); m.u = uniforms; m.setParent(to); m.set = (x) => { Object.entries(x).forEach(([k, v]) => { uniforms[k].value = v; }); return m; }; return m;
  };
  const metal = (geometry, color, to) => { const m = new Mesh(gl, { geometry, frustumCulled: false, program: make(METAL_V, METAL_F, { uColor: { value: color }, uLamp: lamp, uFade: { value: 1 } }) }); m.setParent(to); return m; };
  const plane = new Plane(gl), shade = (to) => { const m = new Mesh(gl, { geometry: plane, frustumCulled: false, renderOrder: -1, program: make(FLAT_V, SHADE_F, { uBox: { value: [1, 1] }, uSoft: { value: 1 }, uAlpha: { value: 0.3 } }, { transparent: true, depthWrite: false }) }); m.setParent(to);
    m.put = (w, h, soft, x, y, z, a) => { m.program.uniforms.uBox.value = [w, h]; m.program.uniforms.uSoft.value = soft; m.program.uniforms.uAlpha.value = a; m.scale.set(w + soft * 2, h + soft * 2, 1); m.position.set(x, y, z); m.visible = a > 0.004; }; return m; };
  const ringG = new Torus(gl, { radius: 1, tube: 0.075, radialSegments: 8, tubularSegments: 36 }), rod = new Cylinder(gl, { radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 20 }), tip = new Cylinder(gl, { radiusTop: 1, radiusBottom: 0.12, height: 1, radialSegments: 20 });

  /* ---------- what is on the stage ---------- */
  let thing = null, L = null;
  const see = { w: 1, h: 1 }, tmp = new Vec3();
  const shadow = shade(turner);

  function build(look, art, { rtl = false } = {}) {
    if (thing) thing.root.setParent(null); const root = new Transform(); root.setParent(turner); L = look;
    const dir = rtl ? -1 : 1, flip = (u) => (rtl ? u.map((x) => 1 - x) : u), stuff = stuffOf(look.paper), done = stuffOf(look.kind === 'booklet' ? (['same', 'thick'].includes(look.cover) || !look.cover ? look.paper : look.cover) : look.paper, look.finish);
    const has = (f) => look.finish.includes(f), finish = { fin: [has('uv') ? 1 : 0, has('foil') || has('silver') ? 1 : 0, has('emboss') ? 1 : 0], foil: has('silver') && !has('foil') ? FOIL.silver : FOIL.foil, mask: art.mask }, corner = has('round') ? Math.min(0.9, Math.min(look.w, look.h) * 0.09) : 0;
    const book = { front: { top: art.front, topU: flip([0, 1]) }, back: { under: art.back, underU: flip([1, 0]) } };
    let pose = () => {}, flat = [look.w, look.h];
    if (look.kind === 'booklet') pose = booklet(); else if (look.kind === 'fold') pose = folded(); else if (look.kind === 'folder') pose = folder(); else if (look.kind === 'envelope') pose = envelope(); else if (look.kind === 'sign') pose = sign(); else if (look.kind === 'sticker') pose = sticker(); else pose = card();
    thing = { root, pose, piles: null, flat };

    function booklet() {
      const hard = look.bind === 'hard', wire = look.bind === 'wire', T = thick(look), count = leaves(look), opt = { dir, round: corner, outer: true };
      const cv = (o) => piece({ size: [1, 1, T.cover], stuff: done, ...opt, ...o }, root), pg = (o) => piece({ size: [1, 1, 1], stuff, ...opt, round: hard ? 0 : corner, ...o }, root);
      const front = cv({ ...book.front, ...finish }), back = cv(book.back), right = pg({ top: art.pages[1], topU: flip([0, 1]), stripe: count }), left = pg({ under: art.pages[0], underU: flip([1, 0]), stripe: count });
      const spine = wire ? null : cv({ top: art.front, topU: flip([0.004, 0.004]), round: 0 }), fan = [0, 1, 2, 3, 4, 5].map((i) => pg({ top: art.pages[(i + 1) % 2], under: art.pages[i % 2], topU: flip([0, 1]), underU: flip([1, 0]) }));
      const staples = look.bind === 'staple' ? [-1, 1, -2, 2].map((s) => { const m = metal(rod, [0.72, 0.75, 0.8], root); m.s = Math.sign(s); m.inside = Math.abs(s) > 1; return m; }) : [];
      const n = wire ? Math.max(8, Math.round(look.h / 1.35)) : 0, rings = Array.from({ length: n * 2 }, (_, i) => { const m = metal(ringG, [0.2, 0.21, 0.24], root); m.rotation.x = 90 * R; m.i = i; return m; });
      return (a) => {
        const th = a.open * Math.PI * 0.985, sh = a.share, TL = Math.max(0.004, T.pages * sh * 0.5), TR = Math.max(0.01, T.pages - TL), o = ease((a.open - 0.5) / 0.4), w = a.w, h = a.h, over = hard ? 0.3 : 0, hang = wire ? 0.25 : 0, rr = wire ? Math.max(0.62, T.pages * 0.5 + 0.34) : 0;
        const mid = 0.004, bow = 0.17 * o;
        front.set({ uSize: [w + over, h + over * 2, T.cover], uBend: [th, -0.25 * Math.sin(th) * (hard ? 0 : 1)], uLift: TL + mid, uOff: hang, uWire: [n, rr - hang] }); back.set({ uSize: [w + over, h + over * 2, T.cover], uLift: -TR - T.cover - mid, uOff: hang, uWire: [n, rr - hang] });
        right.set({ uSize: [w, h, TR], uBend: [bow, -bow * 1.5], uLift: -TR, uOff: hang, uGutter: 0.42 * a.open, uWire: [n, rr - hang] });
        left.set({ uSize: [w, h, TL], uBend: [th - bow, bow * 1.5 - 0.25 * Math.sin(th) * (hard ? 0 : 1) * (1 - o)], uLift: 0, uOff: hang, uGutter: 0.42 * a.open, uWire: [n, rr - hang] }); left.visible = sh > 0.03;
        fan.forEach((m, i) => { const f = (i + 1) / (fan.length + 1); m.visible = a.fan > 0.02; m.set({ uSize: [w, h, 0.02], uBend: [th * (a.fan * f + (1 - a.fan) * (f > 0.5 ? 0.985 : 0.015)), (0.55 - f) * 0.9 * a.fan], uLift: 0, uOff: hang, uGutter: 0.3, uWire: [n, rr - hang] }); });
        const A = [0, -TR - T.cover - mid], Bz = TL + mid + T.cover, B = [-Math.sin(th) * Bz, Math.cos(th) * Bz], dx = B[0] - A[0], dz = B[1] - A[1], cord = Math.max(0.01, Math.hypot(dx, dz)), k = look.bind === 'staple' ? -1.9 * (1 - o * 0.8) : hard ? -0.5 : -0.001;
        if (spine) spine.set({ uSize: [cord * (k < -0.01 ? (-k / 2) / Math.sin(-k / 2) : 1), h + over * 2, 0.02], uBend: [Math.atan2(dz, dx) - k / 2, k], uAt: A, uLift: -0.012 });
        const out = cord * 0.5 * Math.tan(Math.abs(k) / 4) + 0.045, m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; staples.forEach((s) => { if (s.inside) { s.visible = a.open > 0.5; s.position.set(0, s.s * h * 0.22, 0.24); s.scale.set(0.11, 1.7, 0.11); return; } s.position.set(dir * (m[0] - (dz / cord) * out), s.s * h * 0.25, m[1] + (dx / cord) * out); s.scale.set(0.05, 1.25, 0.05); });
        rings.forEach((r) => { const i = r.i >> 1; r.position.set(0, h * ((i + 0.5) / n - 0.5) + (r.i % 2 ? 0.13 : -0.13), (TL - TR) * 0.5 * (1 - a.open)); r.scale.set(rr); });
        return { x: (dir * (w - w * a.open)) / 2, z: -TR - T.cover, wide: w * (1 + a.open), from: a.open * w };
      };
    }
    function folded() {
      const kind = look.fold, shares = kind === 'half' ? [0.5, 0.5] : kind === 'gate' ? [0.25, 0.5, 0.25] : [1 / 3, 1 / 3, 1 / 3], t = 0.035, n = shares.length; flat = [look.w, look.h];
      /* places on the flat sheet, seen from the inside: first panel, middle, last. The outside is its mirror. */
      const inU = shares.map((s, i) => { const a = shares.slice(0, i).reduce((x, y) => x + y, 0); return [a, a + s]; }), at = (i, side) => (side === 'in' ? inU[i] : [1 - inU[i][0], 1 - inU[i][1]]);
      const P = (i, dir2, topSide, topU, underSide, underU) => piece({ size: [1, 1, t], stuff: done, dir: dir * dir2, round: corner, outer: true, top: topSide === 'out' ? art.out : art.inn, topU: flip(topU), under: underSide === 'out' ? art.out : art.inn, underU: flip(underU), ...(topSide === 'out' ? finish : {}) }, root);
      const o0 = at(0, 'out'), i0 = at(0, 'in'), first = P(0, 1, 'out', [o0[1], o0[0]], 'in', [i0[1], i0[0]]), i1 = at(1, 'in'), o1 = at(1, 'out'), mid = P(1, 1, 'in', i1, 'out', o1); mid.set({ uOuter: 0, uRound: 0 });
      let last = null; if (n > 2) { const i2 = at(2, 'in'), o2 = at(2, 'out'); last = P(2, -1, 'out', o2, 'in', i2); }
      return (a) => { const w = a.w, h = a.h, a1 = Math.PI * (n > 2 && kind === 'tri' ? ease(a.open * 1.45) : a.open), a2 = Math.PI * (kind === 'tri' ? ease((a.open - 0.3) / 0.7) : a.open), s = shares.map((x) => x * w), z = kind === 'z';
        const gap = kind === 'tri' ? t * 1.6 : t * 0.4; first.set({ uSize: [s[0] - 0.02, h, t], uBend: [a1, -0.1 * Math.sin(a1)], uLift: t + gap * (1 - a.open) }); mid.set({ uSize: [s[1], h, t] });
        if (last) { const x = dir * s[1]; last.position.set(x, 0, 0); last.set({ uSize: [s[2] - 0.02, h, t], uBend: [z ? -a2 : a2, 0.1 * Math.sin(a2) * (z ? 1 : -1)], uLift: z ? -t * 1.2 : t * 1.15 }); }
        const wide = s[1] + s[0] * ease(a.open) + (last ? s[2] * ease(a.open) : 0); return { x: (dir * (s[1] - s[0] * ease(a.open) + (last ? s[2] * ease(a.open) : 0))) / 2, z: -0.1, wide, from: s[0] * ease(a.open) }; };
    }
    function folder() {
      const t = 0.06, c = (o) => piece({ size: [1, 1, t], stuff: done, dir, round: corner, outer: true, ...o }, root), front = c({ ...book.front, ...finish }), back = c(book.back), pr = c({ round: 0, top: art.back, topU: flip([0, 1]) }), pl = look.pockets === 'two' ? c({ round: 0, under: art.back, underU: flip([1, 0]) }) : null;
      const sheet = piece({ size: [1, 1, 0.03], stuff: stuffOf('matte'), dir, top: art.pages[1], topU: flip([0, 1]) }, root), bc = look.slot ? piece({ size: [1, 1, 0.05], stuff: stuffOf('ivory'), dir, top: art.front, topU: flip([0, 1]) }, root) : null;
      return (a) => { const th = a.open * Math.PI * 0.97, w = a.w, h = a.h, ph = h * 0.34, py = -(h - ph) / 2;
        front.set({ uSize: [w, h, t], uBend: [th, 0], uLift: 0.12 }); back.set({ uSize: [w, h, t], uLift: -t }); pr.set({ uSize: [w - 0.1, ph, 0.03], uLift: 0.05, uY: py }); sheet.set({ uSize: [Math.min(21, w - 1), Math.min(29.7, h - 1), 0.03], uLift: 0.01, uOff: 0.4, uY: 0.3 }); if (pl) { pl.set({ uSize: [w - 0.1, ph, 0.03], uBend: [th, 0], uLift: 0.08, uY: py }); }
        if (bc) bc.set({ uSize: [8.5, 5.4, 0.05], uLift: 0.085, uOff: (w - 8.5) / 2, uY: py + 0.4 }); return { x: (dir * w * (1 - a.open)) / 2, z: -0.1, wide: w * (1 + a.open), from: a.open * w }; };
    }
    function envelope() {
      const win = look.window === 'yes', c = (o) => piece({ size: [1, 1, 0.02], stuff: done, dir, ...o }, root), front = c({ top: art.front, topU: flip([0, 1]), cut: win ? 4 : 0, windowAt: 0.32 }), letter = c({ stuff: stuffOf('matte'), top: art.pages[1], topU: flip([0, 1]) }), back = c({}), flap = c({ cut: 3 }), hinge = new Transform(); flap.setParent(hinge); hinge.setParent(root); hinge.rotation.z = -90 * R; flap.u.uDir.value = 1;
      return (a) => { const w = a.w, h = a.h; front.set({ uSize: [w, h, 0.02], uLift: 0.03 }); letter.set({ uSize: [w - 0.6, h - 0.6, 0.02], uLift: 0, uOff: 0.3 }); back.set({ uSize: [w, h, 0.02], uLift: -0.04 }); hinge.position.set((dir * w) / 2, h / 2, -0.05); flap.set({ uSize: [h * 0.52, w, 0.02], uBend: [-0.1, 0.1], uLift: -0.02 }); return { x: (dir * w) / 2, z: -0.1, wide: w, from: 0 }; };
    }
    function card() {
      const t = Math.max(0.03, sheetThick(look.paper)), two = look.sides !== 's1', o = { size: [1, 1, t], stuff: done, dir, round: corner }, pads = look.supply === 'pads', front = piece({ ...o, top: art.front, topU: flip([0, 1]), under: two ? art.back : null, underU: flip([1, 0]), ...finish }, root), pad = pads ? piece({ size: [1, 1, 1], stuff, dir, stripe: 40, base: '#f7f6f2' }, root) : null;
      const other = new Transform(); other.setParent(root); const twin = piece({ ...o, dir: -dir, under: art.front, underU: flip([0, 1]), top: two ? art.back : null, topU: flip([1, 0]), stuff: two ? done : { ...done, base: done.back || done.base } }, other);
      return (a) => { const w = a.w, h = a.h, b = a.back, bend = look.kind === 'card' && t < 0.05 && !pads ? 0.12 : 0; front.set({ uSize: [w, h, t], uBend: [bend / 2, -bend] }); if (pad) pad.set({ uSize: [w, h, Math.min(1.2, w * 0.06)], uLift: -Math.min(1.2, w * 0.06) - 0.01 });
        twin.visible = b > 0.02; twin.set({ uSize: [w, h, t], uBend: [bend / 2, -bend] }); const wide = w > h * 1.1, sx = wide ? 0 : w * 1.12 * b, sy = wide ? -h * 1.14 * b : 0; other.position.set(dir * (w + sx), sy, -0.25 * (1 - b) - 0.05);
        return { x: (dir * (w + sx)) / 2, y: sy / 2, z: -0.12, wide: w + sx, high: h + Math.abs(sy), from: 0, soft: 1 - b * 0.4, second: b > 0.02 ? [dir * (w / 2 + sx), sy] : null }; };
    }
    function sticker() {
      const cut = { round: 1, cut: 2 }[look.shape] || 0, rolls = look.supply === 'rolls' && !look.one, sheets = look.supply === 'sheets' && !look.one, N = sheets ? 4 : 1, st = { size: [1, 1, 0.02], stuff: done, dir, cut, round: cut ? 0 : corner };
      const liner = piece({ size: [1, 1, 0.02], stuff: stuffOf('sticker'), base: '#f4e6b8', dir, round: 0 }, root), all = Array.from({ length: N }, () => piece({ ...st, top: art.front, topU: flip([0, 1]), ...finish }, root)), roll = rolls ? piece({ size: [1, 1, 0.9], stuff: stuffOf('matte'), base: '#f4e6b8', dir, stripe: 22 }, root) : null, round = rolls ? [0, 1, 2, 3, 4, 5].map(() => piece({ ...st, under: art.front, underU: flip([1, 0]), underBase: done.base }, root)) : [];
      return (a) => { const w = a.w, h = a.h, g = Math.max(0.3, Math.min(w, h) * 0.1), cols = sheets ? 2 : 1, W = cols * (w + g) + g, H = cols * (h + g) + g; liner.set({ uSize: [W, H, 0.02], uLift: -0.03 });
        all.forEach((m, i) => { m.position.set(dir * (g + (i % 2) * (w + g)), sheets ? (i < 2 ? 1 : -1) * (h + g) / 2 : 0, 0); const up = i === N - 1 ? 0.75 : 0; m.set({ uSize: [w, h, 0.02], uBend: [0, up] }); });
        if (roll) { const r = Math.max(w * 0.95, h * 0.55), len = 2 * Math.PI * r, step = (2 * Math.PI) / 6, k = Math.min(1, (len / 6) * 0.92 / w); roll.set({ uSize: [len, H, 0.9], uBend: [0, 2 * Math.PI * 0.999] }); const cx = -(r + g); roll.position.set(dir * cx, 0, 0);
          round.forEach((m, i) => { m.position.set(dir * cx, 0, 0); const s = w * k, a0 = i * step - s / r / 2 - 0.4; m.set({ uSize: [s, h * k, 0.02], uBend: [a0, s / (r + 0.05)], uAt: [Math.sin(a0) * (r + 0.03), r - Math.cos(a0) * (r + 0.03)] }); });
          return { x: (dir * (W - 2 * r - g)) / 2, z: -0.1, wide: W + 2 * r + g, high: H, from: 2 * r + g }; }
        return { x: (dir * W) / 2, z: -0.05, wide: W, high: H, from: 0, mark: sheets ? null : [w, h] }; };
    }
    function sign() {
      const cloth = ['banner', 'mesh', 'canvas'].includes(look.paper), t = cloth ? 0.15 : Math.max(0.05, sheetThick(look.paper)) * 2, body = piece({ size: [1, 1, t], stuff: done, dir, top: art.front, topU: flip([0, 1]), ...finish, edge: look.paper === 'acrylic' ? '#a9dbe0' : '#f2f2f2', round: corner }, root);
      const eyes = has('eyelets') ? [[0, -1], [0, 1], [1, -1], [1, 1], [0.5, -1], [0.5, 1]].map((p) => { const m = metal(ringG, [0.86, 0.72, 0.42], root); m.p = p; return m; }) : [];
      return (a) => { const w = a.w, h = a.h, y = signUp(h), wave = cloth ? Math.min(w, h) * 0.006 : 0; body.set({ uSize: [w, h, t], uY: y, uWave: wave, uLift: 1 }); eyes.forEach((m) => { const e = Math.min(6, Math.min(w, h) * 0.05); m.position.set(dir * (e + (w - 2 * e) * m.p[0]), y + m.p[1] * (h / 2 - e), 1 + t + wave * 1.3); m.scale.set(e * 0.6); });
        return { x: (dir * w) / 2, y, z: 0, wide: w, high: h, from: 0 }; };
    }
  }
  /** The middle of a large print above the ground, in cm: at eye height, but never in the floor. */
  const signUp = (h) => (h < 40 ? 150 : Math.max(h / 2 + 12, Math.min(150, h / 2 + 90)));

  /* ---------- piles for a quantity ---------- */
  let heap = null;
  function pile(look, art, qty, { rtl = false } = {}) {
    if (heap) { heap.root.setParent(null); heap = null; } if (!qty) return; const P = pilesFor(look, qty), c = closed(look), root = new Transform(); root.setParent(turner);
    const gapX = c.w * 0.12, gapY = c.h * 0.1, stuff = stuffOf(look.paper, look.finish), done = { stuff, top: look.kind === 'fold' ? art.out : art.front, topU: look.kind === 'fold' ? (rtl ? [0, look.fold === 'half' ? 0.5 : 1 / 3] : [look.fold === 'half' ? 0.5 : 2 / 3, 1]) : [0, 1] };
    const all = Array.from({ length: P.piles }, (_, i) => { const m = piece({ size: [1, 1, 1], stripe: 1, base: stuff.base, ...done }, root), sh = shade(root), col = i % P.cols, row = Math.floor(i / P.cols), n = i === P.piles - 1 ? P.last : P.each;
      m.set({ uStripe: Math.min(n, 24) }); return { m, sh, n, x: (col - (P.cols - 1) / 2) * (c.w + gapX), y: ((P.rows - 1) / 2 - row) * (c.h + gapY), tilt: Math.sin(i * 12.9) * 0.035 }; });
    const W = P.cols * (c.w + gapX), H = P.rows * (c.h + gapY); heap = { root, W, H, high: P.high, t: 0, pose(p) { all.forEach((q, i) => { const up = ease(p * 1.6 - (i / all.length) * 0.6), z = Math.max(0.02, P.high * (q.n / P.each) * up); q.m.set({ uSize: [c.w, c.h, z], uFade: Math.min(1, up * 4) }); q.m.visible = up > 0.01; q.m.position.set(q.x - c.w / 2, q.y, 0); q.m.rotation.z = q.tilt; q.sh.put(c.w, c.h, Math.min(c.w, c.h) * 0.14, q.x + c.w * 0.04, q.y - c.h * 0.03, -0.05, 0.34 * up); }); } };
  }

  /* ---------- the things beside it, for scale ---------- */
  const man = new Mesh(gl, { geometry: plane, frustumCulled: false, program: make(FLAT_V, PIC_F, { tMap: { value: tex(person) }, uFade: { value: 0 } }, { transparent: true }) }), manShade = shade(turner); man.setParent(turner); man.scale.set(72, 170, 1);
  const pen = new Transform(); pen.setParent(turner); const pens = [[rod, [0.16, 0.3, 0.62], 0.42, 9.6, 0], [tip, [0.75, 0.77, 0.8], 0.42, 2.2, -5.9], [rod, [0.14, 0.15, 0.18], 0.44, 2.4, 5.6]].map(([g, c, r, len, y]) => { const m = metal(g, c, pen); m.scale.set(r, len, r); m.position.y = y; return m; }); const penShade = shade(turner);
  let ghosts = []; const lineProg = (c) => make(FLAT_V, LINE_F, { uColor: { value: c }, uFade: { value: 0 } }, { transparent: true, depthWrite: false });
  const frameG = new Geometry(gl, { position: { size: 3, data: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]) }, uv: { size: 2, data: new Float32Array(8) } });
  /** Outlines of the other sizes, from the same corner. */
  function outlines(list, color) { ghosts.forEach((g) => g.m.setParent(null)); ghosts = (list || []).map((s) => { const m = new Mesh(gl, { geometry: frameG, mode: gl.LINE_LOOP, frustumCulled: false, program: lineProg(rgb(color)) }); m.setParent(turner); return { m, ...s }; }); }

  let last = { cx: 0, cy: 0, k: 1, a: null };
  return {
    canvas: gl.canvas, build, pile, outlines, ready: () => !!thing,
    size(w, h) { renderer.setSize(w, h); camera.perspective({ aspect: w / h }); see.h = 2 * FAR * Math.tan((FOV * R) / 2); see.w = see.h * (w / h); },
    /** How large to draw it (world units for one cm) so that all of it shows. */
    fit(look, v, { big = null, piles = false, friend = '', room = [0.84, 0.76] } = {}) {
      const c = closed(look), o = v.open; let w, h;
      if (piles && heap) { w = heap.W; const c1 = Math.cos((v.roll || 0) * R), s1 = Math.abs(Math.sin((v.roll || 0) * R)); w = (heap.W * c1 + heap.H * s1) * 1.04; h = (heap.H * c1 + heap.W * s1) * Math.cos(v.lean * R) + heap.high * 1.6; }
      else if (look.kind === 'sign') { const y = signUp(look.h); w = (look.w + (friend ? 95 : 0)) * (friend ? 1.1 : 1); h = Math.max(friend ? 182 : 0, y + look.h / 2) + 8; if (v.near > 1.05) { w = look.w; h = look.h; } }
      else { const b = big ? closed({ ...look, w: big.w, h: big.h }) : c; w = look.kind === 'fold' ? b.w * (1 + (look.fold === 'half' || look.fold === 'gate' ? 1 : 2) * o) : ['booklet', 'folder'].includes(look.kind) ? b.w * (1 + o) : b.w; h = b.h * Math.cos(v.lean * R * 0.8);
        if (look.kind === 'sticker') { const n = look.supply === 'sheets' && !look.one ? 2 : 1; w = b.w * n * 1.25 + (look.supply === 'rolls' && !look.one ? b.w * 3 : 0); h = b.h * n * 1.25; } if (v.back) { if (b.w > b.h * 1.1) h *= 2.2; else w *= 2.2; }
        if (friend === 'pen') { w += 6; h = Math.max(h, 16); } if (friend === 'person') { w += 95; h = Math.max(h, 182); } }
      return Math.min((see.w * room[0]) / w, (see.h * room[1]) / h);
    },
    /** One frame. a = everything that moves: { w, h, open, fan, share, back, turn, lean, k, ax, ay, near, man, pen, piles, lamp, dx, dy, ghost } */
    draw(a, { rtl = false } = {}) {
      if (!thing || !L) return; const dir = rtl ? -1 : 1, e = thing.pose(a), sign = L.kind === 'sign'; lamp.value = a.lamp;
      thing.root.visible = a.piles < 0.98; if (heap) { heap.root.visible = a.piles > 0.02; heap.pose(a.piles); } const gone = 1 - ease(a.piles * 2);
      const cx = e.x, cy = e.y || 0, high = e.high || a.h, g = Math.max(0.001, gone);
      thing.root.position.set(-cx * 1, -cy + (sign ? cy : 0), 0); thing.root.scale.set(g);
      const facing = Math.max(0, Math.cos(a.turn * R)); shadow.put(e.wide * g, high * g, Math.min(e.wide, high) * 0.13, (sign ? 0 : e.wide * 0.02) * dir, (sign ? cy : 0) - high * 0.035, e.z - (sign ? 1 : 0.5), 0.36 * facing * gone);
      /* a person or a pen beside it */
      const base = sign ? 0 : -high / 2, side = -dir, ph = 170; man.visible = a.man > 0.01; if (man.visible) { const x = side * (e.wide / 2 + 48); man.position.set(x, base + ph / 2, 22); man.rotation.y = -a.turn * R; man.program.uniforms.uFade.value = a.man; manShade.rotation.x = -90 * R; manShade.put(46, 22, 16, x, base + 0.5, 22, 0.4 * a.man); } else manShade.visible = false;
      pen.visible = a.pen > 0.01; if (pen.visible) { const x = side * (e.wide / 2 + 2.6); pen.position.set(x, -high / 2 + 7.2, 0.45); pen.rotation.z = 0.12 * side; pens.forEach((m) => { m.program.uniforms.uFade.value = a.pen; }); penShade.rotation.z = pen.rotation.z; penShade.put(0.9, 13.6, 0.9, x + 0.35, -high / 2 + 6.8, e.z - 0.3, 0.4 * a.pen); } else penShade.visible = false;
      ghosts.forEach((q) => { const show = Math.max(q.w / a.w, q.h / a.h) < 2.4 && (Math.abs(q.w - a.w) + Math.abs(q.h - a.h)) / a.w > 0.04; q.f = (q.f || 0) + ((show ? 0.55 : 0) - (q.f || 0)) * 0.12; q.m.visible = q.f > 0.01 && gone > 0.5; q.m.program.uniforms.uFade.value = q.f * a.ghost; q.m.scale.set(q.w * dir, q.h, 1); q.m.position.set((-e.wide / 2) * dir, -high / 2 + (sign ? cy : 0), -0.02); });
      /* where it stands: the part being looked at comes to the middle */
      const k = a.k * (1 + (a.near - 1) * gone), t = a.turn * R, l = a.lean * R, px = (a.ax * e.wide * 0.5) * dir, py = a.ay * high * 0.5;
      const X = px * Math.cos(t), Z = -px * Math.sin(t), Y = py * Math.cos(l) + Z * Math.sin(l);
      let ox = -X * k, oy = -Y * k; if (sign && a.piles > 0.5) oy = 0; else if (sign) { const mid = Math.max(182 * (a.man > 0.3 ? 1 : 0), cy + high / 2) / 2 + 2, m = Math.min(1, Math.max(0, (a.near - 1) / 0.1)); oy = -(mid * (1 - m) + (cy + py) * m) * k; ox += -side * 48 * a.man * k * (1 - m) * Math.cos(t); }
      else if (a.man > 0.01) { oy += -(Math.max(0, 182 - high) / 2) * k * a.man; ox += -side * 48 * a.man * k; } else if (a.pen > 0.01) { ox += -side * 2.6 * k * a.pen; oy += -(Math.max(0, 14.6 - high) / 2) * k * a.pen; }
      turner.rotation.y = t; turner.rotation.z = (a.roll || 0) * R; holder.rotation.x = -l; holder.scale.set(k); holder.position.set(ox + a.dx, oy + a.dy, 0);
      renderer.render({ scene: world, camera }); last = { wide: e.wide, high, cy: sign ? cy : 0, dir, mark: e.mark };
    },
    /** Corners of the object on the canvas (0 to 1), for the measuring lines: bottom start, bottom end, top end, top start. */
    corners() { const [wide, high] = last.mark || [last.wide, last.high], { cy } = last; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { tmp.set((x * wide) / 2, cy + (y * high) / 2, 0).applyMatrix4(turner.worldMatrix); camera.project(tmp); return [(tmp.x + 1) / 2, (1 - tmp.y) / 2]; }); },
    /** Lets go of pictures that are no longer on it. */
    clean(keep) { texs.forEach((t, c) => { if (c !== person && !keep.includes(c)) { gl.deleteTexture(t.texture); texs.delete(c); } }); },
    dispose() { try { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch { /* gone */ } gl.canvas.remove(); },
  };
}
