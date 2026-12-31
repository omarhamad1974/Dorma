/* ================= "SHOW 3 OTHER DESIGNS" · MODEL =================
   Pure helpers (no DOM; tested in tests/restyle.test.ts) behind the button in Edit on page that shows the picked part
   in three other looks, picked at random from what is already saved, filled with the part's own words and pictures.

   - A section gets the looks of the ready-made templates (blocks.js TEMPLATES) and of the saved sections (cfg.blocks).
     The same kind of section always fits (cards → other cards). A different kind is offered only when it can show
     everything the section shows (cards with pictures and buttons never become questions and answers).
   - A flow gets the looks of the other saved flows (size, separator, animation, own colours) and a few ready looks.
     What the items do (Row, Tabs, Reveal) and the items themselves never change.
   - A modal gets the panel look and opening animation of the other saved modals, and the opening animations.

   Nothing is ever lost: every word, picture, link, label, Shown / Hidden switch and timing stays on the part.
   Settings the new look doesn't use are kept (not shown), so going back to the first kind brings them back as they were.
   The studio's on/off switch is cfg.site.otherDesigns = { on, mix } (mix: also offer other kinds of section). */
import { myMixes, myPopups } from './davincikeep';
import { TEMPLATES, blankSection } from './blocks';
import { LOOK_KEYS } from './pagetools';

const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const NONE = () => ({ type: 'none', target: '' });
const P = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.en || v.ar || '' : String(v ?? ''));

/** The studio switch (Design → Studio options). On, and mixing kinds, unless switched off. */
export function designSettings(cfg) {
  const o = (cfg && cfg.site && cfg.site.otherDesigns) || {};
  return { on: o.on !== false, mix: o.mix !== false };
}

/* ---------- what is content and what is look ---------- */
/** Words, pictures, links and what fills a section: never taken from a template, always kept from the part. */
const CONTENT = new Set(['num', 'eyebrow', 'title', 'lede', 'text', 'body', 'bullets', 'button', 'button2', 'link', 'media', 'items', 'groups', 'photos',
  'slides', 'caption', 'url', 'from', 'clip', 'shape', 'cover', 'playLabel', 'start', 'quote', 'service', 'hint', 'form', 'source', 'categories', 'onlyTag', 'picks', 'types',
  'category', 'show', 'flowId', 'flowOnly', 'flowDisplay', 'maskWord', 'action', 'headIcon', 'blockId', 'version', 'image', 'kicker', 'sub', 'subtitle', 'limit']);
const isContent = (k, v) => CONTENT.has(k) || (k === 'filters' && Array.isArray(v)); // a catalog's filter names are words; a cards "filters" switch is look
/** Who the section is and its own look and timing (pagetools LOOK_KEYS): always kept from the part. */
const IDENT = new Set(['id', 'type', 'anchor', 'name', 'label', 'hidden', 'note']);
const isKeep = (k, blankT) => IDENT.has(k) || /^hide[A-Z]/.test(k) || (LOOK_KEYS.includes(k) && !(k === 'style' && typeof (blankT || {}).style === 'string'));
/** The look a template or saved section brings: everything that is neither content nor kept. */
export function lookOf(sec) {
  const blankT = blankSection(sec && sec.type), out = {};
  Object.keys(sec || {}).forEach((k) => { if (!isContent(k, sec[k]) && !isKeep(k, blankT)) out[k] = clone(sec[k]); });
  return out;
}
/** A short fingerprint of a section's kind and look, to leave out designs that look the same. */
export function lookSig(sec) {
  const L = lookOf(sec); return (sec && sec.type) + '|' + JSON.stringify(Object.keys(L).sort().map((k) => [k, L[k]]));
}

/* ---------- which kinds can show which content ---------- */
/** Section kinds that can take content from another kind: the parts above the items, and what each item can show. */
const HEAD = {
  cards: ['eyebrow', 'title', 'text'], features: ['num', 'eyebrow', 'title', 'text'], steps: ['eyebrow', 'title', 'text'], faq: ['eyebrow', 'title', 'text'],
  division: ['num', 'eyebrow', 'title', 'text', 'button', 'media'], imageText: ['eyebrow', 'title', 'text', 'bullets', 'button', 'button2', 'media', 'caption', 'flowId'],
  hero: ['num', 'eyebrow', 'title', 'text', 'button', 'media', 'flowId'], pageBanner: ['eyebrow', 'title', 'text', 'button', 'media'],
  about: ['num', 'eyebrow', 'text', 'button', 'media'], cta: ['title', 'text', 'button'], article: ['num', 'eyebrow', 'title', 'text'],
  tabs: ['eyebrow', 'title', 'text'], bento: ['eyebrow', 'title', 'text']
};
const ITEMS = { cards: ['title', 'text', 'media', 'icon', 'kicker', 'tag', 'buttonLabel', 'link'], features: ['title', 'text', 'icon'], steps: ['title', 'text', 'icon'], faq: ['title', 'text'], division: ['title', 'text', 'icon', 'link', 'media'],
  tabs: ['title', 'text', 'media', 'icon', 'kicker', 'buttonLabel', 'link'], bento: ['title', 'text', 'media', 'icon', 'kicker', 'tag', 'link'] };
/** Where a kind keeps a piece of content when its name differs (a hero's paragraph is "lede", an about's button "link"). */
const KEY = { hero: { text: 'lede' }, pageBanner: { text: 'lede' }, about: { button: 'link' }, article: { text: 'body' } };
const keyOf = (type, k) => (KEY[type] && KEY[type][k]) || k;
const ITEM_KEY = { division: { media: 'image' } };
const itemKeyOf = (type, k) => (ITEM_KEY[type] && ITEM_KEY[type][k]) || k;
export const canMix = (type) => !!HEAD[type];

const filled = (v) => {
  if (v == null) return false;
  if (Array.isArray(v)) return v.some(filled);
  if (typeof v === 'object') { if ('label' in v && 'action' in v) return filled(v.label); if ('en' in v || 'ar' in v) return !!(String(v.en || '').trim() || String(v.ar || '').trim()); return Object.values(v).some(filled); }
  return String(v).trim() !== '';
};
const linkOn = (a) => !!(a && a.type && a.type !== 'none');

/** The part's content in one shape: { eyebrow, title, text, button, media, …, items: [{ title, text, media, icon, kicker, tag, button }] }. */
export function contentOf(sec) {
  const s = sec || {}, t = s.type, out = {};
  const pick = (k, alts) => { const own = keyOf(t, k); if (s[own] !== undefined) return s[own]; for (const a of alts) if (s[a] !== undefined) return s[a]; return undefined; };
  out.num = s.num; out.eyebrow = s.eyebrow; out.title = s.title; out.media = s.media; out.bullets = s.bullets; out.caption = s.caption; out.flowId = s.flowId; out.button2 = s.button2;
  out.text = pick('text', ['text', 'lede', 'body']);
  out.button = pick('button', ['button', 'link']);
  const list = Array.isArray(s.items) && (HEAD[t] || !t) ? s.items : null;
  out.items = list ? list.map((it) => {
    const i = it || {};
    return { title: i.title, text: i.text, media: i.media !== undefined && i.media !== '' ? i.media : i.image, icon: i.icon, kicker: i.kicker, tag: i.tag,
      button: i.button && typeof i.button === 'object' ? i.button : linkOn(i.action) ? { label: '', action: i.action } : undefined };
  }) : null;
  return out;
}
/** What the part shows now, as a list of facets: "title", "media", "items", "item:icon", "item:buttonLabel"… */
export function facetsOf(sec) {
  const t = sec && sec.type, c = contentOf(sec), out = new Set();
  (HEAD[t] || []).forEach((k) => { if (filled(c[k])) out.add(k); });
  if (ITEMS[t] && c.items && c.items.length) {
    out.add('items');
    c.items.forEach((it) => {
      ['title', 'text', 'media', 'icon', 'kicker', 'tag'].forEach((k) => { if (filled(it[k])) out.add('item:' + k); });
      if (it.button && filled(it.button.label)) out.add('item:buttonLabel');
      if (it.button && linkOn(it.button.action)) out.add('item:link');
    });
  }
  return out;
}
/** Can a section of kind `to` show everything this section shows? */
export function fits(sec, to) {
  if (!sec || !to) return false;
  if (sec.type === to) return true;
  if (!HEAD[sec.type] || !HEAD[to]) return false;
  const f = facetsOf(sec);
  for (const k of f) {
    if (k === 'items') { if (!ITEMS[to]) return false; continue; }
    if (k.startsWith('item:')) { if (!(ITEMS[to] || []).includes(k.slice(5))) return false; continue; }
    if (!HEAD[to].includes(k)) return false;
  }
  if (ITEMS[to] && !f.has('items')) return false; // an empty grid of cards is not a design
  return true;
}

/* ---------- making the new section ---------- */
/**
 * The section in another look: `look` is a template's or saved section's look (lookOf), `type` its kind.
 * Keeps the id, every word, picture, link, Shown / Hidden switch, label and timing; keeps settings the new kind doesn't use.
 */
export function restyle(sec, type, look) {
  const from = sec || {}, blankT = blankSection(type), out = {};
  /* keep everything, except the old kind's settings that the new kind also has (those come from the new look) */
  Object.keys(from).forEach((k) => { if (k in blankT && !isContent(k, from[k]) && !isKeep(k, blankT)) return; out[k] = clone(from[k]); });
  Object.keys(blankT).forEach((k) => { if (!(k in out) && !isContent(k, blankT[k])) out[k] = clone(blankT[k]); });
  Object.assign(out, clone(look || {}));
  if (from.type !== type) {
    const c = contentOf(from);
    (HEAD[type] || []).forEach((k) => {
      const v = c[k], key = keyOf(type, k);
      if (v !== undefined) out[key] = clone(v);
      else if (!(key in out)) out[key] = k === 'button' || k === 'button2' ? { label: '', action: NONE() } : k === 'bullets' || k === 'caption' ? [] : '';
    });
    if (ITEMS[type] && Array.isArray(from.items)) {
      out.items = from.items.map((it, i) => {
        const o = clone(it || {}), ci = (c.items || [])[i] || {};
        ITEMS[type].forEach((f) => {
          if (f === 'buttonLabel' || f === 'link') return;
          const key = itemKeyOf(type, f);
          if (ci[f] !== undefined) o[key] = clone(ci[f]); else if (!(key in o)) o[key] = '';
        });
        if (ITEMS[type].includes('buttonLabel')) { if (!o.button || typeof o.button !== 'object') o.button = ci.button ? clone(ci.button) : { label: '', action: NONE() }; }
        else if (ITEMS[type].includes('link') && ci.button && linkOn(ci.button.action) && !linkOn(o.action)) o.action = clone(ci.button.action);
        return o;
      });
    }
  }
  out.id = from.id; out.type = type;
  return out;
}

/* ---------- the designs on offer ---------- */
/** Every saved look a section could take: ready-made templates and saved sections. [{ key, label, from, type, look }] */
export function designSources(cfg) {
  const out = [];
  myMixes(cfg).forEach((e) => { const s = e.mix.section; if (s) out.push({ key: 'l:' + e.id, label: e.name, from: 'liked', type: s.type, look: lookOf(s) }); }); // liked with a thumbs up
  TEMPLATES.forEach((t) => { const made = { type: t.type, ...blankSection(t.type), ...clone(t.make()) }; out.push({ key: 't:' + t.id, label: t.label, from: 'template', type: t.type, look: lookOf(made) }); });
  ((cfg && cfg.blocks) || []).forEach((b) => { const s = b && b.section; if (!s || !s.type || s.type === 'block') return; out.push({ key: 'b:' + b.id, label: P(b.name) || 'Saved section', from: 'block', type: s.type, look: lookOf(s) }); });
  return out;
}
/* ---------- variations of the section's own look (when few templates fit) ---------- */
/** Settings that change what shows or how it behaves, not the look: never varied (the services tree's levels, links and words too). */
const NOT_LOOK = new Set(['levels', 'linkTo', 'lineFrom', 'order', 'kind', 'kinds', 'sound', 'play', 'pick', 'sort', 'prices', 'open', 'filterBy', 'show', 'form', 'source', 'category', 'version', 'phoneFirst', 'valign', 'fit', 'effect', 'in', 'loop', 'mask', 'captions']);
const LOOK_TOGGLES = new Set(['flip', 'round', 'gray']);
/**
 * Looks made from the section's own settings (types: data.js SECTION_TYPES): one setting changed at a time, e.g.
 * "Card style: Overlay" or "Picture side: Right". Offered after the templates and saved sections, to make up three.
 */
export function variations(sec, types) {
  const T = types && sec && types[sec.type]; if (!T || !Array.isArray(T.fields)) return [];
  const blankT = blankSection(sec.type), out = [];
  T.fields.forEach(([k, kind, label, o]) => {
    if (isContent(k, sec[k]) || isKeep(k, blankT) || NOT_LOOK.has(k) || (o && o.adv)) return;
    const cur = sec[k] !== undefined ? sec[k] : blankT[k], name = String(label || k).replace(/\s*\(.*\)$/, '');
    if (kind === 'select' && o && Array.isArray(o.options)) o.options.forEach(([v, l]) => { if (String(v) !== String(cur) && v !== '') out.push({ key: 'v:' + k + '=' + v, label: name + ': ' + String(l).replace(/\s*\(.*\)$/, ''), look: { [k]: v } }); });
    else if (kind === 'toggle' && LOOK_TOGGLES.has(k)) out.push({ key: 'v:' + k, label: name + (cur ? ': off' : ''), look: { [k]: !cur } });
  });
  return out;
}

/** Shuffles a copy (rng: () => 0..1, so tests can fix it). */
function shuffle(list, rng) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Takes n at random, preferring ones not shown yet; once all were shown, starts over. */
function pickN(list, n, seen, rng) {
  const fresh = list.filter((x) => !seen.has(x.sig)), rest = list.filter((x) => seen.has(x.sig));
  return [...shuffle(fresh, rng), ...shuffle(rest, rng)].slice(0, n);
}
/**
 * Up to n other designs for a section, filled with its own content, at random.
 * seen: fingerprints shown already ("3 more" shows new ones first). Same-looking designs and the current look are left out.
 * Returns [{ key, label, from, type, look, sig, section }]: apply with restyle(sec, type, look), so words typed since still count.
 * @param {any} cfg @param {any} sec
 * types: data.js SECTION_TYPES, for variations of the section's own settings when templates run short.
 * @param {{ n?: number, seen?: Set<string>, rng?: () => number, mix?: boolean, types?: any, ok?: any }} [o]
 * @returns {any[]}
 */
export function sectionDesigns(cfg, sec, { n = 3, seen = new Set(), rng = Math.random, mix, types = null, ok = null } = {}) {
  if (!sec || !sec.type || sec.type === 'block') return [];
  if (sec.type === 'freeLayout' && (sec.boxes || []).some((b) => b && (b.text || b.media))) return []; // its words live in its boxes: another layout would lose them
  const allowMix = mix === undefined ? designSettings(cfg).mix : mix;
  const cur = lookSig(sec), bySig = new Map(), extra = new Map();
  designSources(cfg).forEach((src) => {
    if (src.type !== sec.type && (!allowMix || !fits(sec, src.type))) return;
    const section = restyle(sec, src.type, src.look), sig = lookSig(section);
    if (sig === cur || bySig.has(sig)) return;
    const d = { key: src.key, label: src.label, from: src.from, type: src.type, look: src.look, sig, section }; if (!ok || ok(d, section)) bySig.set(sig, d);
  });
  /* the section's own settings, one changed at a time: they only make up the three when the templates run short */
  variations(sec, types).forEach((v) => {
    const look = { ...lookOf(sec), ...v.look }, section = restyle(sec, sec.type, look), sig = lookSig(section);
    if (sig === cur || bySig.has(sig) || extra.has(sig)) return;
    const d = { key: v.key, label: v.label, from: 'variation', type: sec.type, look, sig, section }; if (!ok || ok(d, section)) extra.set(sig, d);
  });
  const main = pickN([...bySig.values()], n, seen, rng);
  const fresh = main.filter((o) => !seen.has(o.sig));
  if (fresh.length >= n || !extra.size) return main;
  return [...fresh, ...pickN([...extra.values()], n - fresh.length, seen, rng), ...main.filter((o) => seen.has(o.sig))].slice(0, n);
}
/** How many different designs there are for this section (for "3 of 12"). */
export const sectionDesignCount = (cfg, sec, mix, types) => sectionDesigns(cfg, sec, { n: 9999, mix, types }).length;

/* ---------- flows ---------- */
const FLOW_LOOK = ['size', 'separator', 'design', 'look', 'anim', 'colors', 'custom'];
const SIZE = { s: 'Small', m: 'Medium', l: 'Large' }, SEP = { dots3: 'three dots', dot: 'single dot', line: 'lines', chevron: 'chevrons', none: 'no marks' };
const DESIGN = { row: 'Row', orbit: 'Circle', timeline: 'Vertical timeline', path: 'Step path', comb: 'Honeycomb', gears: 'Gearbox' };
/** Ready looks for a flow: size, separator and how it comes in (its colours stay). */
export const FLOW_LOOKS = [['l', 'dots3', 'items', 'rise'], ['s', 'line', 'items', 'fade'], ['m', 'chevron', 'items', 'pop'], ['m', 'dot', 'items', 'slideLeft'], ['l', 'none', 'group', 'scale'], ['m', 'line', 'items', 'blur'], ['s', 'dots3', 'items', 'flip'], ['l', 'chevron', 'group', 'fade']]
  .map(([size, separator, mode, preset]) => ({ size, separator, design: 'row', anim: { mode, preset, duration: 0.8, stagger: mode === 'items' ? 0.08 : 0.06, delay: 0 } }))
  .concat([['m', 'orbit', 'pop'], ['l', 'orbit', 'scale'], ['m', 'timeline', 'slideLeft'], ['s', 'timeline', 'rise'], ['m', 'path', 'pop'], ['l', 'path', 'rise']]
    .map(([size, design, preset]) => ({ size, design, look: 'plain', anim: { mode: 'items', preset, duration: 0.8, stagger: 0.12, delay: 0 } })))
  .concat([['m', 'orbit', 'scale'], ['m', 'path', 'pop'], ['m', 'timeline', 'rise'], ['l', 'orbit', 'rise'], ['m', 'comb', 'scale'], ['m', 'gears', 'scale']].map(([size, design, preset]) => ({ size, design, look: 'show', anim: { mode: 'items', preset, duration: 0.8, stagger: 0.12, delay: 0 } })));
const flowSig = (f) => JSON.stringify([f.size, f.separator, f.design || 'row', f.look || '', f.custom && f.custom.anim ? f.anim : null, f.custom && f.custom.colors ? f.colors : null]);
const presetName = (p) => ({ rise: 'rise', fade: 'fade', scale: 'scale', blur: 'blur', slideLeft: 'slide in', slideRight: 'slide in', flip: 'flip', pop: 'pop', none: 'no animation' })[p] || p;
/** The flow with another flow's look: items, name and what the items do (display) stay. */
export function restyleFlow(flow, look) {
  const out = clone(flow);
  ['size', 'separator', 'design', 'look'].forEach((k) => { if (look[k] !== undefined) out[k] = look[k]; });
  out.custom = { ...(out.custom || {}) };
  if (look.anim) { out.anim = clone(look.anim); out.custom.anim = true; }
  if (look.colors && look.custom && look.custom.colors) { out.colors = clone(look.colors); out.custom.colors = true; }
  return out;
}
/** Up to n other looks for a flow: other saved flows first in the mix, then ready looks. [{ key, label, from, sig, flow }]
 * @param {any} cfg @param {any} flow @param {{ n?: number, seen?: Set<string>, rng?: () => number, ok?: any }} [o] @returns {any[]} */
export function flowDesigns(cfg, flow, { n = 3, seen = new Set(), rng = Math.random, ok = null } = {}) {
  if (!flow) return [];
  const cur = flowSig(flow), bySig = new Map();
  const add = (key, label, from, look) => { const f = restyleFlow(flow, look), sig = flowSig(f); const d = { key, label, from, look, sig, flow: f }; if (sig !== cur && !bySig.has(sig) && (!ok || ok(d))) bySig.set(sig, d); };
  myMixes(cfg).forEach((e) => { const o = e.mix.flow; if (o) add('l:' + e.id, e.name, 'liked', { size: o.size, separator: o.separator, design: o.design || 'row', look: o.look || '', anim: o.anim }); });
  ((cfg && cfg.flows) || []).forEach((o) => { if (o && o.id !== flow.id) add('f:' + o.id, 'Like “' + (o.name || o.id) + '”', 'flow', { size: o.size, separator: o.separator, design: o.design || 'row', look: o.look || '', anim: o.custom && o.custom.anim ? o.anim : null, colors: o.colors, custom: o.custom }); });
  FLOW_LOOKS.forEach((L, i) => add('fl:' + i, (L.design !== 'row' ? DESIGN[L.design] + ', ' + SIZE[L.size].toLowerCase() + (L.look === 'show' ? ', big and moving' : '') : SIZE[L.size] + ', ' + SEP[L.separator]) + ', ' + presetName(L.anim.preset) + (L.anim.mode === 'items' ? ' one by one' : ' all at once'), 'ready', L));
  return pickN([...bySig.values()], n, seen, rng);
}
export const FLOW_LOOK_KEYS = FLOW_LOOK;

/* ---------- modals ---------- */
const modalSig = (m) => JSON.stringify([m.look && m.look.custom ? m.look : null, (m.anim && m.anim.open) || '', (m.anim && m.anim.close) || '']);
/** The modal with another look: its panel look and how it opens and closes. Words, pictures, type and sections stay. */
export function restyleModal(modal, look) {
  const out = clone(modal);
  if (look.look) out.look = clone(look.look);
  out.anim = { ...(out.anim || {}), ...clone(look.anim || {}) };
  return out;
}
/**
 * Up to n other looks for a modal: the panel look of other modals that have their own, mixed with opening animations.
 * opens: [[value, label]] (data.js OPT.modalOpen).
 * @param {any} cfg @param {any} modal
 * @param {{ n?: number, seen?: Set<string>, rng?: () => number, opens?: string[][], ok?: any }} [o]
 * @returns {any[]}
 */
export function modalDesigns(cfg, modal, { n = 3, seen = new Set(), rng = Math.random, opens = [], ok = null } = {}) {
  if (!modal) return [];
  const cur = modalSig(modal), bySig = new Map();
  const add = (key, label, from, look) => { const m = restyleModal(modal, look), sig = modalSig(m); const d = { key, label, from, look, sig, modal: m }; if (sig !== cur && !bySig.has(sig) && (!ok || ok(d))) bySig.set(sig, d); };
  myPopups(cfg).forEach((e) => add('l:' + e.id, e.name, 'liked', e.look));
  ((cfg && cfg.modals) || []).forEach((o) => { if (o && o.id !== modal.id && ((o.look && o.look.custom) || (o.anim && o.anim.open))) add('m:' + o.id, 'Like “' + (o.name || P(o.title) || o.id) + '”', 'modal', { look: o.look && o.look.custom ? o.look : undefined, anim: o.anim }); });
  opens.forEach(([v, label]) => add('mo:' + v, 'Opens: ' + label, 'ready', { anim: { open: v } }));
  return pickN([...bySig.values()], n, seen, rng);
}
