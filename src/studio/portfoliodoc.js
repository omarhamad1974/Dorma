/* ================= PORTFOLIO PDF · THE PAGES =================
   Turns portfolio.js pages into one stand-alone HTML document: the studio shows it in a frame (preview) and opens it in its
   own tab to print or save as PDF, so neither the studio's nor the site's styles reach it. Text stays text, shapes stay shapes.
   Photo places are worked out here in millimetres (REGIONS per template), so the studio can tell a photo's print quality.
   Pure strings, no DOM: tests/portfolio.test.ts. Styles: portfolio.css (read as text by portfoliopanel.js). */
import { PAGE, BLEED, layPhotos, normalizePortfolio, captionOf, pagesOf } from './portfolio';
import { styleColours } from './stylekit';
import { focusCss } from './focus';

const esc = (s) => String(s == null ? '' : s).replace(/[\u2010\u2011]/g, '-').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mm = (n) => Math.round(n * 100) / 100 + 'mm';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h) => { const [r, g, b] = rgb(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const first = (list, on, min) => list.find((c) => contrast(c, on) >= min);

/** The colours of the pages: the style's, with the portfolio's own on top, and words that stay readable on each. */
export function portfolioColours(cfg, p) {
  const s = styleColours(cfg.theme, p.style), own = Object.fromEntries(Object.entries(p.colours).filter(([, v]) => v));
  const c = { pop: s.pop, paper: s.paper, deep: s.deep, ground: s.ground, extra: '#ed0677', ...own };
  if (contrast(c.deep, c.paper) < 4.5) c.deep = lum(c.paper) > 0.4 ? '#14181f' : '#ffffff'; // two colours too close: words must stay readable
  const on = (bg) => first([c.deep, c.paper, '#ffffff', '#111111'], bg, 4.5) || '#111111';
  return { ...c, onPop: on(c.pop), onGround: on(c.ground), onExtra: first(['#ffffff', c.deep], c.extra, 3) || '#111111',
    inkPaper: first([c.ground, c.extra], c.paper, 4.5) || c.deep, inkDeep: first([c.pop, c.extra], c.deep, 4.5) || c.paper };
}

/* ---------- fonts ---------- */
const TITLE = { cover: { en: ['Fraunces', 'Fraunces:opsz,wght@9..144,400;9..144,600'], ar: ['Amiri', 'Amiri:wght@400;700'] },
  press: { en: ['Sora', 'Sora:wght@800'], ar: ['Almarai', 'Almarai:wght@800'] }, screen: { en: ['Syne', 'Syne:wght@600;800'], ar: ['Readex Pro', 'Readex+Pro:wght@400;600'] } };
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
export function regionOf(style, x) {
  const n = x.photos.length; if (!n) return null;
  if (x.kind === 'cover') return { cover: { x: 8, y: 8, w: 281, h: 194 }, press: { x: 137, y: 22, w: 138, h: 166 }, screen: { x: 0, y: 0, w: 297, h: 210 } }[style];
  if (x.kind === 'about') return { cover: { x: 158, y: 14, w: 125, h: 182 }, press: { x: 0, y: 0, w: 112, h: 210 }, screen: { x: 149, y: 0, w: 148, h: 210 } }[style];
  if (x.kind === 'contents') return { cover: { x: 14, y: 62, w: 92, h: 128 }, press: { x: 197, y: 0, w: 100, h: 210 }, screen: { x: 0, y: 0, w: 92, h: 210 } }[style];
  if (x.kind === 'service') return { cover: x.nth % 2 ? { x: 128, y: 14, w: 155, h: 178 } : { x: 14, y: 14, w: 155, h: 178 }, press: { x: 120, y: 0, w: 177, h: 210 }, screen: { x: 0, y: 0, w: 297, h: 126 } }[style];
  if (x.kind === 'photos') return { cover: { x: 14, y: 26, w: 269, h: 166 }, press: { x: 12, y: 30, w: 273, h: 164 }, screen: { x: 0, y: 0, w: 297, h: 188 } }[style];
  return null;
}
const GAP = { cover: 4, press: 3, screen: 1.5 };
/** Every photo's place on a page: [{ m, x, y, w, h, cap }] in mm. */
export function placePhotos(p, x) {
  const r = regionOf(p.style, x); if (!r) return [];
  const caps = x.kind === 'photos' ? x.photos.map((m) => captionOf(p, x.unit, m, p.lang)) : [], gap = GAP[p.style], room = caps.some(Boolean) ? CAP : 0;
  const boxes = layPhotos(x.photos.map((m) => (+m.w || 4) / (+m.h || 3)), r.w, r.h, gap);
  return x.photos.map((m, i) => ({ m, x: r.x + boxes[i].x, y: r.y + boxes[i].y, w: boxes[i].w, h: boxes[i].h - room, cap: caps[i] || '' }));
}
export const placedPhotos = (p, pages) => pages.flatMap((x) => (x.kind === 'clients' ? [] : placePhotos(p, x).map((q) => ({ ...q, page: x.no, unit: x.unit }))));

/* ---------- drawing ---------- */
const para = (t) => String(t || '').replace(/\*\*|__/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').split(/\n{2,}|\n(?=[-•] )/).map((s) => s.trim()).filter(Boolean).map((s) => '<p>' + esc(s.replace(/^#+\s*/, '')).replace(/\n/g, '<br>') + '</p>').join('');
const two = (n) => String(n).padStart(2, '0');
/** A title's size in points: long ones step down so they never fill more than a few lines. */
const step = (t, sizes) => { const n = String(t).length, w = Math.max(...String(t).split(/\s+/).map((x) => x.length)); return sizes[n > 60 || w > 16 ? 3 : n > 34 || w > 13 ? 2 : n > 18 || w > 10 ? 1 : 0]; };
const ltr = (s) => '<bdi dir="ltr">' + esc(s) + '</bdi>';

function photosHtml(p, x, o) {
  const b = o.b;
  return placePhotos(p, x).map((q, i) => { // photos that touch the edge run past the cut
    const l = q.x <= 0.05 ? b : 0, t = q.y <= 0.05 ? b : 0, r = q.x + q.w >= PAGE.w - 0.05 ? b : 0, d = q.y + q.h >= PAGE.h - 0.05 ? b : 0;
    const f = focusCss(q.m);
    return `<figure class="ph ph${i + 1}" style="inset-inline-start:${mm(q.x - l)};top:${mm(q.y - t)};width:${mm(q.w + l + r)};height:${mm(q.h + t + d)}"><img src="${esc(o.src(q.m, q.w, q.h))}" alt="${esc(q.cap)}"${f ? ` style="${esc(f)}"` : ''}>${q.cap ? `<figcaption>${esc(q.cap)}</figcaption>` : ''}</figure>`; }).join('');
}
const logo = (o, tone, cls = '') => (o.logos[tone] ? `<img class="logo ${cls}" src="${esc(o.logos[tone])}" alt="${esc(o.brand)}">` : `<b class="logo ${cls}">${esc(o.brand)}</b>`);
const inks = '<i class="inks"><i></i><i></i><i></i><i></i></i>';

function clientHtml(x, o) {
  if (!x.client && !o.clientLogo) return '';
  return `<div class="for"><span>${esc(x.forWord)}</span>${x.client ? `<b>${esc(x.client)}</b>` : ''}${o.clientLogo ? `<img class="${o.clientBg === 'none' ? '' : 'tile'}" src="${esc(o.clientLogo)}" alt="${esc(x.client)}">` : ''}</div>`;
}
const D = {
  cover(p, x, o) {
    const ph = photosHtml(p, x, o), tone = p.style === 'press' || (p.style === 'cover' && !ph) ? 'light' : 'dark';
    const t = `<h1 style="font-size:${step(x.title, p.style === 'cover' ? [64, 54, 42, 32] : p.style === 'press' ? [60, 48, 36, 28] : [66, 52, 40, 30])}pt">${esc(x.title)}</h1>`;
    const list = p.style === 'cover' && x.list.length ? `<ul class="teaser">${x.list.slice(0, 5).map((s) => `<li>${esc(s.title)}</li>`).join('')}</ul>` : '';
    return `${p.style === 'press' && ph ? '<i class="plate c"></i><i class="plate m"></i><i class="plate y"></i>' : ''}${ph}${ph && p.style !== 'press' ? '<i class="shade"></i>' : ''}${p.style === 'press' ? inks : ''}${p.style === 'screen' ? '<i class="bar t"></i><i class="bar b"></i>' : ''}
      ${logo(o, tone)}<div class="ttl fit">${t}${x.text ? para(x.text) : ''}</div>${list}${clientHtml(x, o)}`;
  },
  about(p, x, o) {
    return `${photosHtml(p, x, o)}<div class="col fit"><h2 style="font-size:${step(x.title, [40, 34, 28, 24])}pt">${esc(x.title)}</h2><div class="txt lead">${para(x.text)}</div>${x.stats.length ? `<dl class="stats">${x.stats.map((s) => `<div><dt>${ltr(s.value)}</dt><dd>${esc(s.label)}</dd></div>`).join('')}</dl>` : ''}</div>`;
  },
  contents(p, x, o) {
    return `${photosHtml(p, x, o)}<h2 class="ch">${esc(x.title)}</h2><ol class="toc fit${x.list.length > 9 ? ' many' : ''}">${x.list.map((s) => `<li><span>${esc(s.title)}</span><i></i><b>${s.no}</b></li>`).join('')}</ol>`;
  },
  service(p, x, o) {
    const none = !x.photos.length, side = p.style === 'cover' && !none && x.nth % 2 === 0 ? ' flip' : '';
    const subs = x.subs.length ? `<ul class="subs">${x.subs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
    return `${photosHtml(p, x, o)}${p.style === 'press' ? `<i class="blk t${x.nth % 4}"></i>` : ''}<span class="nth">${two(x.nth)}</span>
      <div class="col fit${side}${none ? ' solo' : ''}${x.text.length > 620 ? ' long' : ''}"><header>${x.above ? `<small>${esc(x.above)}</small>` : ''}<h2 style="font-size:${step(x.title, p.style === 'cover' ? [38, 32, 27, 23] : p.style === 'press' ? [34, 28, 23, 19] : [32, 27, 22, 19])}pt">${esc(x.title)}</h2></header><div class="txt">${para(x.text)}</div>${subs}</div>`;
  },
  photos(p, x, o) { return `<p class="run"><b>${esc(x.title)}</b></p>${p.style === 'press' ? `<i class="blk t${x.nth % 4}"></i>` : ''}${photosHtml(p, x, o)}`; },
  clients(p, x, o) {
    const cols = x.photos.length > 12 ? 5 : x.photos.length > 6 ? 4 : 3;
    return `<h2 class="ch">${esc(x.title)}</h2><div class="logos" style="--c:${cols}">${x.photos.map((m) => `<span><img src="${esc(o.src(m, 40, 24))}" alt=""></span>`).join('')}</div>`;
  },
  contact(p, x, o) {
    const c = x.contact, W = o.words, row = (k, v, href) => (v ? `<div><dt>${esc(W[k])}</dt><dd><a href="${esc(href)}">${ltr(v)}</a></dd></div>` : '');
    const same = c.phone && c.whatsapp && c.phone.replace(/\D/g, '') === c.whatsapp.replace(/\D/g, '');
    const web = String(c.web || '').replace(/^https?:\/\//, '').replace(/\/$/, ''), pers = o.say(c.person);
    return `${p.style === 'press' ? inks : ''}<div class="col fit"><h2 style="font-size:${step(x.title, [46, 38, 32, 26])}pt">${esc(x.title)}</h2>${x.text ? `<div class="txt lead">${para(x.text)}</div>` : ''}
      <dl class="con">${pers ? `<div class="who"><dd>${esc(pers)}</dd></div>` : ''}${row(same ? 'both' : 'phone', c.phone, 'tel:' + c.phone.replace(/[^\d+]/g, ''))}${same ? '' : row('whatsapp', c.whatsapp, 'https://wa.me/' + c.whatsapp.replace(/\D/g, ''))}${row('email', c.email, 'mailto:' + c.email)}${web ? row('web', web, 'https://' + web) : ''}</dl></div>
      <div class="end">${logo(o, 'dark')}${c.branches.map((b) => `<p><b>${esc(o.say(b.title) || o.say(b.what))}</b>${esc(o.say(b.address)).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
  },
};
const marks = '<i class="mk a"></i><i class="mk b"></i><i class="mk c"></i><i class="mk d"></i><i class="mk e"></i><i class="mk f"></i><i class="mk g"></i><i class="mk h"></i>';

/**
 * The whole document as a string.
 * o: css (portfolio.css as text), src(m,w,h) → an address for a photo shown w × h mm, logos { light, dark }, clientLogo, clientBg,
 * words { phone, whatsapp, email, web, both }, shop (true = bleed and crop marks), title (file name), pages (when already worked out).
 */
export function portfolioHtml(cfg, raw, client, o) {
  const p = normalizePortfolio(raw), pages = o.pages || pagesOf(cfg, p, client), c = portfolioColours(cfg, p), f = portfolioFonts(cfg, p), ar = p.lang === 'ar';
  const b = o.shop ? BLEED.bleed : 0, s = o.shop ? BLEED.slug : 0;
  const say1 = (v) => (v && typeof v === 'object' ? String((ar ? v.ar || v.en : v.en || v.ar) || '') : String(v || '')).trim();
  const ctx = { ...o, b, say: say1, brand: say1((cfg.site || {}).brand) };
  const vars = Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';') + `;--b:${mm(b)};--s:${mm(s)};--ft:"PF ${f.title}","${f.title}";--fb:"PF ${f.body}","${f.body}"`;
  const body = pages.map((x) => `<section class="sheet" data-no="${x.no}" data-unit="${esc(x.unit)}">${o.shop ? marks : ''}<div class="clip k-${x.kind}${x.photos.length ? '' : ' nopic'}"><div class="pg">${D[x.kind](p, x, ctx)}${x.kind === 'cover' ? '' : `<span class="no">${x.no}</span>`}</div></div></section>`).join('\n');
  return `<!DOCTYPE html>
<html lang="${p.lang}" dir="${ar ? 'rtl' : 'ltr'}" class="st-${p.style}${o.shop ? ' shop' : ''}" style='${vars}'>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(o.title || 'Portfolio')}</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${esc(f.href)}">
<style>${f.faces}
@page{size:${PAGE.w + 2 * s}mm ${PAGE.h + 2 * s}mm;margin:0}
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
