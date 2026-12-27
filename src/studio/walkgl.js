/* The hall of walkhall.js, drawn with OGL: prints with a white edge, their reflection in the floor, coloured gates and
   printed dots. Loaded only when a carousel that walks comes near the screen. */
import { Renderer, Camera, Transform, Program, Mesh, Plane, Box, Texture } from 'ogl';
import { FLOOR, floorDots } from './walkhall';

const R = Math.PI / 180, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const INKS = ['#00a3e0', '#ed0677', '#ffcb08'].map(rgb);
const VERT = `attribute vec3 position; attribute vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix; varying vec2 vUv; varying float vD;
void main(){ vUv = uv; vec4 e = modelViewMatrix * vec4(position, 1.0); vD = -e.z; gl_Position = projectionMatrix * e; }`;
/* kind 0 a plain surface, 1 a print (uMap, uArea = its crop, white edge), 2 a print in the floor, 3 a round dot, 4 a soft shadow, 5 the floor */
const FRAG = `precision highp float; varying vec2 vUv; varying float vD; uniform sampler2D uMap; uniform vec3 uBg, uColor; uniform vec4 uArea; uniform vec2 uEdge; uniform float uHas, uLit, uKind, uVeil;
void main(){ vec3 c = uColor; float a = 1.0;
  if (uKind > 0.5 && uKind < 2.5) { vec2 q = (vUv - uEdge) / (1.0 - 2.0 * uEdge); vec4 m = texture2D(uMap, uArea.xy + q * uArea.zw); c = mix(uColor, m.rgb, uHas);
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) c = vec3(0.96); c *= uLit; if (uKind > 1.5) a = 0.3 * pow(max(0.0, 1.0 - vUv.y * 1.25), 1.6); }
  else if (uKind > 2.5 && uKind < 3.5) a = smoothstep(0.5, 0.46, length(vUv - 0.5)) * 0.92;
  else if (uKind > 3.5 && uKind < 4.5) a = pow(max(0.0, 1.0 - length((vUv - 0.5) * 2.0)), 1.6) * 0.5;
  float far = smoothstep(20.0, uKind > 4.5 ? 48.0 : 78.0, vD); c = mix(c, uBg, far); if (uKind > 1.5 && uKind < 4.5) a *= 1.0 - far;
  a *= smoothstep(2.5, 7.5, vD); if (uKind > 4.5) a = 1.0;
  c = mix(c, uBg, uVeil); gl_FragColor = vec4(c * a, a); }`;

/** @param {{ plan: any, set: any, bg: string }} o */
export function hallScene({ plan, set, bg }) {
  const renderer = new Renderer({ dpr: Math.min(2, devicePixelRatio || 1), alpha: false, antialias: true, premultipliedAlpha: true }), gl = renderer.gl, B = rgb(bg), light = (B[0] * 0.3 + B[1] * 0.59 + B[2] * 0.11) > 0.55;
  gl.clearColor(B[0], B[1], B[2], 1); const camera = new Camera(gl, { fov: plan.kind.fov, near: 0.3, far: 90 }), world = new Transform(), veil = { value: 0 }, K = plan.kind;
  const blank = new Texture(gl, { image: new Uint8Array([255, 255, 255, 255]), width: 1, height: 1, generateMipmaps: false });
  const make = (geometry, kind, color, order, more = {}) => { const m = new Mesh(gl, { geometry, renderOrder: order, program: new Program(gl, { vertex: VERT, fragment: FRAG, transparent: true, depthWrite: kind < 1.5, cullFace: false,
    uniforms: { uMap: { value: blank }, uBg: { value: B }, uColor: { value: color }, uArea: { value: [0, 0, 1, 1] }, uEdge: { value: [0.13 / K.w, 0.13 / K.h] }, uHas: { value: 0 }, uLit: { value: 1 }, uKind: { value: kind }, uVeil: veil, ...more } }) }); m.program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); m.setParent(world); return m; };
  const tone = (k) => B.map((v) => Math.max(0, Math.min(1, v + k))), wide = new Plane(gl, { width: 160, height: 1 - plan.prints[plan.prints.length - 1].z + 160 });
  const floor = make(wide, 5, tone(light ? -0.07 : 0.1), 0); floor.rotation.x = -90 * R; floor.position.set(0, FLOOR - 0.01, plan.prints[plan.prints.length - 1].z / 2);
  const face = new Plane(gl, { width: K.w, height: K.h }), body = new Box(gl, { width: K.w, height: K.h, depth: 0.22 }), pool = new Plane(gl, { width: K.w * 1.25, height: 3 }), dot = new Plane(gl, { width: 0.95, height: 0.95 });
  const prints = plan.prints.map((q) => { const grey = tone(light ? -0.12 : 0.12), f = make(face, 1, grey, 3), b = make(body, 0, light ? [0.8, 0.8, 0.8] : [0.09, 0.1, 0.12], 3), n = [Math.sin(q.r * R), Math.cos(q.r * R)];
    f.position.set(q.x + n[0] * 0.12, 0, q.z + n[1] * 0.12); b.position.set(q.x, 0, q.z); f.rotation.y = b.rotation.y = q.r * R; const all = [f];
    if (set.mirror) { const m = make(face, 2, grey, 1); m.position.set(q.x, 2 * FLOOR, q.z); m.rotation.y = q.r * R; m.scale.y = -1; all.push(m); }
    const s = make(pool, 4, [0, 0, 0], 2); s.rotation.order = 'YXZ'; s.rotation.set(-90 * R, q.r * R, 0); s.position.set(q.x, FLOOR + 0.01, q.z); return { all, lit: 0.5, map: null }; });
  if (set.dots) floorDots(plan).forEach((d, i) => { const m = make(dot, 3, INKS[i % 3], 2); m.rotation.x = -90 * R; m.position.set(d.x, FLOOR + 0.02, d.z); });
  if (set.gates) plan.gates.forEach((g, i) => { const w = K.side * 2.8, top = 5.6, c = INKS[i % 3], bar = (bw, bh, x, y) => { const m = make(new Box(gl, { width: bw, height: bh, depth: 0.5 }), 0, c, 3); m.position.set(x, y, g.z); }; bar(0.45, top - FLOOR, -w / 2, (top + FLOOR) / 2); bar(0.45, top - FLOOR, w / 2, (top + FLOOR) / 2); bar(w + 0.45, 0.45, 0, top); });
  const put = (n, map, area) => prints[n].all.forEach((m) => { const u = m.program.uniforms; u.uMap.value = map || blank; u.uHas.value = map ? 1 : 0; if (area) u.uArea.value = area; });
  return {
    canvas: gl.canvas,
    size(w, h) { renderer.setSize(w, h); camera.perspective({ aspect: w / h }); },
    has: (n) => !!prints[n].map,
    /** A print's picture ({ image, ratio }); null takes it down again. fx, fy = the point that must stay in view, 0 to 1. */
    hang(n, pic, fx = 0.5, fy = 0.5) { const q = prints[n]; if (q.map) gl.deleteTexture(q.map.texture); q.map = null; if (!pic) { put(n, null); return; }
      const want = (K.w - 0.26) / (K.h - 0.26), w = Math.min(1, want / pic.ratio), hh = Math.min(1, pic.ratio / want);
      q.map = new Texture(gl, { image: pic.image, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, anisotropy: 8, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.CLAMP_TO_EDGE }); put(n, q.map, [(1 - w) * fx, (1 - hh) * (1 - fy), w, hh]); },
    /** The hall as the visitor sees it: cam from walkAt, `on` = the print in the light, sway = degrees. */
    draw(cam, on, { sway = 0, quick = false } = {}) { prints.forEach((q, i) => { q.lit = quick ? (i === on ? 1 : 0.6) : q.lit + ((i === on ? 1 : 0.6) - q.lit) * 0.07; q.all.forEach((m) => { m.program.uniforms.uLit.value = q.lit; }); });
      veil.value = cam.veil || 0; camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(0, (cam.r + sway) * R, 0); renderer.render({ scene: world, camera }); },
    dispose() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); gl.canvas.remove(); },
  };
}
