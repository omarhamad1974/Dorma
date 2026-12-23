/* Palette from a photo or logo (Design → Whole look → Palettes). The picture's main colours are found in the browser
   (photopalettepanel.js draws it small on a canvas and hands the pixels here), then turned into ready palettes for dark
   AND light mode in the same shape as palettes.js, so they show, check, apply and save like every other palette.
   Every palette made here is fixed until it passes the same reading checks as the ready-made ones. Pure: no DOM. */
import { hexOk, hexOf, hslOf, hexFromHsl, contrast, colourWords, paletteChecks } from './palettes';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The main colours of a picture. pixels: RGBA bytes (canvas getImageData().data). Transparent pixels are skipped,
    near-identical colours are merged. Returns up to `max` colours, most used first: { hex, share (0-1), words }. */
export function mainColours(pixels, { max = 6, step = 1 } = {}) {
  const buckets = new Map(); let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4 * step) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2], key = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4);
    let bk = buckets.get(key); if (!bk) buckets.set(key, bk = [0, 0, 0, 0]);
    bk[0] += r; bk[1] += g; bk[2] += b; bk[3]++; total++;
  }
  if (!total) return [];
  const list = [...buckets.values()].map(([r, g, b, n]) => ({ rgb: [r / n, g / n, b / n], n })).sort((a, b) => b.n - a.n);
  const near = (a, b) => { const d = a.map((v, i) => v - b[i]); return Math.sqrt(2 * d[0] ** 2 + 4 * d[1] ** 2 + 3 * d[2] ** 2) < 75; };
  const picked = [];
  list.forEach(c => { const p = picked.find(x => near(x.rgb, c.rgb)); if (p) { p.n += c.n; } else picked.push({ rgb: c.rgb, n: c.n }); });
  return picked.sort((a, b) => b.n - a.n).slice(0, max).map(c => { const hex = hexOf(c.rgb); return { hex, share: Math.round(c.n / total * 1000) / 1000, words: colourWords(hex) }; });
}

/** How lively a colour is (strong and neither too dark nor too light): what makes a good pop colour. */
export function vivid(hex) { const [, s, l] = hslOf(hex); return s / 100 * (1 - Math.abs(l - 52) / 52); }

/** Make a colour light or dark enough to stand out on a page: moves its lightness step by step, keeping its hue. */
export function fitTo(hex, page, min = 4.5) {
  const [h, s, l0] = hslOf(hex), up = contrast('#ffffff', page) < contrast('#000000', page) ? false : true;
  let l = l0, out = hexFromHsl(h, s, l);
  for (let i = 0; i < 60 && contrast(out, page) < min; i++) { l = clamp(l + (up ? 1.5 : -1.5), 0, 100); out = hexFromHsl(h, s, l); }
  return out;
}

/** One palette (dark + light) from a tint colour (gives the page, sections, panels and titles their hue) and a pop colour. */
export function paletteFrom(tint, pop, { id = 'photo', name = 'From your picture', note = '', calm = false } = {}) {
  const [th, ts0] = hslOf(hexOk(tint) ? tint : '#404040'), ts = calm ? Math.min(ts0, 12) : Math.min(ts0, 48);
  const popHex = hexOk(pop) ? pop : '#ffc93c', [ph, ps, pl] = hslOf(popHex);
  const darkPage = hexFromHsl(th, ts * 0.7, 6), lightPage = hexFromHsl(th, ts * 0.55, 97);
  // a dark pop on a dark page (or a pale one on white) keeps its hue but moves lightness until it reads
  const darkPop = fitTo(hexFromHsl(ph, Math.max(ps, 55), clamp(pl, 50, 72)), darkPage, 4.5);
  const lightPop = fitTo(hexFromHsl(ph, Math.max(ps, 55), clamp(pl, 28, 45)), lightPage, 4.5);
  const dark = { page: darkPage, section: hexFromHsl(th, ts * 0.7, 11), sectionAlpha: 0.55, panel: hexFromHsl(th, ts * 0.7, 13),
    header: darkPage, headerAlpha: 0.88, title: hexFromHsl(th, Math.min(ts, 30), 98), text: hexFromHsl(th, Math.min(ts, 22), 93), pop: darkPop };
  const light = { page: lightPage, section: hexFromHsl(th, ts * 0.6, 93), sectionAlpha: 1, panel: '#ffffff', header: '#ffffff',
    title: hexFromHsl(th, Math.min(Math.max(ts0, 30), 70), 18), text: hexFromHsl(th, Math.min(ts, 25), 11), pop: lightPop };
  return fixReading({ id, name, group: 'photo', note, photo: true, safe: false, dark, light });
}

/** Nudge text and titles until every check passes (text, titles and the pop colour 4.5 to 1), as tests ask of palettes. */
export function fixReading(p) {
  [['dark', false], ['light', true]].forEach(([m, light]) => {
    const M = p[m];
    for (let i = 0; i < 30; i++) {
      const bad = paletteChecks(M, { light }).filter(c => c.ratio < 4.5);
      if (!bad.length) break;
      bad.forEach(c => {
        if (c.id === 'title') M.title = fitTo(M.title, M.page, 7);
        else if (c.id.startsWith('text')) { const [h, s, l] = hslOf(M.text); M.text = hexFromHsl(h, s, clamp(l + (light ? -4 : 3), 0, 100)); }
        else M.pop = fitTo(M.pop, c.id === 'popPanel' ? M.panel : M.page, 4.6);
      });
    }
  });
  return p;
}

/** Ready palettes from a picture's main colours: up to three, each different, with a note in words saying where its
    colours came from. Logos on white: the white is skipped as a tint when the logo has real colours. */
export function palettesFromColours(colours, { label = 'your picture' } = {}) {
  const cs = (colours || []).filter(c => c && hexOk(c.hex));
  if (!cs.length) return [];
  const coloured = cs.filter(c => { const [, s, l] = hslOf(c.hex); return s >= 22 && l >= 12 && l <= 88; });
  const byVivid = [...coloured].sort((a, b) => vivid(b.hex) * Math.sqrt(b.share) - vivid(a.hex) * Math.sqrt(a.share));
  const tint = coloured[0] || cs[0], pop = byVivid[0] || cs[0];
  const otherPop = byVivid.find(c => Math.abs(hueGap(c.hex, pop.hex)) > 40) || null;
  const out = [];
  const add = (t, p, name, note, extra = {}) => {
    const pal = paletteFrom(t.hex, p.hex, { id: 'photo-' + (out.length + 1), name, note, ...extra });
    if (!out.some(x => x.dark.pop === pal.dark.pop && x.dark.page === pal.dark.page)) out.push(pal);
  };
  add(tint, pop, 'Main colours', `The page takes the ${tint.words} from ${label}; the pop colour is its ${pop.words}.`);
  if (otherPop) add(tint, otherPop, 'Second pop colour', `The same ${tint.words} page with ${label}'s ${otherPop.words} as the pop colour.`);
  add(tint, pop, 'Calm and neutral', `Soft greys with only a hint of ${tint.words}, so ${label}'s ${pop.words} does all the talking.`, { calm: true });
  return out;
}
function hueGap(a, b) { const d = Math.abs(hslOf(a)[0] - hslOf(b)[0]) % 360; return d > 180 ? 360 - d : d; }
