/* ================= MOTION LEVELS =================
   Design → Motion → Motion level, and Pages → a page → Motion level on this page (a page theme can set it too).
   One choice says how much the site moves:
     Static     nothing animates in or out; words and pictures are there at once (the same as a visitor whose device
                asks for less motion: those visitors always get Static)
     Subtle     short, quiet entrances (fades), no exits, faster picture reveals
     Standard   every setting as chosen (the default)
     Cinematic  slower, fuller entrances; sections and pictures with no entrance get one
   Hovers, carousels, slide timing and flows keep their own settings (Static stops their entrances only through
   reduced motion, as the site already does). The site never makes content wait: any part still hidden a short while
   after its section is on screen is shown (motion.maxWait seconds, motionlevelsite.js).
   Pure: no DOM. Tested in tests/motionlevel.test.ts. */

export const MOTION_LEVELS = [
  ['', 'Standard (every setting as chosen)'],
  ['static', 'Static: nothing animates, everything shows at once'],
  ['subtle', 'Subtle: short, quiet fades'],
  ['standard', 'Standard: every setting as chosen'],
  ['cinematic', 'Cinematic: slower, fuller entrances'],
];
export const PAGE_MOTION_LEVELS = [['', 'Same as the site'], ...MOTION_LEVELS.slice(1)];
const KNOWN = new Set(['static', 'subtle', 'standard', 'cinematic']);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** The level in use for a page: the page's own, else the site's, else standard. */
export function levelFor(cfg, page) {
  const own = page && KNOWN.has(page.motionLevel) ? page.motionLevel : '';
  const site = cfg && cfg.motion && KNOWN.has(cfg.motion.level) ? cfg.motion.level : '';
  return own || site || 'standard';
}
/** Where the level comes from: 'page', 'site' or '' (nothing chosen). */
export const levelFrom = (cfg, page) => (page && KNOWN.has(page.motionLevel) ? 'page' : cfg && cfg.motion && KNOWN.has(cfg.motion.level) ? 'site' : '');

/** Seconds a hidden part may wait before it is shown anyway (0.5–6, default 1.5). */
export function maxWait(cfg) {
  const v = +(cfg && cfg.motion && cfg.motion.maxWait);
  return v > 0 ? Math.max(0.5, Math.min(6, v)) : 1.5;
}

/* Entrances too big for Subtle become a fade; picture reveals keep their shape, only quicker. */
const BIG_IN = new Set(['tilt', 'skew', 'iris', 'curtain', 'wipe', 'zoom', 'blur', 'scale', 'slideLeft', 'slideRight', 'stagger']);
const DUR = { subtle: 0.6, cinematic: 1.35 };
const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);

/** A section's anim / imgfx for a level (a copy; the section is not changed). */
function secFor(sec, level) {
  if (!isObj(sec)) return sec;
  const s = { ...sec };
  if (level === 'static') {
    s.anim = { ...(isObj(sec.anim) ? sec.anim : {}), in: 'none', out: 'none' };
    s.imgfx = { ...(isObj(sec.imgfx) ? sec.imgfx : {}), reveal: 'none' };
    s.headIn = s.headIn ? 'keep' : s.headIn;
    return s;
  }
  if (isObj(sec.anim)) {
    const a = { ...sec.anim };
    if (level === 'subtle') { if (BIG_IN.has(a.in)) a.in = 'fade'; if (a.out) a.out = 'none'; }
    if (a.duration !== '' && a.duration != null && DUR[level]) a.duration = +(num(a.duration, 1) * DUR[level]).toFixed(2);
    s.anim = a;
  }
  if (isObj(sec.imgfx) && sec.imgfx.duration !== '' && sec.imgfx.duration != null && DUR[level]) s.imgfx = { ...sec.imgfx, duration: +(num(sec.imgfx.duration, 1) * DUR[level]).toFixed(2) };
  return s;
}

/**
 * The settings with the level applied to the motion settings and to the given page's sections. A new object;
 * cfg and page are not changed. Standard gives cfg back as it is.
 * @returns {{ cfg: object, page: object, level: string }}
 */
export function applyLevel(cfg, page) {
  const level = levelFor(cfg, page);
  if (level === 'standard' || !isObj(cfg)) return { cfg, page, level };
  const M = isObj(cfg.motion) ? cfg.motion : {};
  const sfx = { ...(isObj(M.sectionFx) ? M.sectionFx : {}) }, ifx = { ...(isObj(M.imageFx) ? M.imageFx : {}) }, deco = { ...(isObj(M.deco) ? M.deco : {}) };
  const motion = { ...M };
  if (level === 'static') {
    sfx.in = 'none'; sfx.out = 'none'; ifx.reveal = 'none'; deco.headIn = ''; deco.iconAnim = 'none';
    motion.textIn = 'none'; motion.titleReveal = 'none'; motion.scrollReveal = false; motion.kenBurns = false; motion.parallax = 0;
  } else if (level === 'subtle') {
    if (BIG_IN.has(sfx.in)) sfx.in = 'fade';
    sfx.out = 'none';
    sfx.duration = +(num(sfx.duration, 1) * DUR.subtle).toFixed(2);
    ifx.duration = +(num(ifx.duration, 1) * DUR.subtle).toFixed(2);
    motion.textIn = 'none';
  } else if (level === 'cinematic') {
    if (!sfx.in || sfx.in === 'none') sfx.in = 'rise';
    if (!ifx.reveal || ifx.reveal === 'none') ifx.reveal = 'wipe';
    sfx.duration = +(num(sfx.duration, 1) * DUR.cinematic).toFixed(2);
    ifx.duration = +(num(ifx.duration, 1) * DUR.cinematic).toFixed(2);
  }
  motion.sectionFx = sfx; motion.imageFx = ifx; motion.deco = deco;
  const out = { ...cfg, motion };
  const pg = isObj(page) ? { ...page, sections: (page.sections || []).map((s) => secFor(s, level)) } : page;
  return { cfg: out, page: pg, level };
}

/** Is the site to behave as for reduced motion (Static, or the visitor's device asks for less motion)? */
export const staticNow = (level, deviceReduce) => level === 'static' || !!deviceReduce;
