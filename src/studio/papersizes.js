/* ================= PAPER SIZES GUIDE (section "paperSizes") · MODEL =================
   Pure (no DOM; tested in tests/papersizes.test.ts). Teaches visitors the standard paper sizes with a to-scale drawing:
   sec.sizes = [{ name, w, h, text, uses:[strings], hidden }] with w and h in CENTIMETRES (the short side first).
   The ready lists below are the international standards (ISO 216 A and B series, ISO 269 C envelopes and DL);
   the "good for" words are only starting points the editor can change. */

const str = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.en || v.ar || '' : '');
const T2 = (en, ar) => ({ en, ar });
const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

/** ISO 216 A series, in cm, with common uses (EN/AR) to start from. */
export const A_SIZES = [
  { name: 'A0', w: 84.1, h: 118.9, uses: [T2('Large posters', 'ملصقات كبيرة'), T2('Plans and drawings', 'المخططات والرسومات')] },
  { name: 'A1', w: 59.4, h: 84.1, uses: [T2('Posters', 'ملصقات'), T2('Exhibition boards', 'لوحات المعارض')] },
  { name: 'A2', w: 42, h: 59.4, uses: [T2('Posters', 'ملصقات'), T2('Shop window signs', 'لافتات الواجهات')] },
  { name: 'A3', w: 29.7, h: 42, uses: [T2('Small posters', 'ملصقات صغيرة'), T2('Menus', 'قوائم الطعام'), T2('Charts', 'الرسوم البيانية')] },
  { name: 'A4', w: 21, h: 29.7, uses: [T2('Letters and forms', 'الخطابات والنماذج'), T2('Brochures', 'البروشورات'), T2('Catalogues', 'الكتالوجات')] },
  { name: 'A5', w: 14.8, h: 21, uses: [T2('Flyers', 'المنشورات'), T2('Notebooks', 'الدفاتر'), T2('Booklets', 'الكتيبات')] },
  { name: 'A6', w: 10.5, h: 14.8, uses: [T2('Postcards', 'البطاقات البريدية'), T2('Small flyers', 'منشورات صغيرة')] },
  { name: 'A7', w: 7.4, h: 10.5, uses: [T2('Tickets and tags', 'التذاكر والبطاقات المعلقة')] }
];
/** ISO 216 B series, in cm (in-between sizes, often for posters and books). */
export const B_SIZES = [
  { name: 'B0', w: 100, h: 141.4 }, { name: 'B1', w: 70.7, h: 100 }, { name: 'B2', w: 50, h: 70.7 }, { name: 'B3', w: 35.3, h: 50 },
  { name: 'B4', w: 25, h: 35.3 }, { name: 'B5', w: 17.6, h: 25 }, { name: 'B6', w: 12.5, h: 17.6 }
];
/** ISO 269 envelopes, in cm: C sizes hold the matching A paper flat; DL holds A4 folded in three. */
export const ENVELOPE_SIZES = [
  { name: 'C4', w: 22.9, h: 32.4, uses: [T2('A4 sheets, flat', 'ورق A4 دون طي')] },
  { name: 'C5', w: 16.2, h: 22.9, uses: [T2('A5 sheets, or A4 folded once', 'ورق A5 أو A4 مطوي مرة')] },
  { name: 'C6', w: 11.4, h: 16.2, uses: [T2('A6 cards, or A4 folded twice', 'بطاقات A6 أو A4 مطوي مرتين')] },
  { name: 'DL', w: 11, h: 22, uses: [T2('A4 folded in three', 'ورق A4 مطوي ثلاث طيات')] }
];
/** A size entry for the studio list (fresh copy, every text bilingual). */
export const sizeEntry = (s) => ({ name: s.name, w: s.w, h: s.h, text: T2('', ''), uses: (s.uses || []).map((u) => ({ ...u })), hidden: false });

/** The sizes visitors see: not hidden, with a name and both sides above zero; the short side first. */
export function shownSizes(sec) {
  return (Array.isArray(sec && sec.sizes) ? sec.sizes : []).filter((s) => s && !s.hidden && str(s.name).trim() && num(s.w) > 0 && num(s.h) > 0)
    .map((s) => { const a = num(s.w), b = num(s.h); return { ...s, w: Math.min(a, b), h: Math.max(a, b) }; });
}

/** Units: "cm" (the main one by default), "mm", "in". */
export const UNITS = ['cm', 'mm', 'in'];
const round = (n, d) => { const k = 10 ** d; return Math.round(n * k) / k; };
/** One length in a unit, as text: 29.7 (cm, at most one decimal), 297 (mm), 11.69 (inches, two decimals). */
export function fmtLength(cm, unit = 'cm') {
  const v = unit === 'mm' ? round(cm * 10, 0) : unit === 'in' ? round(cm / 2.54, 2) : round(cm, 1);
  return String(v);
}
/** "21 × 29.7" (portrait) or "29.7 × 21" (landscape) in a unit, without the unit word. */
export function sizeText(s, unit = 'cm', orient = 'portrait') {
  const a = fmtLength(s.w, unit), b = fmtLength(s.h, unit);
  return orient === 'landscape' ? b + ' × ' + a : a + ' × ' + b;
}
/** The main unit and the extra ones the section shows (sec.unit, sec.alsoUnits "", "mm", "in" or "mm,in"). */
export function unitsFor(sec) {
  const main = UNITS.includes(sec && sec.unit) ? sec.unit : 'cm';
  const also = String((sec && sec.alsoUnits) || '').split(',').map((x) => x.trim()).filter((u) => UNITS.includes(u) && u !== main);
  return { main, also: [...new Set(also)] };
}

/** The neighbours of a size in the list: the one it is half of and the one that is half of it (same shape, area x2). */
export function relations(s, list) {
  const area = (x) => x.w * x.h, shape = (x) => x.h / x.w, near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(a, b);
  const twin = (want) => (list || []).find((o) => o !== s && str(o.name) !== str(s.name) && near(area(o), want, 0.04) && near(shape(o), shape(s), 0.04));
  const big = twin(area(s) * 2), small = twin(area(s) / 2);
  return { halfOf: big ? str(big.name) : '', doubleOf: small ? str(small.name) : '' };
}

/**
 * The to-scale drawing: one rectangle per size inside a W x H box (units of the SVG viewBox).
 * view "nested": all share one corner (the start corner: bottom-left, or bottom-right in Arabic), biggest first so
 *   smaller ones sit on top. view "row": side by side, bottoms lined up, the same scale for all.
 * Returns { scale, rects: [{ i, name, x, y, w, h }] } (i = index in the list given), biggest first for "nested".
 */
export function layoutSizes(list, { view = 'nested', orient = 'portrait', W = 600, H = 420, gap = 12, rtl = false } = {}) {
  const items = (list || []).map((s, i) => ({ i, name: str(s.name), w: orient === 'landscape' ? s.h : s.w, h: orient === 'landscape' ? s.w : s.h }));
  if (!items.length) return { scale: 0, rects: [] };
  let scale, rects;
  if (view === 'row') {
    const sumW = items.reduce((a, x) => a + x.w, 0), maxH = Math.max(...items.map((x) => x.h));
    scale = Math.min(H / maxH, (W - gap * (items.length - 1)) / sumW);
    let x = 0; rects = items.map((it) => { const r = { ...it, x, y: H - it.h * scale, w: it.w * scale, h: it.h * scale }; x += r.w + gap; return r; });
    if (rtl) rects = rects.map((r) => ({ ...r, x: W - r.x - r.w }));
  } else {
    const maxW = Math.max(...items.map((x) => x.w)), maxH = Math.max(...items.map((x) => x.h));
    scale = Math.min(W / maxW, H / maxH);
    rects = items.slice().sort((a, b) => b.w * b.h - a.w * a.h).map((it) => ({ ...it, x: rtl ? W - it.w * scale : 0, y: H - it.h * scale, w: it.w * scale, h: it.h * scale }));
  }
  return { scale, rects: rects.map((r) => ({ ...r, x: round(r.x, 2), y: round(r.y, 2), w: round(r.w, 2), h: round(r.h, 2) })) };
}

/** The size that starts selected: sec.start by name (any case), else A4 when shown, else the middle one. */
export function startIndex(sec, list) {
  const want = String((sec && sec.start) || '').trim().toLowerCase();
  const by = (n) => list.findIndex((s) => str(s.name).trim().toLowerCase() === n);
  const i = want ? by(want) : -1; if (i >= 0) return i;
  const a4 = by('a4'); if (a4 >= 0) return a4;
  return list.length ? Math.floor((list.length - 1) / 2) : -1;
}

/** The line handed to the brief form's notes: "Paper size: A4 (21 × 29.7 cm, portrait)". */
export function briefNote(s, unit = 'cm', orient = 'portrait', words = {}) {
  const w = { size: 'Paper size', unit: { cm: 'cm', mm: 'mm', in: 'in' }[unit] || unit, orient: orient === 'landscape' ? 'landscape' : 'portrait', ...words };
  return w.size + ': ' + str(s.name) + ' (' + sizeText(s, unit, orient) + ' ' + w.unit + (/[\u0600-\u06FF]/.test(w.orient) ? '، ' : ', ') + w.orient + ')';
}

/** Studio check: sizes with a missing or zero side, and repeated names. */
export function sizeGaps(sec) {
  const out = [], seen = new Set();
  (Array.isArray(sec && sec.sizes) ? sec.sizes : []).forEach((s, i) => {
    if (!s || s.hidden) return;
    const n = str(s.name).trim(), k = n.toLowerCase();
    if (!n) out.push({ at: i, why: 'no name' });
    else if (seen.has(k)) out.push({ at: i, why: 'same name as another size' });
    if (!(num(s.w) > 0) || !(num(s.h) > 0)) out.push({ at: i, why: 'width and height in cm are needed' });
    seen.add(k);
  });
  return out;
}
