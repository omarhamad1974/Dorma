/* ================= PORTFOLIO PDF · THE PAGES =================
   Turns portfolio.js pages into one stand-alone HTML document: the studio shows it in a frame (preview) and opens it in its
   own tab to print or save as PDF, so neither the studio's nor the site's styles reach it. Text stays text, shapes stay shapes.
   Photo places are worked out here in millimetres (REGIONS per template), so the studio can tell a photo's print quality.
   Pure strings, no DOM: tests/portfolio.test.ts. Styles: portfolio.css (read as text by portfoliopanel.js). */
import { BLEED, layPhotos, normalizePortfolio, captionOf, pagesOf, sizeOf, isSquare, brandOf, WORDS, say } from './portfolio';
import { styleColours } from './stylekit';
import { focusCss } from './focus';
import { guest, isWhite } from './portfoliowhite';

const esc = (s) => String(s == null ? '' : s).replace(/[\u2010\u2011]/g, '-').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mm = (n) => Math.round(n * 100) / 100 + 'mm';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h) => { const [r, g, b] = rgb(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const first = (list, on, min) => list.find((c) => contrast(c, on) >= min);

/* the two profile templates have colours of their own: the brand's inks, and none of them */
const OWN = { inks: { pop: '#ffcb08', paper: '#ffffff', deep: '#1e1e20', ground: '#0072bc', extra: '#ed0677' }, agency: { pop: '#d8c3a0', paper: '#f4efe6', deep: '#1c1b1a', ground: '#7d5f3a', extra: '#7d5f3a' } };
export const baseColours = (cfg, style) => OWN[style] || styleColours(cfg.theme, style);
/** The colours of the pages: the style's, with the portfolio's own on top, and words that stay readable on each. */
/* another agency's PDF: quiet greys, and the partner's main colour in the places of the inks */
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const quiet = (s, p) => { const pop = p.colours.pop; return { ...s, pop: pop || '#c9ced6', ground: pop || '#3a4250', extra: pop ? mix(pop, '#14181f', 0.35) : '#6b7482' }; };
export function portfolioColours(cfg, p) {
  const w = isWhite(p), s = w ? quiet(baseColours(cfg, p.style), p) : baseColours(cfg, p.style), own = Object.fromEntries(Object.entries(p.colours).filter(([, v]) => v));
  const c = { pop: s.pop, paper: s.paper, deep: s.deep, ground: s.ground, extra: OWN[p.style] || w ? s.extra : '#ed0677', ...own };
  if (contrast(c.deep, c.paper) < 4.5) c.deep = lum(c.paper) > 0.4 ? '#14181f' : '#ffffff'; // two colours too close: words must stay readable
  const on = (bg) => first([c.deep, c.paper, '#ffffff', '#111111'], bg, 4.5) || '#111111';
  return { ...c, onPop: on(c.pop), onGround: on(c.ground), onExtra: first(['#ffffff', c.deep], c.extra, 3) || '#111111',
    inkPaper: first([c.ground, c.extra], c.paper, 4.5) || c.deep, inkDeep: first([c.pop, c.extra], c.deep, 4.5) || c.paper };
}

/* ---------- fonts ---------- */
const TITLE = { cover: { en: ['Fraunces', 'Fraunces:opsz,wght@9..144,400;9..144,600'], ar: ['Amiri', 'Amiri:wght@400;700'] },
  press: { en: ['Sora', 'Sora:wght@800'], ar: ['Almarai', 'Almarai:wght@800'] }, screen: { en: ['Syne', 'Syne:wght@600;800'], ar: ['Readex Pro', 'Readex+Pro:wght@400;600'] },
  inks: { en: ['Montserrat', 'Montserrat:wght@800'], ar: ['Almarai', 'Almarai:wght@800'] }, agency: { en: ['Marcellus', 'Marcellus'], ar: ['El Messiri', 'El+Messiri:wght@400;600'] } };
const okFont = (n, d) => (typeof n === 'string' && /^[A-Za-z0-9 ]{2,40}$/.test(n) ? n : d);
/* The same fonts as plain files, one per weight: Google serves many of them as one "variable" file, which browsers can only
   put in a PDF as drawings, so Illustrator couldn't edit the words. Free and open (Fontsource); when a file doesn't load, Google's is used. */
const RANGE = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2012-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215', arabic: 'U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC' };
const plainFaces = (font, weights, ar) => { const k = font.toLowerCase().replace(/ /g, '-');
  return weights.flatMap((w) => (ar ? ['latin', 'arabic'] : ['latin']).map((r) => `@font-face{font-family:"PF ${font}";font-weight:${w};src:url(https://cdn.jsdelivr.net/npm/@fontsource/${k}@5/files/${k}-${r}-${w}-normal.woff2) format("woff2");unicode-range:${RANGE[r]}}`)).join('\n'); };
const weightsIn = (q) => [...new Set((q.match(/\b[4-8]00\b/g) || ['400']))];
/** { title, body, href, faces } : the style's title font, or the site's when the style is set to it, and the site's text font. */
export function portfolioFonts(cfg, p) {
  const t = cfg.theme || {}, ar = p.lang === 'ar', site = ar ? okFont((t.type || {}).arabic, 'IBM Plex Sans Arabic') : okFont(t.body, 'Manrope');
  const bodyQ = site.replace(/ /g, '+') + (site === 'Almarai' ? ':wght@400;700' : site === 'Tajawal' ? ':wght@400;700' : ':wght@400;600');
  const useSite = ((t[p.style] || {}).font) === 'site', own = useSite && !ar ? okFont(t.display, '') : '';
  const [title, q] = own ? [own, own.replace(/ /g, '+') + ':wght@400;700'] : TITLE[p.style][ar ? 'ar' : 'en'];
  const faces = [plainFaces(title, title === site ? [...new Set([...weightsIn(q), ...weightsIn(bodyQ)])] : weightsIn(q), ar), title === site ? '' : plainFaces(site, weightsIn(bodyQ), ar)].filter(Boolean).join('\n');
  return { title, body: site, faces, href: 'https://fonts.googleapis.com/css2?family=' + q + '&family=' + bodyQ + '&display=swap' };
}

/* ---------- where photos stand ---------- */
const CAP = 6; // room for a line of caption under a photo
/** The box photos fill on a page, from the start edge and the top, or null when the page has none. */
export function regionOf(style, x, sq) {
  const n = x.photos.length; if (!n) return null;
  const foot = style === 'inks' ? 203 : 210, both = PROFILE[style] && PROFILE[style][sq ? 1 : 0][x.kind]; if (both) return both;
  if (PROFILE[style] && x.kind === 'contents') return null; // no room beside the list on a square page
  /* the parts of a company profile look alike in every template */
  if (x.kind === 'company') return sq ? { x: 0, y: 146, w: 210, h: foot - 146 } : { x: 192, y: 0, w: 105, h: foot };
  if (x.kind === 'workflow') return sq ? { x: 0, y: 150, w: 210, h: foot - 150 } : { x: 0, y: 132, w: 297, h: foot - 132 };
  if (x.kind === 'case') return sq ? { x: 0, y: 0, w: 210, h: 92 } : { x: 124, y: 0, w: 173, h: foot };
  if (x.kind === 'thanks') return sq ? { x: 14, y: 58, w: 182, h: 134 } : { x: 14, y: 58, w: 269, h: 134 };
  if (x.kind === 'cover') return { cover: { x: 8, y: 8, w: 281, h: 194 }, press: { x: 137, y: 22, w: 138, h: 166 }, screen: { x: 0, y: 0, w: 297, h: 210 } }[style];
  if (x.kind === 'about') return { cover: { x: 158, y: 14, w: 125, h: 182 }, press: { x: 0, y: 0, w: 112, h: 210 }, screen: { x: 149, y: 0, w: 148, h: 210 } }[style];
  if (x.kind === 'contents') return { cover: { x: 14, y: 62, w: 92, h: 128 }, press: { x: 197, y: 0, w: 100, h: 210 }, screen: { x: 0, y: 0, w: 92, h: 210 } }[style];
  if (x.kind === 'service') return { cover: x.nth % 2 ? { x: 128, y: 14, w: 155, h: 178 } : { x: 14, y: 14, w: 155, h: 178 }, press: { x: 120, y: 0, w: 177, h: 210 }, screen: { x: 0, y: 0, w: 297, h: 126 } }[style];
  if (x.kind === 'photos') return { cover: { x: 14, y: 26, w: 269, h: 166 }, press: { x: 12, y: 30, w: 273, h: 164 }, screen: { x: 0, y: 0, w: 297, h: 188 } }[style];
  return null;
}
/* the two profile templates: [A4 landscape, square] */
const PROFILE = {
  inks: [{ cover: { x: 112, y: 0, w: 185, h: 203 }, about: { x: 160, y: 0, w: 137, h: 203 }, contents: { x: 200, y: 0, w: 97, h: 203 }, service: { x: 118, y: 0, w: 179, h: 203 }, photos: { x: 14, y: 32, w: 269, h: 161 } },
    { cover: { x: 0, y: 92, w: 210, h: 111 }, about: { x: 0, y: 128, w: 210, h: 75 }, service: { x: 90, y: 0, w: 120, h: 84 }, photos: { x: 14, y: 34, w: 182, h: 158 } }],
  agency: [{ cover: { x: 137, y: 0, w: 160, h: 210 }, about: { x: 178, y: 28, w: 105, h: 160 }, contents: { x: 14, y: 72, w: 84, h: 116 }, service: { x: 132, y: 28, w: 151, h: 160 }, photos: { x: 14, y: 42, w: 269, h: 148 } },
    { cover: { x: 0, y: 92, w: 210, h: 118 }, about: { x: 14, y: 128, w: 182, h: 62 }, service: { x: 14, y: 100, w: 182, h: 92 }, photos: { x: 14, y: 42, w: 182, h: 148 } }],
};
const GAP = { cover: 4, press: 3, screen: 1.5, inks: 3, agency: 3 };
/** Print and production: one big slanted photo, the others in a row under it. */
function inksService(x, sq) {
  const n = x.photos.length, ratios = x.photos.slice(1).map((m) => (+m.w || 4) / (+m.h || 3));
  const big = n > 1 ? (sq ? { x: 90, y: 0, w: 120, h: 84 } : { x: 118, y: 0, w: 179, h: 126 }) : sq ? { x: 0, y: 112, w: 210, h: 91 } : { x: 118, y: 0, w: 179, h: 203 };
  const row = sq ? { x: 14, y: 144, w: 182, h: 48 } : { x: 124, y: 131, w: 159, h: 62 };
  return [big, ...layPhotos(ratios, row.w, row.h, 3).map((b) => ({ x: row.x + b.x, y: row.y + b.y, w: b.w, h: b.h }))];
}
/** Machines: the box of each one's photo, whether it has one or not. */
export const machineBoxes = (x, sq) => x.items.map((_, i) => (sq ? { x: 14, y: 60 + i * 45, w: 66, h: 41 } : { x: 14 + i * 91.5, y: 60, w: 86, h: 74 }));
/** Every photo's place on a page: [{ m, x, y, w, h, cap }] in mm. */
export function placePhotos(p, x) {
  const sq = isSquare(p);
  if (x.kind === 'machines') { const at = machineBoxes(x, sq); return x.items.flatMap((k, i) => (k.m ? [{ m: k.m, ...at[i], cap: '' }] : [])); }
  if (p.style === 'inks' && x.kind === 'service' && x.photos.length) { const at = inksService(x, sq); return x.photos.map((m, i) => ({ m, ...at[i], cap: '', cut: i ? '' : sq && x.photos.length === 1 ? 'top' : 'side' })); }
  const r = regionOf(p.style, x, sq); if (!r) return [];
  const caps = x.kind === 'photos' ? x.photos.map((m) => captionOf(p, x.unit, m, x.lang || p.lang)) : [], gap = GAP[p.style], room = caps.some(Boolean) ? CAP : 0;
  const boxes = layPhotos(x.photos.map((m) => (+m.w || 4) / (+m.h || 3)), r.w, r.h, gap);
  return x.photos.map((m, i) => ({ m, x: r.x + boxes[i].x, y: r.y + boxes[i].y, w: boxes[i].w, h: boxes[i].h - room, cap: caps[i] || '',
    cut: p.style === 'inks' && x.photos.length === 1 ? CUT[sq ? 1 : 0][x.kind] || '' : '' }));
}
/* the slanted edge of a photo in the Print and production template: on its inner side, or along its top */
const CUT = [{ cover: 'side', about: 'side', contents: 'side', company: 'side', case: 'side' }, { cover: 'top', about: 'top', company: 'top' }];
export const placedPhotos = (p, pages) => pages.flatMap((x) => (x.kind === 'clients' ? [] : placePhotos(p, x).map((q) => ({ ...q, page: x.no, unit: x.unit }))));

/* ---------- drawing ---------- */
const para = (t) => String(t || '').replace(/\*\*|__/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').split(/\n{2,}|\n(?=[-•] )/).map((s) => s.trim()).filter(Boolean).map((s) => '<p>' + esc(s.replace(/^#+\s*/, '')).replace(/\n/g, '<br>') + '</p>').join('');
const two = (n) => String(n).padStart(2, '0');
/** A title's size in points: long ones step down so they never fill more than a few lines. */
const step = (t, sizes) => { const n = String(t).length, w = Math.max(...String(t).split(/\s+/).map((x) => x.length)); return sizes[n > 60 || w > 16 ? 3 : n > 34 || w > 13 ? 2 : n > 18 || w > 10 ? 1 : 0]; };
const ltr = (s) => '<bdi dir="ltr">' + esc(s) + '</bdi>';

function photosHtml(p, x, o) {
  const b = o.b, PAGE = sizeOf(p);
  return placePhotos(p, x).map((q, i) => { // photos that touch the edge run past the cut
    const l = q.x <= 0.05 ? b : 0, t = q.y <= 0.05 ? b : 0, r = q.x + q.w >= PAGE.w - 0.05 ? b : 0, d = q.y + q.h >= PAGE.h - 0.05 ? b : 0;
    const f = focusCss(q.m);
    return `<figure class="ph ph${i + 1}${q.cut ? ' cut-' + q.cut : ''}${q.m.still ? ' obj' : ''}" style="inset-inline-start:${mm(q.x - l)};top:${mm(q.y - t)};width:${mm(q.w + l + r)};height:${mm(q.h + t + d)}"><img src="${esc(o.src(q.m, q.w, q.h))}" alt="${esc(q.cap)}"${f ? ` style="${esc(f)}"` : ''}>${q.cap ? `<figcaption>${esc(q.cap)}</figcaption>` : ''}</figure>`; }).join('');
}
const logo = (o, tone, cls = '') => (o.logos[tone] ? `<img class="logo ${cls}${o.logoTile ? ' tile' : ''}" src="${esc(o.logos[tone])}" alt="${esc(o.brand)}">` : !o.brand ? '' : `<b class="logo ${cls}">${esc(o.brand)}</b>`);
/** A title in two colours: its last word stands out (the two profile templates). */
const duo = (p, t) => { const w = String(t).trim().split(/\s+/); return p.style !== 'inks' && p.style !== 'agency' || w.length < 2 ? esc(t) : esc(w.slice(0, -1).join(' ')) + ' <em>' + esc(w[w.length - 1]) + '</em>'; };
const pt = (p, list) => (isSquare(p) ? list.map((n) => Math.round(n * 0.78 * 2) / 2) : list);
/* Simple line drawings for the steps, 24 × 24. */
const ICONS = { brief: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', idea: 'M9 18h6M10 21h4M8.5 15.5a6 6 0 1 1 7 0c-.6.5-.8 1.2-.8 2.5H9.3c0-1.3-.2-2-.8-2.5z', plan: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2', make: 'M7 9V3h10v6M5 9h14a1 1 0 0 1 1 1v7h-3M7 17H4v-7a1 1 0 0 1 1-1M7 14h10v7H7z',
  design: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4', check: 'M4 12.5l5 5L20 6.5', deliver: 'M3 6h11v11H3zM14 10h4l3 3.5V17h-7M7 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', launch: 'M4 10v5h3l9 4V6L7 10zM7 15l1 5h3l-1-4M19 10a3.5 3.5 0 0 1 0 5' };
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;
const camera = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/></svg>';
/** Title and opening line of a profile part. */
const top = (p, x) => `<header class="top"><h2 style="font-size:${step(x.title, pt(p, [36, 31, 26, 22]))}pt">${duo(p, x.title)}</h2>${x.text ? `<div class="txt">${para(x.text)}</div>` : ''}</header>`;
/** The typed name with a line beside it, on every page of the Agency template. */
const typed = (p, o) => (p.style === 'agency' ? `<div class="name"><b>${esc(o.brand)}</b><i></i></div>` : '');
const inks = '<i class="inks"><i></i><i></i><i></i><i></i></i>';

function clientHtml(x, o) {
  if (!x.client && !o.clientLogo) return '';
  return `<div class="for"><span>${esc(x.forWord)}</span>${x.client ? `<b>${esc(x.client)}</b>` : ''}${o.clientLogo ? `<img class="${o.clientBg === 'none' ? '' : 'tile'}" src="${esc(o.clientLogo)}" alt="${esc(x.client)}">` : ''}</div>`;
}
const D = {
  cover(p, x, o) {
    const ph = photosHtml(p, x, o), tone = p.style === 'press' || p.style === 'inks' || (p.style === 'cover' && !ph) ? 'light' : 'dark';
    const t = `<h1 style="font-size:${step(x.title, p.style === 'cover' ? [64, 54, 42, 32] : p.style === 'press' ? [60, 48, 36, 28] : p.style === 'inks' ? pt(p, [46, 40, 32, 26]) : p.style === 'agency' ? pt(p, [54, 46, 36, 28]) : [66, 52, 40, 30])}pt">${duo(p, x.title)}</h1>`;
    const list = p.style === 'cover' && x.list.length ? `<ul class="teaser">${x.list.slice(0, 5).map((s) => `<li>${esc(s.title)}</li>`).join('')}</ul>` : '';
    return `${p.style === 'inks' && ph ? '<i class="edge y"></i><i class="edge m"></i>' : ''}${p.style === 'press' && ph ? '<i class="plate c"></i><i class="plate m"></i><i class="plate y"></i>' : ''}${ph}${ph && p.style !== 'press' && p.style !== 'inks' ? '<i class="shade"></i>' : ''}${p.style === 'press' ? inks : ''}${p.style === 'screen' ? '<i class="bar t"></i><i class="bar b"></i>' : ''}
      ${p.style === 'agency' && !(isWhite(p) && o.logos.dark) ? '' : logo(o, tone)}<div class="ttl fit">${t}${x.text ? para(x.text) : ''}</div>${list}${clientHtml(x, o)}`;
  },
  about(p, x, o) {
    return `${photosHtml(p, x, o)}<div class="col fit"><h2 style="font-size:${step(x.title, pt(p, [40, 34, 28, 24]))}pt">${duo(p, x.title)}</h2><div class="txt lead">${para(x.text)}</div>${x.stats.length ? `<dl class="stats">${x.stats.map((s) => `<div><dt>${ltr(s.value)}</dt><dd>${esc(s.label)}</dd></div>`).join('')}</dl>` : ''}</div>`;
  },
  contents(p, x, o) {
    return `${photosHtml(p, x, o)}<h2 class="ch">${duo(p, x.title)}</h2><ol class="toc fit${x.list.length > 9 ? ' many' : ''}">${x.list.map((s) => `<li><span>${esc(s.title)}</span><i></i><b>${s.no}</b></li>`).join('')}</ol>`;
  },
  service(p, x, o) {
    const none = !x.photos.length, side = p.style === 'cover' && !none && x.nth % 2 === 0 ? ' flip' : '';
    const subs = x.subs.length ? `<ul class="subs">${x.subs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
    return `${photosHtml(p, x, o)}${p.style === 'press' ? `<i class="blk t${x.nth % 4}"></i>` : ''}<span class="nth">${two(x.nth)}</span>
      <div class="col fit${side}${none ? ' solo' : ''}${x.text.length > 620 ? ' long' : ''}"><header>${x.above ? `<small>${esc(x.above)}</small>` : ''}<h2 style="font-size:${step(x.title, p.style === 'cover' ? [38, 32, 27, 23] : p.style === 'press' ? [34, 28, 23, 19] : p.style === 'inks' ? (isSquare(p) ? [25, 21, 16, 14] : [32, 27, 21, 18]) : p.style === 'agency' ? pt(p, [36, 31, 25, 22]) : [32, 27, 22, 19])}pt">${duo(p, x.title)}</h2></header><div class="txt">${para(x.text)}</div>${subs}</div>`;
  },
  photos(p, x, o) { return `<p class="run"><b>${esc(x.title)}</b></p>${p.style === 'press' ? `<i class="blk t${x.nth % 4}"></i>` : ''}${photosHtml(p, x, o)}`; },
  company(p, x, o) {
    return `${photosHtml(p, x, o)}<div class="col part fit">${top(p, x)}<ul class="does n${Math.min(x.items.length, 9)}">${x.items.map((k) => `<li><b>${esc(k.title)}</b>${k.text ? `<p>${esc(k.text)}</p>` : ''}</li>`).join('')}</ul></div>`;
  },
  machines(p, x, o) {
    const at = machineBoxes(x, isSquare(p)), W = (k) => esc(say(WORDS[k], x.lang)), sq = isSquare(p), gap = sq ? 6 : 0;
    return `<div class="col part">${top(p, x)}</div>${photosHtml(p, x, o)}${x.items.map((k, i) => { const b = at[i];
      const facts = String(k.text).split('\n').map((f) => f.trim()).filter(Boolean).slice(0, 6).map((f) => { const m = f.match(/^([^:：]{1,40})[:：]\s*(.+)$/); return m ? `<div><dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd></div>` : `<div><dd>${esc(f)}</dd></div>`; }).join('');
      return `${k.m ? '' : `<div class="gap" style="inset-inline-start:${mm(b.x)};top:${mm(b.y)};width:${mm(b.w)};height:${mm(b.h)}">${camera}<span>${W('noPhoto')}</span></div>`}
      <div class="mach fit" style="inset-inline-start:${mm(sq ? b.x + b.w + gap : b.x)};top:${mm(sq ? b.y : b.y + b.h + 5)};width:${mm(sq ? 182 - b.w - gap : b.w)};height:${mm(sq ? b.h : 52)}">${k.what ? `<small>${esc(k.what)}</small>` : ''}<h3${k.title ? '' : ' class="tba"'}>${k.title ? esc(k.title) : W('noName')}</h3>${facts ? `<dl>${facts}</dl>` : `<p class="tba">${W('noText')}</p>`}</div>`; }).join('')}`;
  },
  workflow(p, x, o) {
    return `${photosHtml(p, x, o)}<div class="col part fit">${top(p, x)}<ol class="steps n${Math.min(x.items.length, 8)}">${x.items.map((k, i) => `<li><i class="dot">${ICONS[k.icon] ? icon(k.icon) : i + 1}</i><b>${esc(k.title)}</b>${k.text ? `<p>${esc(k.text)}</p>` : ''}</li>`).join('')}</ol></div>`;
  },
  case(p, x, o) {
    return `${photosHtml(p, x, o)}<div class="col part fit">${top(p, x)}<dl class="tale">${x.items.map((k) => `<div><dt>${esc(k.title)}</dt><dd${k.text ? '' : ' class="tba"'}>${k.text ? para(k.text) : esc(say(WORDS.noText, x.lang))}</dd></div>`).join('')}</dl></div>`;
  },
  thanks(p, x, o) {
    return `<div class="col part">${top(p, x)}</div><div class="letters n${x.photos.length}">${x.photos.map((m) => `<span><img src="${esc(o.src(m, 80, 60))}" alt="${esc(captionOf(p, x.unit, m, x.lang))}"></span>`).join('')}</div>`;
  },
  clients(p, x, o) {
    const cols = x.photos.length > 12 ? 5 : x.photos.length > 6 ? 4 : 3;
    return `<h2 class="ch">${duo(p, x.title)}</h2><div class="logos" style="--c:${cols}">${x.photos.map((m) => `<span><img src="${esc(o.src(m, 40, 24))}" alt=""></span>`).join('')}</div>`;
  },
  contact(p, x, o) {
    const c = x.contact, W = Object.fromEntries(['phone', 'whatsapp', 'email', 'web', 'both'].map((k) => [k, say(WORDS[k], x.lang)])), row = (k, v, href) => (v ? `<div><dt>${esc(W[k])}</dt><dd><a href="${esc(href)}">${ltr(v)}</a></dd></div>` : '');
    const same = c.phone && c.whatsapp && c.phone.replace(/\D/g, '') === c.whatsapp.replace(/\D/g, '');
    const web = String(c.web || '').replace(/^https?:\/\//, '').replace(/\/$/, ''), pers = o.say(c.person);
    return `${p.style === 'press' ? inks : ''}<div class="col fit"><h2 style="font-size:${step(x.title, p.style === 'inks' ? pt(p, [38, 32, 27, 23]) : pt(p, [46, 38, 32, 26]))}pt">${duo(p, x.title)}</h2>${x.text ? `<div class="txt lead">${para(x.text)}</div>` : ''}
      <dl class="con">${pers ? `<div class="who"><dd>${esc(pers)}</dd></div>` : ''}${row(same ? 'both' : 'phone', c.phone, 'tel:' + c.phone.replace(/[^\d+]/g, ''))}${same ? '' : row('whatsapp', c.whatsapp, 'https://wa.me/' + c.whatsapp.replace(/\D/g, ''))}${row('email', c.email, 'mailto:' + c.email)}${web ? row('web', web, 'https://' + web) : ''}</dl></div>
      <div class="end">${p.style === 'agency' && !(isWhite(p) && o.logos.dark) ? '' : logo(o, 'dark')}${c.branches.map((b) => `<p><b>${esc(o.say(b.title) || o.say(b.what))}</b>${esc(o.say(b.address)).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
  },
};
const marks = '<i class="mk a"></i><i class="mk b"></i><i class="mk c"></i><i class="mk d"></i><i class="mk e"></i><i class="mk f"></i><i class="mk g"></i><i class="mk h"></i>';

/**
 * The whole document as a string.
 * o: css (portfolio.css as text), src(m,w,h) → an address for a photo shown w × h mm, logos { light, dark }, clientLogo, clientBg,
 * shop (true = bleed and crop marks), title (file name), pages (when already worked out).
 */
export function portfolioHtml(cfg, raw, client, o) {
  const p = normalizePortfolio(raw); cfg = guest(cfg, p);
  const pages = o.pages || pagesOf(cfg, p, client), c = portfolioColours(cfg, p), size = sizeOf(p), first = p.lang === 'ar' ? 'ar' : 'en';
  const b = o.shop ? BLEED.bleed : 0, s = o.shop ? BLEED.slug : 0, langs = p.lang === 'both' ? ['en', 'ar'] : [p.lang], fonts = Object.fromEntries(langs.map((l) => [l, portfolioFonts(cfg, { ...p, lang: l })]));
  const vars = Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';') + `;--b:${mm(b)};--s:${mm(s)};--w:${size.w}mm;--h:${size.h}mm`;
  /* language, direction and fonts sit on each page, so one PDF can hold both */
  const body = pages.map((x) => { const L = x.lang || first, f = fonts[L] || fonts[first], ctx = { ...o, b, say: (v) => say(v, L), brand: brandOf(cfg, p, L) };
    return `<section class="sheet st-${p.style}${isSquare(p) ? ' sq' : ''}" lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}" style='--ft:"PF ${f.title}","${f.title}";--fb:"PF ${f.body}","${f.body}"' data-no="${x.no}" data-unit="${esc(x.unit)}">${o.shop ? marks : ''}<div class="clip k-${x.kind}${x.photos.length ? '' : ' nopic'}${x.photos.length > 1 ? ' many' : ''}"><div class="pg">${typed(p, ctx)}${D[x.kind](p, x, ctx)}${p.style === 'inks' ? '<i class="strip"><i></i><i></i><i></i></i>' : ''}${x.kind === 'cover' ? '' : `<span class="no">${x.no}</span>`}</div></div></section>`; }).join('\n');
  return `<!DOCTYPE html>
<html lang="${first}" dir="${first === 'ar' ? 'rtl' : 'ltr'}" style='${vars}'>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(o.title || 'Portfolio')}</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>${langs.map((l) => `<link rel="stylesheet" href="${esc(fonts[l].href)}">`).join('')}
<style>${langs.map((l) => fonts[l].faces).join('\n')}
@page{size:${size.w + 2 * s}mm ${size.h + 2 * s}mm;margin:0}
${o.css}</style></head><body>
${body}
</body></html>`;
}

/** Makes text fit its box: steps the size of each .fit part down until nothing is cut off. Returns the pages where even the smallest size is too long. */
export function fitPages(doc) {
  const long = [];
  doc.querySelectorAll('.fit').forEach((el) => {
    let z = 1; el.style.setProperty('--z', '1');
    const over = () => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
    while (over() && z > 0.64) { z -= 0.04; el.style.setProperty('--z', z.toFixed(2)); }
    el.querySelectorAll('h1,h2').forEach((t) => { t.style.zoom = z < 1 ? String(Math.max(0.7, z)) : ''; });
    if (over()) long.push(+el.closest('.sheet').dataset.no);
  });
  return [...new Set(long)];
}
