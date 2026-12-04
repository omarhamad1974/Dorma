/* ================= SVG FILES INTO ICONS (pure) =================
   Studio → Blocks, flows and modals → Icons → "Upload SVG files" and "Find free icons", and the ＋ in every icon picker.
   Turns an SVG from anywhere (a designer's export, Illustrator, Figma, an icon set, a sprite file of many icons)
   into an icon that draws in the site's icon colour:
   - styles written as CSS (<style> classes and style="…") become plain attributes, because the site's cleaner
     (core.js sanitizeSvg, which still runs on every icon) keeps only plain attributes;
   - ids get a prefix of their own, so two icons on one page never share a gradient or clip;
   - line icons (no fill, a stroke) and solid icons (filled shapes) are both wrapped so they draw right with the
     site's icon styling (which is line icons: fill none, stroke in the icon colour);
   - colours: "theme" turns every colour into the icon colour (one-colour icons that follow the theme),
     "keep" keeps the original colours (logos, multi-colour marks).
   No DOM, so it is tested (tests/svgimport.test.ts). Scripts, links and event handlers are removed here and again
   by sanitizeSvg when the icon is shown. */

export const ICON_MAX_BYTES = 150 * 1024;

const SKIP_TAGS = ['script', 'style', 'foreignObject', 'metadata', 'title', 'desc', 'a', 'iframe', 'image', 'audio', 'video', 'sodipodi:namedview', 'inkscape:perspective'];
const PRESENTATION = new Set(['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'fill-rule', 'clip-rule', 'stop-color', 'stop-opacity', 'display', 'clip-path']);
const COLOUR_KEYS = ['fill', 'stroke', 'stop-color'];

/** Attributes of one tag's attribute text, in order: [[name, value], …]. */
function parseAttrs(s) {
  const out = []; const re = /([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g; let m;
  while ((m = re.exec(s))) out.push([m[1], m[3] !== undefined ? m[3] : m[4]]);
  return out;
}
const attrText = list => list.map(([k, v]) => ` ${k}="${String(v).replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`).join('');

/** "fill:#fff; stroke-width:2" → [["fill","#fff"],["stroke-width","2"]] (only the ones an SVG attribute can hold). */
function parseDecls(s) {
  return String(s || '').split(';').map(d => { const i = d.indexOf(':'); return i < 0 ? null : [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim().replace(/\s*!important$/i, '')]; })
    .filter(d => d && PRESENTATION.has(d[0]) && d[1]);
}
/** Simple class rules from <style> blocks: ".a,.b{fill:#e30}" → { a: [...], b: [...] }. Other selectors are ignored. */
function classRules(src) {
  const rules = {};
  for (const m of src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!\[CDATA\[|\]\]>/g, '');
    for (const r of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const decls = parseDecls(r[2]); if (!decls.length) continue;
      r[1].split(',').map(s => s.trim()).forEach(sel => { const c = /^\.([\w-]+)$/.exec(sel); if (c) rules[c[1]] = [...(rules[c[1]] || []), ...decls]; });
    }
  }
  return rules;
}
const isColour = v => { const s = String(v || '').trim().toLowerCase(); return !!s && s !== 'none' && s !== 'transparent' && s !== 'inherit' && !s.startsWith('url('); };

/** A readable icon name from a file name: "ic_brand-whatsapp_24px.svg" → "Brand whatsapp". */
export function iconName(file) {
  let s = String(file || '').replace(/^.*[\\/]/, '').replace(/\.svg$/i, '');
  s = s.replace(/^(icon|icons|ic|svg)[-_ ]+/i, '').replace(/[-_ ]*\d+(px|dp)?$/i, '').replace(/[-_.]+/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : 'Icon';
}

/** The pieces of a sprite file (an SVG holding many <symbol id="…" viewBox="…">): [{ name, svg }]. One plain SVG gives []. */
export function splitSprite(src) {
  const out = [];
  for (const m of String(src || '').matchAll(/<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/gi)) {
    const a = Object.fromEntries(parseAttrs(m[1]).map(([k, v]) => [k.toLowerCase(), v]));
    const vb = a.viewbox || '0 0 24 24', keep = parseAttrs(m[1]).filter(([k]) => PRESENTATION.has(k.toLowerCase()));
    out.push({ name: iconName(a.id || 'Icon ' + (out.length + 1)), svg: `<svg viewBox="${vb}"${attrText(keep)}>${m[2]}</svg>` });
  }
  return out;
}

/**
 * One SVG text → { ok, svg, kind: "line" | "solid", note }.
 * opts.colours: "theme" (default) | "keep"; opts.prefix: id prefix (made unique by the caller).
 */
export function prepareSvg(src, opts = {}) {
  const colours = opts.colours === 'keep' ? 'keep' : 'theme', prefix = String(opts.prefix || 'ic').replace(/[^\w-]/g, '') || 'ic';
  let s = String(src ?? '');
  if (s.length > ICON_MAX_BYTES) return { ok: false, svg: '', kind: '', note: 'This file is too large for an icon (over 150 KB). Simplify it or save it as an "optimized SVG".' };
  s = s.replace(/^﻿/, '').replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const start = s.search(/<svg[\s>]/i), end = s.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < start) return { ok: false, svg: '', kind: '', note: "This isn't an SVG file (no <svg> found)." };
  s = s.slice(start, end + 6);
  const rules = classRules(s);
  for (const t of SKIP_TAGS) {
    const tt = t.replace(':', '\\:');
    s = s.replace(new RegExp(`<${tt}\\b[\\s\\S]*?<\\/${tt}>`, 'gi'), '').replace(new RegExp(`<${tt}\\b[^>]*\\/>`, 'gi'), '');
  }
  /* every tag: styles → attributes, no events or outside links, prefixed ids, colours */
  const ids = new Set(); s.replace(/\sid\s*=\s*["']([^"']+)["']/g, (_, id) => { ids.add(id); return ''; });
  const ref = v => v.replace(/url\(\s*['"]?#([^)'"]+)['"]?\s*\)/g, (_, id) => ids.has(id) ? `url(#${prefix}-${id})` : 'none');
  let rootAttrs = null;
  s = s.replace(/<([a-zA-Z][\w:.-]*)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g, (all, tag, at, close) => {
    const name = tag.toLowerCase(); let list = parseAttrs(at);
    const cls = (list.find(([k]) => k === 'class') || [])[1];
    const style = (list.find(([k]) => k === 'style') || [])[1];
    const add = [...(cls ? cls.split(/\s+/).flatMap(c => rules[c] || []) : []), ...parseDecls(style)];
    list = list.filter(([k, v]) => { const n = k.toLowerCase();
      if (n === 'class' || n === 'style' || n.startsWith('on') || n.includes(':') && !/^xml(ns)?:/.test(n) || n === 'href') return false;
      if (/javascript:|data:/i.test(v)) return false;
      return true; });
    add.forEach(([k, v]) => { const i = list.findIndex(([n]) => n === k); if (i >= 0) list[i] = [k, v]; else list.push([k, v]); });
    list = list.map(([k, v]) => {
      if (k === 'id') return [k, prefix + '-' + v];
      if (/url\(/i.test(v)) v = ref(v);
      if (colours === 'theme' && COLOUR_KEYS.includes(k) && isColour(v)) v = 'currentColor';
      return [k, v];
    });
    if (name === 'svg' && !rootAttrs) { rootAttrs = list; return '<svg>'; }
    return `<${tag}${attrText(list)}${close ? '/' : ''}>`;
  }).replace(/xlink:href\s*=\s*("[^"]*"|'[^']*')/gi, '');
  if (!rootAttrs) return { ok: false, svg: '', kind: '', note: "This SVG couldn't be read." };
  /* the root: a viewBox, no fixed size, its paint moved onto a wrapper group so the site's icon CSS can't hide it */
  const R = Object.fromEntries(rootAttrs.map(([k, v]) => [k.toLowerCase(), v]));
  let vb = R.viewbox;
  if (!vb) { const w = parseFloat(R.width) || 24, hh = parseFloat(R.height) || 24; vb = `0 0 ${w} ${hh}`; }
  const body = s.replace(/^<svg>/, '').replace(/<\/svg>\s*$/i, '').trim();
  if (!/<(path|circle|ellipse|rect|line|polyline|polygon)\b/i.test(body)) return { ok: false, svg: '', kind: '', note: 'This SVG has no shapes the site can draw (text and embedded pictures are not kept).' };
  const fillNone = v => String(v || '').trim().toLowerCase() === 'none';
  const firstG = /^<g\b([^>]*)>/i.exec(body), G = firstG ? Object.fromEntries(parseAttrs(firstG[1]).map(([k, v]) => [k.toLowerCase(), v])) : {};
  const strokeOn = v => v != null && !fillNone(v);
  const line = (fillNone(R.fill) && (strokeOn(R.stroke) || /\sstroke="(?!none)/i.test(body))) || (fillNone(G.fill) && strokeOn(G.stroke));
  const paint = [];
  if (line) {
    paint.push(['fill', 'none'], ['stroke', colours === 'keep' && isColour(R.stroke) ? R.stroke : 'currentColor']);
    ['stroke-linecap', 'stroke-linejoin'].forEach(k => { if (R[k]) paint.push([k, R[k]]); });
  } else {
    paint.push(['fill', colours === 'keep' && isColour(R.fill) ? R.fill : 'currentColor'], ['stroke', R.stroke && colours === 'keep' ? R.stroke : 'none']);
    if (R['fill-rule']) paint.push(['fill-rule', R['fill-rule']]);
  }
  if (R.opacity) paint.push(['opacity', R.opacity]);
  const svg = `<svg viewBox="${vb.replace(/[^\d.\s,-]/g, '').trim()}"><g${attrText(paint)}>${body}</g></svg>`;
  return { ok: true, svg, kind: line ? 'line' : 'solid', note: '' };
}

/** Icons from a file's text: a sprite gives one per <symbol>, any other SVG gives one. [{ name, svg, kind } | { name, error }] */
export function iconsFromFile(fileName, text, opts = {}) {
  const base = iconName(fileName), parts = splitSprite(text);
  const list = parts.length ? parts : [{ name: base, svg: text }];
  return list.map((p, i) => { const r = prepareSvg(p.svg, { ...opts, prefix: (opts.prefix || 'ic') + (list.length > 1 ? '-' + i : '') });
    return r.ok ? { name: p.name, svg: r.svg, kind: r.kind } : { name: p.name, error: r.note }; });
}

/* ---------- free icon sets (searched in the studio, copied into the site's icons) ----------
   Only open licences that allow use on a commercial website without paying or crediting on the page. */
export const FREE_SETS = [
  ['lucide', 'Lucide', 'ISC', 'Clean line icons'],
  ['tabler', 'Tabler', 'MIT', 'Line icons, many brands'],
  ['ph', 'Phosphor', 'MIT', 'Line and solid'],
  ['mdi', 'Material Design', 'Apache 2.0', 'Solid icons'],
  ['material-symbols', 'Material Symbols', 'Apache 2.0', 'Google symbols'],
  ['ri', 'Remix', 'Apache 2.0', 'Line and solid, brands'],
  ['simple-icons', 'Simple Icons (brand logos)', 'CC0', 'Logos of apps and companies (WhatsApp, Instagram…)']
];
export const ICON_API = 'https://api.iconify.design';
/** Search address on the free Iconify service (no key, no account). */
export function searchUrl(q, sets, limit = 96) {
  const p = (sets && sets.length ? sets : FREE_SETS.map(s => s[0])).filter(x => FREE_SETS.some(s => s[0] === x));
  return `${ICON_API}/search?query=${encodeURIComponent(String(q || '').trim())}&limit=${Math.max(32, Math.min(999, limit | 0))}&prefixes=${p.join(',')}`;
}
/** Icon data address for some icons of one set ("tabler", ["home","phone"]). */
export function dataUrl(set, names) { return `${ICON_API}/${encodeURIComponent(set)}.json?icons=${names.map(encodeURIComponent).join(',')}`; }
/** One icon from Iconify's JSON answer → SVG text, or "". */
export function iconFromData(data, name) {
  if (!data || !data.icons) return '';
  let ic = data.icons[name], seen = 0;
  if (!ic && data.aliases && data.aliases[name]) { const al = data.aliases[name]; ic = data.icons[al.parent]; seen = 1; }
  if (!ic || typeof ic.body !== 'string') return '';
  const w = ic.width || data.width || 16, hh = ic.height || data.height || 16, l = ic.left || data.left || 0, t = ic.top || data.top || 0;
  void seen;
  return `<svg viewBox="${l} ${t} ${w} ${hh}">${ic.body}</svg>`;
}
/** "tabler:brand-whatsapp" → ["tabler","brand-whatsapp"] */
export const splitName = full => { const i = String(full).indexOf(':'); return i < 0 ? ['', String(full)] : [full.slice(0, i), full.slice(i + 1)]; };

/** Same drawing already in the list? (compares the shapes, ignoring id prefixes and spaces) */
export function sameIcon(a, b) {
  const n = s => String(s || '').replace(/>\s+</g, '><').replace(/\sid="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, 'url()').replace(/\s+/g, ' ').trim();
  return n(a) === n(b);
}
