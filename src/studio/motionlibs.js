/* ================= EXTRA MOTION AND GALLERY LIBRARIES · RULES =================
   Pure, DOM-free rules for the free libraries added in PR "animation and gallery libraries", so tests can import them:
   - Smooth scrolling (Lenis): Design → Motion → Smooth scrolling (cfg.motion.smooth, smoothPhones).
   - Paragraphs arrive line by line or word by word (GSAP SplitText): Design → Motion → Titles (cfg.motion.textIn).
   - Moving shapes (GSAP MorphSVG) and a line that draws itself as you scroll (GSAP DrawSVG): Design → Spacing and layout
     → Moving shapes and lines (cfg.theme.sections.shape…, line…), and per section under More options.
   - 3D slider (Swiper): section type slider3d.
   - Full-screen photo viewer with pinch to zoom (PhotoSwipe): Design → Pictures → Enlarged photos (cfg.motion.viewer).
   - Animations from LottieFiles (lottie-web): Library kind "lottie" (.json) and section type lottie.
   - 3D hero (OGL): section type hero3d.
   Heavy libraries load only on pages that use them (see the *site.js files). */

const clamp = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const pick = (v, list, d) => (list.includes(String(v ?? '')) ? String(v) : d);

/* ---------- smooth scrolling ---------- */
export const SMOOTH_FEELS = [['off', 'Off (the browser’s own scrolling)'], ['soft', 'Soft'], ['medium', 'Medium'], ['strong', 'Strong (glides longest)']];
const LERP = { soft: 0.14, medium: 0.1, strong: 0.065 };
/** Lenis settings for this site, or null when smooth scrolling is off (or not wanted on this screen / for this visitor). */
export function smoothOptions(cfg, { phone = false, reduce = false } = {}) {
  const M = (cfg && cfg.motion) || {};
  const feel = pick(M.smooth, ['off', 'soft', 'medium', 'strong'], 'off');
  if (feel === 'off' || reduce) return null;
  if (phone && !M.smoothPhones) return null;
  return { lerp: LERP[feel], wheelMultiplier: clamp(M.smoothWheel, 0.4, 2, 1), smoothWheel: true, syncTouch: !!(phone && M.smoothPhones), anchors: true };
}

/* ---------- paragraphs arriving (SplitText) ---------- */
export const TEXT_IN = [['none', 'All at once (with the section)'], ['lines', 'Line by line'], ['words', 'Word by word']];
/** How paragraphs arrive in this language. Arabic never splits letters, so it is lines or words. */
export function textInMode(cfg) { return pick(((cfg && cfg.motion) || {}).textIn, ['none', 'lines', 'words'], 'none'); }

/* ---------- moving shapes (MorphSVG) and drawing lines (DrawSVG) ---------- */
export const SHAPE_KINDS = [['none', 'None'], ['blob', 'Soft blob that keeps changing'], ['cmyk', 'Three CMYK blobs'], ['geo', 'Circle, square and triangle turning into each other'], ['drop', 'Ink drop']];
export const LINE_KINDS = [['none', 'None'], ['wave', 'Wave'], ['loop', 'Loops'], ['zigzag', 'Zigzag'], ['cmyk', 'Three CMYK lines']];
export const SHAPE_SIDES = [['end', 'End side (right in English, left in Arabic)'], ['start', 'Start side'], ['center', 'Centre, behind the words']];
export const SHAPE_DEFAULTS = { shape: 'none', shapeSide: 'end', shapeSize: 420, shapeColor: '', shapeAlpha: 0.22, shapeSpeed: 1, line: 'none', lineSide: 'start', lineColor: '', lineWidth: 3 };
export const CMYK = ['#00aeef', '#ec008c', '#ffd400'];

/* Shapes on a 200 × 200 box, each made of the same kind of curves so they turn into each other smoothly. */
export const SHAPE_PATHS = {
  blob: [
    'M100 18C142 18 182 50 182 98C182 146 146 182 100 182C54 182 18 150 18 102C18 54 58 18 100 18Z',
    'M108 22C152 30 178 62 172 108C166 154 128 178 88 174C44 170 22 136 26 92C30 48 64 14 108 22Z',
    'M96 26C140 14 186 46 178 96C170 146 140 186 94 178C48 170 14 140 24 94C34 48 52 38 96 26Z',
    'M102 14C150 22 176 70 170 112C164 154 120 186 80 172C40 158 20 120 30 80C40 40 54 6 102 14Z'
  ],
  geo: [
    'M100 20C144 20 180 56 180 100C180 144 144 180 100 180C56 180 20 144 20 100C20 56 56 20 100 20Z',
    'M30 30C76 30 124 30 170 30C170 76 170 124 170 170C124 170 76 170 30 170C30 124 30 76 30 30Z',
    'M100 22C100 22 100 22 100 22C128 72 156 122 184 172C128 172 72 172 16 172C44 122 72 72 100 22Z'
  ],
  drop: [
    'M100 16C100 16 162 86 162 124C162 158 134 184 100 184C66 184 38 158 38 124C38 86 100 16 100 16Z',
    'M100 30C130 30 170 70 170 112C170 152 138 180 100 180C62 180 30 152 30 112C30 70 70 30 100 30Z'
  ]
};
SHAPE_PATHS.cmyk = SHAPE_PATHS.blob;

/** A section's shapes and line: its own settings where set, else the site default (Design → Spacing and layout). */
export function shapesFor(cfg, sec = {}) {
  const G = { ...SHAPE_DEFAULTS, ...(((cfg && cfg.theme) || {}).sections || {}) }, s = sec || {};
  const own = (k) => (s[k] !== '' && s[k] != null ? s[k] : G[k]);
  return {
    shape: pick(own('shape'), SHAPE_KINDS.map((x) => x[0]), 'none'),
    side: pick(own('shapeSide'), ['start', 'end', 'center'], 'end'),
    size: clamp(own('shapeSize'), 80, 1200, 420),
    color: own('shapeColor') || '',
    alpha: clamp(own('shapeAlpha'), 0.02, 1, 0.22),
    speed: clamp(own('shapeSpeed'), 0.2, 4, 1),
    line: pick(own('line'), LINE_KINDS.map((x) => x[0]), 'none'),
    lineSide: pick(own('lineSide'), ['start', 'end', 'center'], 'start'),
    lineColor: own('lineColor') || '',
    lineWidth: clamp(own('lineWidth'), 1, 16, 3)
  };
}
/** The side in screen terms: start/end follow the reading direction. */
export function screenSide(side, rtl) { return side === 'center' ? 'center' : (side === 'end') !== !!rtl ? 'right' : 'left'; }

/** A tall line for the side of a section, on a 40 × height box (drawn downwards, one bend every 100 px or so). */
export function linePath(kind, offset = 0, height = 1000) {
  const x = 20 + offset, H = Math.max(100, +height || 1000), n = Math.max(2, Math.round(H / 100)), step = H / n, a = 14, r = (v) => Math.round(v * 10) / 10;
  if (kind === 'zigzag') { const pts = []; for (let i = 0; i <= n; i++) pts.push((i ? 'L' : 'M') + r(i % 2 ? x + a : x - a) + ' ' + r(i * step)); return pts.join(''); }
  let d = 'M' + r(x) + ' 0';
  if (kind === 'loop') { for (let i = 0; i < n; i++) { const y = i * step, k = step / 100; d += `C${r(x + 2 * a)} ${r(y + 25 * k)} ${r(x + 2 * a)} ${r(y + 65 * k)} ${r(x)} ${r(y + 60 * k)}C${r(x - 1.6 * a)} ${r(y + 55 * k)} ${r(x - a)} ${r(y + 30 * k)} ${r(x)} ${r(y + 40 * k)}C${r(x + 1.2 * a)} ${r(y + 50 * k)} ${r(x - 1.2 * a)} ${r(y + 85 * k)} ${r(x)} ${r(y + step)}`; } return d; }
  for (let i = 0; i < n; i++) { const y = i * step, s = i % 2 ? -a : a; d += `C${r(x + s * 1.3)} ${r(y + step * 0.3)} ${r(x + s * 1.3)} ${r(y + step * 0.7)} ${r(x)} ${r(y + step)}`; } return d; // wave
}

/* ---------- 3D slider (Swiper) ---------- */
export const SLIDER_EFFECTS = [['coverflow', 'Coverflow (pictures turn towards you)'], ['cards', 'Stack of cards'], ['cube', 'Turning cube'], ['flip', 'Flip'], ['creative', 'Fly in from the side'], ['fade', 'Fade'], ['slide', 'Slide (several at once)']];
export const SLIDER_SOURCES = [['pick', 'Slides I add below'], ['library', 'Pictures from Library categories (fills itself)'], ['news', 'Latest news posts']];
export const SLIDER_BLANK = { eyebrow: '', title: '', text: '', source: 'pick', categories: [], limit: 8, items: [], effect: 'coverflow', ratio: '4/3', perView: 3, auto: 4, loop: true, arrows: true, dots: true, captions: true, enlarge: true, height: 0, round: true };
/** Swiper settings for a slider section. Single-picture effects show one slide at a time. */
export function sliderOptions(sec = {}, { rtl = false, count = 0, reduce = false } = {}) {
  const effect = pick(sec.effect, SLIDER_EFFECTS.map((x) => x[0]), 'coverflow');
  const single = ['cards', 'cube', 'flip', 'fade', 'creative'].includes(effect);
  const per = clamp(sec.perView, 1, 5, 3);
  const auto = clamp(sec.auto, 0, 60, 4);
  const o = {
    effect, rtl: !!rtl, grabCursor: true, speed: reduce ? 0 : 700, watchSlidesProgress: true,
    loop: !!sec.loop && count > (single ? 1 : per + 1) && effect !== 'cards',
    centeredSlides: effect === 'coverflow' || effect === 'cards' || effect === 'creative',
    slidesPerView: single ? 1 : effect === 'coverflow' ? 'auto' : 1,
    spaceBetween: single ? 0 : 18,
    autoplay: auto && !reduce ? { delay: auto * 1000, disableOnInteraction: true, pauseOnMouseEnter: true } : false,
    keyboard: { enabled: true, onlyInViewport: true },
    a11y: { enabled: true }
  };
  if (effect === 'slide') o.breakpoints = { 700: { slidesPerView: Math.min(per, 2) }, 1024: { slidesPerView: per } };
  if (effect === 'coverflow') o.coverflowEffect = { rotate: 38, stretch: 0, depth: 160, modifier: 1, slideShadows: true };
  if (effect === 'cube') o.cubeEffect = { shadow: true, slideShadows: true, shadowOffset: 24, shadowScale: 0.9 };
  if (effect === 'cards') o.cardsEffect = { slideShadows: true, perSlideOffset: 9, perSlideRotate: 3 };
  if (effect === 'flip') o.flipEffect = { slideShadows: true };
  if (effect === 'fade') o.fadeEffect = { crossFade: true };
  if (effect === 'creative') o.creativeEffect = { prev: { shadow: true, translate: ['-120%', 0, -500], rotate: [0, 0, -12] }, next: { shadow: true, translate: ['120%', 0, -500], rotate: [0, 0, 12] } };
  return o;
}

/* ---------- full-screen photo viewer (PhotoSwipe) ---------- */
export const VIEWER_KINDS = [['zoom', 'Full-screen viewer with pinch and zoom (recommended)'], ['simple', 'Simple (one photo over the page)']];
export const VIEWER_DEFAULTS = { viewer: 'zoom', viewerBg: '#05060a', viewerAlpha: 0.94, viewerCount: true, viewerZoom: 2 };
export function viewerFor(cfg) { const M = { ...VIEWER_DEFAULTS, ...((cfg && cfg.motion) || {}) }; return { kind: pick(M.viewer, ['zoom', 'simple'], 'zoom'), bg: M.viewerBg || '#05060a', alpha: clamp(M.viewerAlpha, 0.3, 1, 0.94), count: M.viewerCount !== false, zoom: clamp(M.viewerZoom, 1, 4, 2) }; }
/** PhotoSwipe items from {src, w, h, alt, caption}. Unknown sizes get a stand-in until the picture loads. */
export function viewerItems(list) {
  return (list || []).filter((p) => p && p.src).map((p) => ({ src: p.src, width: +p.w > 0 ? +p.w : 1600, height: +p.h > 0 ? +p.h : 1200, alt: p.alt || '', caption: p.caption || '', known: +p.w > 0 && +p.h > 0, type: p.type || 'image', html: p.html }));
}

/* ---------- Lottie animations ---------- */
export const LOTTIE_PLAY = [['loop', 'Plays on a loop'], ['once', 'Plays once when seen'], ['hover', 'Plays while the pointer is on it'], ['scroll', 'Follows the scrolling']];
export const LOTTIE_BLANK = { eyebrow: '', title: '', text: '', media: '', url: '', play: 'loop', speed: 1, size: 360, phone: '', align: 'center', side: 'none', button: { label: '', action: { type: 'none', target: '' } } };
/** Is this a Lottie file (a .json made with After Effects / LottieFiles)? Pure check on the file name or link. */
export function isLottieName(name) { return /\.json(\?|#|$)/i.test(String(name || '')); }
/** Quick check that parsed JSON looks like a Lottie animation. */
export function looksLottie(j) { return !!j && typeof j === 'object' && Array.isArray(j.layers) && (+j.w > 0) && (+j.h > 0) && j.fr != null; }
export function lottieSettings(sec = {}) {
  return { play: pick(sec.play, LOTTIE_PLAY.map((x) => x[0]), 'loop'), speed: clamp(sec.speed, 0.1, 4, 1), size: clamp(sec.size, 40, 1400, 360), phone: clamp(sec.phone, 40, 1000, 0), align: pick(sec.align, ['start', 'center', 'end'], 'center'), side: pick(sec.side, ['none', 'start', 'end'], 'none') };
}

/* ---------- 3D hero (OGL) ---------- */
export const HERO3D_EFFECTS = [['wave', 'Waving print sheet'], ['tilt', 'Picture tilts with the pointer'], ['ripple', 'Ripples where the pointer moves'], ['cmyk', 'CMYK colours split with the pointer']];
export const HERO3D_BLANK = { eyebrow: '', title: 'A heading for the hero', text: '', media: '', effect: 'wave', strength: 1, speed: 1, height: 'tall', shade: 0.8, align: 'start', button: { label: '', action: { type: 'none', target: '' } }, button2: { label: '', action: { type: 'none', target: '' } } };
export function hero3dSettings(sec = {}) {
  return { effect: pick(sec.effect, HERO3D_EFFECTS.map((x) => x[0]), 'wave'), strength: clamp(sec.strength, 0, 3, 1), speed: clamp(sec.speed, 0, 3, 1), height: pick(sec.height, ['full', 'tall', 'compact'], 'tall'), shade: clamp(sec.shade, 0, 1, 0.8), align: pick(sec.align, ['start', 'center'], 'start') };
}
/** Can this browser draw the 3D hero? (Pass in what the page found out; no DOM here.) */
export function hero3dOk({ webgl = false, reduce = false, saveData = false } = {}) { return !!webgl && !reduce && !saveData; }
