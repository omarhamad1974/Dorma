/* ================= 3D OBJECT ON SCROLL · RULES (pure) =================
   Section type turn3d: one object stands still on the screen and turns while the visitor scrolls, moving aside for the
   words of each stop. The object is a ready shape carrying the editor's own artwork, a video of a real product filmed on
   a turntable, or a 3D model file (.glb). This file holds the choices, where the object is at every moment, and the
   check of a .glb file. Drawn by turn3dsite.js (section), turn3dgl.js (shapes and models, OGL, loaded only when such a
   section comes near) and turn3dframes.js (turntable videos). No DOM. Tested in tests/turn3d.test.ts. */

export const T3_KINDS = [['box', 'Product box'], ['bag', 'Paper bag'], ['can', 'Can or jar'], ['mug', 'Mug'], ['book', 'Book or catalogue'], ['sheet', 'Poster or sheet'], ['video', 'My turntable video'], ['model', 'My 3D model (.glb file)']];
/** How an uploaded model stands. Many are made lying flat, which would show only their edge. */
export const T3_STANDS = [['', 'Automatic (one that lies flat is stood up)'], ['made', 'The way it was made'], ['up', 'Stood up, its top facing visitors'], ['under', 'Stood up, its underside facing visitors'], ['table', 'Lying on a table, seen from above']];
/** The angle (degrees) that stands a model up; box = its size as made [w, h, d]. */
export const standAngle = (stands, [w = 0, h = 0, d = 0] = []) => stands === 'up' ? 90 : stands === 'under' ? -90 : stands === 'made' || stands === 'table' ? 0 : h < 0.3 * Math.min(w, d) ? 90 : 0;
/** Which settings each kind of object uses, so the studio only shows those (fieldsFor `when`). */
const kindOf = (s) => (s && s.kind) || 'box';
export const T3_NEEDS = { art: (s) => !['video', 'model'].includes(kindOf(s)), back: (s) => ['box', 'bag', 'book', 'sheet'].includes(kindOf(s)), video: (s) => kindOf(s) === 'video', model: (s) => kindOf(s) === 'model', shape: (s) => kindOf(s) !== 'video' };
export const T3_SIDES = [['start', 'Start side (left in English, right in Arabic)'], ['end', 'End side'], ['center', 'Centre, under the object']];
export const T3_FACES = [['', 'Keep turning'], ['front', 'Stop at the front'], ['side', 'Stop at a side'], ['back', 'Stop at the back']];
/** One stop. */
export const stopBlank = (title = '', text = '', side = 'start') => ({ title, text, side, face: '', zoom: 1, button: { label: '', action: { type: 'none', target: '' } } });
export const turn3dBlank = () => ({ kind: 'box', art: '', art2: '', color: '#f3f1ea', video: '', model: '', stands: '', credit: '', still: '', turns: 1, start: -25, tilt: 8, size: 1, shine: 0.35, shadow: true, pointer: true, frames: 48, soft: false, phones: true,
  stops: [stopBlank('A heading for the first stop', 'A few lines about it.', 'start'), stopBlank('What to look at next', 'The object turns and moves aside while visitors scroll.', 'end'), stopBlank('One last thing', 'End with a button if you like.', 'start')] });

const pick = (v, list, d) => (list.some((x) => x[0] === v) ? v : d);
const clamp = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);

/** The section's settings, cleaned, with only the stops that show. */
export function turn3dSettings(sec = {}) {
  const s = sec || {}, stops = (Array.isArray(s.stops) ? s.stops : []).filter((x) => x && !x.hidden)
    .map((x) => ({ ...x, side: pick(x.side, T3_SIDES, 'start'), face: pick(x.face, T3_FACES, ''), zoom: clamp(x.zoom, 0.5, 1.8, 1) }));
  return { kind: pick(s.kind, T3_KINDS, 'box'), color: hex(s.color) ? s.color : '#f3f1ea', turns: clamp(s.turns, 0, 5, 1), start: clamp(s.start, -180, 180, -25), tilt: clamp(s.tilt, -30, 45, 8),
    size: clamp(s.size, 0.4, 1.8, 1), sizePhone: clamp(s.sizePhone, 0.4, 1.8, 0), shine: clamp(s.shine, 0, 1, 0.35), shadow: s.shadow !== false, pointer: s.pointer !== false, frames: Math.round(clamp(s.frames, 12, 90, 48)), soft: !!s.soft, stands: pick(s.stands, T3_STANDS, ''), phones: s.phones !== false,
    stops: stops.length ? stops : [{ ...stopBlank(), zoom: 1 }] };
}
/** Is there something to show for this kind? (A shape always has its colour.) */
export const hasObject = (sec) => { const k = turn3dSettings(sec).kind; return k === 'video' ? !!sec.video : k === 'model' ? !!sec.model : true; };
/** The picture that stands in for the object: the one chosen for it, else the artwork. */
export const stillOf = (sec) => sec.still || (['video', 'model'].includes(sec.kind) ? '' : sec.art) || '';
/** May the object move for this visitor? */
export const turn3dOk = ({ webgl = false, reduce = false, saveData = false, phone = false, phones = true, kind = 'box' } = {}) => !reduce && !saveData && !(phone && !phones) && (kind === 'video' || webgl);

/** Which model stands there at each stop: the stop's own, else the one before it, else the section's. [index of the stop that brings it, -1 = the section's]. */
export const modelPlan = (stops) => { let now = -1; return stops.map((s, i) => { if (s.model) now = i; return now; }); };
const FACE = { front: 0, side: 90, back: 180 };
/**
 * The angle (degrees) at each stop. The object always turns the same way: a stop that shows a side waits for the next
 * time that side comes round. With one stop there are two angles: where it starts and where it ends.
 */
export function turnPlan(stops, { start = 0, turns = 1 } = {}) {
  const n = stops.length;
  if (n < 2) { const a = stops[0] && stops[0].face ? FACE[stops[0].face] : null; return a == null ? [start, start + 360 * turns] : [a - 360 * turns, a]; }
  const by = (360 * turns) / (n - 1), out = [];
  stops.forEach((s, i) => {
    const f = s.face ? FACE[s.face] : null;
    if (!i) { out.push(f == null ? start : f); return; }
    const prev = out[i - 1];
    if (f == null) { out.push(prev + by); return; }
    /* the nearest turn to the usual one that ends on that side, but always forwards */
    let a = f + 360 * Math.round((prev + by - f) / 360); while (a < prev + 30) a += 360;
    out.push(a);
  });
  return out;
}
const ease = (t) => t * t * (3 - 2 * t);
/** Where the object is at scroll progress p (0 to 1): { turn, side (-1 start, 0 centre, 1 end: where the object stands), zoom, under (0 to 1: the words are underneath, so it moves up) }. */
export function poseAt(S, p, plan = turnPlan(S.stops, S)) {
  const below = (s) => (s.side === 'center' ? 1 : 0), st = S.stops, where = (s) => (s.side === 'center' ? 0 : s.side === 'end' ? -1 : 1), q = Math.max(0, Math.min(1, p));
  if (st.length < 2) return { turn: plan[0] + (plan[1] - plan[0]) * q, side: where(st[0]), zoom: st[0].zoom, under: below(st[0]) };
  const f = q * (st.length - 1), i = Math.min(st.length - 2, Math.floor(f)), t = f - i;
  /* it rests a little at every stop, and never stands completely still in between */
  const e = 0.12 * t + 0.88 * ease(Math.max(0, Math.min(1, (t - 0.12) / 0.76))), a = st[i], b = st[i + 1], mix = (x, y) => x + (y - x) * e;
  return { turn: mix(plan[i], plan[i + 1]), side: mix(where(a), where(b)), zoom: mix(a.zoom, b.zoom), under: mix(below(a), below(b)) };
}
/** Which frame of a turntable video shows at an angle. */
export const frameAt = (turn, count) => { const f = Math.round(((((turn % 360) + 360) % 360) / 360) * count) % count; return f || 0; };

/** How many copies of the artwork go round a body so it is not stretched. body = width ÷ height of the unrolled side. */
export const copies = (art, body) => Math.max(1, Math.min(4, Math.round(body / (art || 1))));

/* ---------- .glb files ---------- */
/** The JSON part of a .glb. */
const glbJson = (buffer) => JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, new DataView(buffer).getUint32(12, true))));
/** "ARTWORK_Booth_back-wall.001" → "Booth back wall" */
const partLabel = (name) => { const t = String(name).replace(/^ARTWORK_/i, '').replace(/\.\d+$/, '').replace(/[_-]+/g, ' ').trim(); return t ? t[0].toUpperCase() + t.slice(1) : 'Artwork'; };
/**
 * The surfaces of a model that can carry another picture: [{ name, label, ratio }]. A model made for it names them
 * ARTWORK_…; in any other model they are the materials that already have a picture. ratio = width ÷ height of the
 * surface (0 = not known: the picture is laid on as it is). [] when there is none, or the file can't be read.
 */
export function modelParts(buffer) {
  let j; try { j = glbJson(buffer); } catch { return []; }
  const mats = (j.materials || []).map((m, i) => ({ i, name: m.name || '', art: /^ARTWORK_/i.test(m.name || ''), pic: !!(m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture) })).filter((m) => m.name);
  const own = mats.filter((m) => m.art), list = own.length ? own : mats.filter((m) => m.pic), seen = new Set();
  return list.filter((m) => !seen.has(m.name) && seen.add(m.name)).map((m) => {
    let ratio = 0, area = 0;
    if (m.art) (j.meshes || []).forEach((me) => (me.primitives || []).forEach((p) => {
      const a = p.material === m.i && p.attributes && (j.accessors || [])[p.attributes.POSITION]; if (!a || !a.max || !a.min) return;
      const [x, y, z] = [0, 1, 2].map((k) => a.max[k] - a.min[k]), thin = Math.min(x, y, z), [w, h] = thin === z ? [x, y] : thin === y ? [x, z] : [z, y];
      if (w > 0 && h > 0 && w * h > area) { area = w * h; ratio = Math.round((w / h) * 1000) / 1000; }
    }));
    return { name: m.name, label: partLabel(m.name), ratio };
  });
}
/** Cover: the picture fills the surface, its edges cut. Contain: all of it shows, with the surface's colour around it. */
export const T3_FITS = [['cover', 'Fill the surface'], ['contain', 'Show all of it']];
/** Where the picture sits on its surface: [x, y, x scale, y scale] (the shader's uArea). art, surface = width ÷ height. */
export function artArea(art, surface, fit = 'cover') {
  if (!(art > 0) || !(surface > 0)) return [0, 0, 1, 1];
  const wide = art > surface, k = wide ? surface / art : art / surface; // the smaller side's share
  const [sx, sy] = fit === 'contain' ? (wide ? [1, 1 / k] : [1 / k, 1]) : (wide ? [k, 1] : [1, k]);
  return [(1 - 1 / sx) / 2, (1 - 1 / sy) / 2, sx, sy];
}
/** The pictures on a model's surfaces: the section's own first, then the ones given to the model in the Library. */
export function modelSkins(model, sec) {
  const out = {}, put = (o) => Object.entries(o && typeof o === 'object' ? o : {}).forEach(([k, v]) => { if (v && v.media) out[k] = { media: v.media, fit: pick(v.fit, T3_FITS, 'cover'), color: hex(v.color) ? v.color : '' }; });
  put(model && model.skins); put(sec && sec.skins); return out;
}
export const isModelName = (name) => /\.glb(\?|#|$)/i.test(String(name || ''));
const CANT = { KHR_draco_mesh_compression: 1, EXT_meshopt_compression: 1, KHR_texture_basisu: 1 };
/** What is wrong with a .glb file, in plain words ('' = it can be used). */
export function glbIssue(buffer) {
  try {
    const v = new DataView(buffer);
    if (v.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) return 'is not a .glb file. In your 3D program choose glTF Binary (.glb) when you export.';
    if (v.getUint32(4, true) < 2) return 'is an old kind of .glb. Export it again as glTF 2.0.';
    const j = glbJson(buffer);
    if ((j.extensionsRequired || []).some((x) => CANT[x])) return 'is compressed in a way the site cannot open. Export it again with compression switched off.';
    if (!(j.meshes || []).length) return 'has no object in it.';
    if ([...(j.buffers || []), ...(j.images || [])].some((x) => x.uri && !/^data:/.test(x.uri))) return 'needs other files beside it. Export it as one single .glb file.';
    return '';
  } catch { return 'could not be read. Export it again as glTF Binary (.glb).'; }
}
