/* Dorma's own two-tone service icons, drawn for this site on a 24 grid (no outside licence). Used by scripts/iconpack-duo.mjs.
   T(...) is the soft tint: a shape filled with the icon's own colour at 25%. Everything else is a line, drawn with the
   site's icon line (colour, width and round ends come from the site). */
const p = (d) => `<path d="${d}"/>`;
const T = (d) => `<path d="${d}" fill="currentColor" fill-opacity=".25" stroke="none"/>`;
const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const dot = (x, y, r = 0.9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const box = (x, y, w, h, r = 0) => (r
  ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1-${r}-${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}z`
  : `M${x} ${y}h${w}v${h}h-${w}z`);
const round = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0z`;
const both = (d) => T(d) + p(d);
const star = (x, y, s) => `M${x} ${y - s}l${(s * 0.3).toFixed(2)} ${(s * 0.7).toFixed(2)}l${(s * 0.7).toFixed(2)} ${(s * 0.3).toFixed(2)}l-${(s * 0.7).toFixed(2)} ${(s * 0.3).toFixed(2)}l-${(s * 0.3).toFixed(2)} ${(s * 0.7).toFixed(2)}l-${(s * 0.3).toFixed(2)}-${(s * 0.7).toFixed(2)}l-${(s * 0.7).toFixed(2)}-${(s * 0.3).toFixed(2)}l${(s * 0.7).toFixed(2)}-${(s * 0.3).toFixed(2)}z`;

export const OWN = {
  'print-colours': T(round(12, 8.7, 4.4)) + T(round(9.2, 13.8, 4.4)) + T(round(14.8, 13.8, 4.4)) + c(12, 8.7, 4.4) + c(9.2, 13.8, 4.4) + c(14.8, 13.8, 4.4)
    + p('M2 5.5h1.8M5.5 2v1.8M22 5.5h-1.8M18.5 2v1.8M2 18.5h1.8M5.5 22v-1.8M22 18.5h-1.8M18.5 22v-1.8'),
  'digital-print': T('M2 3h16v8.5h-4.5V14H2z') + p('M10.5 14h-7A1.5 1.5 0 0 1 2 12.5v-8A1.5 1.5 0 0 1 3.5 3h13A1.5 1.5 0 0 1 18 4.5v4') + p('M6.5 18h4M8.5 14v4') + p('M5.5 10l2.5-2.5 2 2 3-3')
    + p('M13.5 11.5h5l3 3v7h-8z') + p('M16 16h3M16 18.7h3'),
  'offset-press': T(round(10, 7, 4.2)) + T(round(10, 17, 4.2)) + c(10, 7, 4.2) + c(10, 17, 4.2) + dot(10, 7, 1) + dot(10, 17, 1) + p('M2 12h17l3 2.2') + both(round(17.6, 5.2, 2.4)) + p('M18 17h3.5M18 20h2'),
  binding: T(box(6, 3, 14, 18, 2)) + p(box(6, 3, 14, 18, 2)) + p('M4 7h4M4 10.4h4M4 13.7h4M4 17h4') + p('M12 8h4.5M12 11.5h4.5'),
  'wide-printer': both(box(2, 4, 20, 6, 1.6)) + dot(18.8, 7, 0.9) + p('M5.5 7h6') + p('M5 10v8.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V10') + T('M5 17l4-3.5 3 2.5 3-3 4 3.5v2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5z') + p('M5 17l4-3.5 3 2.5 3-3 4 3.5'),
  billboard: p(box(2, 5, 20, 10, 1.2)) + T('M2 13.5l5-4.5 4 3.5 3.5-3 7.5 5V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z') + p('M2.5 13l4.5-4 4 3.5 3.5-3 7 4.7') + dot(17.8, 8.2, 1.1) + p('M8 15v6.5M16 15v6.5M7 5V2.8M12 5V2.8M17 5V2.8'),
  'uv-lamp': T('M8.5 7.5h7l3.5 8H5z') + p(box(7.5, 2.5, 9, 5, 1.2)) + p('M10 10.2l-.7 2.5M12 10.2v2.5M14 10.2l.7 2.5') + both(box(2.5, 15.5, 19, 3.5, 1)) + p('M6 19v2.5M18 19v2.5'),
  'cut-sticker': '<path d="' + box(2.5, 2.5, 19, 19, 4) + '" stroke-dasharray="2.2 2.6"/>' + T('M18 13V8a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h5z') + p('M18 13V8a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h5z') + p('M18 13h-3a2 2 0 0 0-2 2v3') + p('M9 9.5h4'),
  'transfer-sticker': both('M2.5 5.5h10.5L11.8 21H3.7z') + p('M1.8 5.5h12') + p('M8.5 5.5L9.6 2.5h2') + `<path d="${star(7.75, 13.2, 2.8)}" fill="currentColor"/>` + T('M16 10h6v4l-3 3h-3z') + p('M16 10h6v4l-3 3h-3z') + p('M22 14h-3v3') + p('M19 7.2c-.3-1.8-1.3-2.7-3-2.7M17.2 3L15.7 4.5l1.5 1.6'),
  'hanging-sign': p('M4 2.5v19M4 5.5h16.5M2.5 21.5h3') + p('M4 10l4-4.5') + p('M10 5.5V9M18 5.5V9') + both(box(7, 9, 14, 9, 1.6)) + p('M10.5 15.5l1.7-4 1.7 4M11.1 14.3h2.2') + p('M16.5 11.7v3.8M18.3 11.7v3.8'),
  'wrapped-van': T('M2 13.5C6.5 13.5 8 8 14 7.5V17H9.2a2.2 2.2 0 0 0-4.4 0H2z') + p('M4.8 17H3a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1V17H9.2') + p('M14 9h4.2l3.8 4.2V16a1 1 0 0 1-1 1h-.8M15.8 17H14') + c(7, 17.2, 2.2) + c(18, 17.2, 2.2) + p('M2 13.5C6.5 13.5 8 8 14 7.5') + p('M17.2 9v4H22'),
  booth: both(box(2, 3, 20, 4.5, 1)) + p('M4 7.5V21M20 7.5V21M2.5 21h19') + p('M8 5.2h8') + both('M8.5 14h7v7h-7z') + p('M7.5 14h9') + p('M9 7.5v1.8M15 7.5v1.8') + dot(12, 17.5, 1.1),
  'event-setup': T(box(3, 3, 8, 15)) + p('M3 18V3h8v15z') + p('M2 21h10M7 18v3') + p('M5.5 7h3M5.5 10h3') + T('M15.5 4.5C16.5 2 21 2.5 21 6v8c0 2-2.5 3-5.5 3z') + p('M15.5 21.5v-17C16.5 2 21 2.5 21 6v8c0 2-2.5 3-5.5 3') + p('M13.5 21.5h4'),
  'sound-light': both(box(2.5, 8, 9, 13.5, 1.6)) + c(7, 16.5, 2.4) + dot(7, 11.5, 1.1) + p('M14.5 2.5h7M18 2.5v2') + p('M15.5 4.5h5l.5 4h-6z') + T('M15 8.5h6l1.5 8.5h-9z') + p('M14.7 11.5l-.7 3.5M21.3 11.5l.7 3.5M18 11.5v3.5') + p('M14.5 21h7'),
  invitation: T('M3 10l9 6.5L21 10v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z') + p('M6 12V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v8') + p('M6 7.7L3 10v9.5A1.5 1.5 0 0 0 4.5 21h15a1.5 1.5 0 0 0 1.5-1.5V10l-3-2.3') + p('M3 10l9 6.5L21 10') + '<path d="M12 11.5l-2.3-2.2a1.5 1.5 0 0 1 2.3-2 1.5 1.5 0 0 1 2.3 2z" fill="currentColor"/>',
  'box-bag': T('M4.5 8h11l.2 2.2-1.7 1.3H12l-2 3V21H3.5z') + p('M7.5 21h-4l1-13h11l.1 1') + p('M7 10.5V6a3 3 0 0 1 6 0v2') + both('M10 14.5l2-3h7.5l2 3V21H10z') + p('M10 14.5h11.5M15.75 11.5v5'),
  sleeve: p('M5.5 8.5V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v4.5M5.5 15.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4.5') + both(box(3.5, 8.5, 17, 7, 1)) + c(12, 12, 1.6) + p('M6.5 12h1.7M15.8 12h1.7M10 5.8h4'),
  'gift-set': p('M14 9V4a1 1 0 0 1 1-1h5.5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H15') + p('M18.5 3v18') + both('M2.5 10H12v8.5a2.5 2.5 0 0 1-2.5 2.5H5a2.5 2.5 0 0 1-2.5-2.5z') + p('M12 12.5h1a2.2 2.2 0 0 1 0 4.7H12') + p('M5.5 7.5c-1-1.3 1-2 0-3.5M9 7.5c-1-1.3 1-2 0-3.5'),
  'printed-tee': T('M8.5 3L2.5 6.5 4.5 11 7 10v11h10V10l2.5 1 2-4.5-6-3.5a3.5 3.5 0 0 1-7 0z') + p('M8.5 3L2.5 6.5 4.5 11 7 10v10a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V10l2.5 1 2-4.5-6-3.5a3.5 3.5 0 0 1-7 0z') + `<path d="${star(12, 13.5, 3)}" fill="currentColor"/>`,
  laser: both('M8.5 2.5h7v4L12 10 8.5 6.5z') + p('M12 11.5v4.5') + p('M9.3 14l-1.5-1.2M14.7 14l1.5-1.2') + T('M2.5 17h19v4.5h-19z') + p('M12 17l-1.5 1.5M12 17h8.5a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V18a1 1 0 0 1 1-1H12') + p('M5.5 19.3h4'),
  'search-rank': T(round(10.5, 10.5, 7.5)) + c(10.5, 10.5, 7.5) + p('M16 16l5.5 5.5') + p('M7.3 13.5v-2M10.5 13.5V9.5M13.7 13.5V7')
};
