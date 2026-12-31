/* ================= VIDEO LOOKS: ONE LIST FOR EVERY VIDEO (pure) =================
   A video look = how slides are laid out, how they arrive, how pictures and words move, and the colours. It holds no words
   of yours and no pictures. One list serves Video templates, Video maker, Make a post and Design → Da Vinci (A video):
     the ready looks (videotemplates.js VT_TEMPLATES) and the ones you kept with thumbs up (cfg.davinci.videos).
   makeVideoLooks() = Da Vinci's three: another layout, another kind of change and other colours each time.
   Rules only, no AI. No DOM. Tested in tests/videolooks.test.ts. */
import { VT_TEMPLATES, templateOf, newProject, normalizeProject, applyVtTemplate, fillSlides } from './videotemplates';
import { applyAdTemplate, addSampleTemplates } from './adtemplates';
import { VIDEO_LAYOUTS, SLIDE_ANIMS, STYLE_LIST } from './maker';
import { depthOr } from './servicesource';
import { partsOf } from './taste';
import { ownVideoLooks } from './videoown';

const T = (en, ar) => ({ en, ar }), QUOTE = T('Request a quote', 'اطلب عرض سعر');
const pick = (l, rng) => l[Math.floor(rng() * l.length) % l.length];
/** Kept looks first, then the ready ones. */
const same = (a, b) => ['layout', 'anim', 'motion', 'textAnim', 'style'].every((k) => a.set[k] === b.set[k]);
const ready = (cfg) => { const own = ownVideoLooks(cfg); return VT_TEMPLATES.filter((t) => !own.some((o) => same(o, t))); }; // a ready look you kept shows once, under the kept ones
export const videoLooks = (cfg) => [...ownVideoLooks(cfg), ...ready(cfg)];
export const videoLook = (cfg, id) => [...ownVideoLooks(cfg), ...VT_TEMPLATES].find((t) => t.id === id) || null;
/** For a list in the studio: [{ group, list: [[id, name]] }]. */
export function lookGroups(cfg) {
  const own = ownVideoLooks(cfg).map((t) => [t.id, t.name]); return [...(own.length ? [{ group: 'Kept with Da Vinci', list: own }] : []), { group: 'Ready looks', list: ready(cfg).map((t) => [t.id, t.name]) }];
}
/** @param {any} v @param {any} look @param {{ pics?: string[] }} [o] Puts a look on any video (maker.js settings). Its words, pictures, size, music and own times stay.
    pics: more pictures of the same subject, for looks that show two on a slide. Without a second picture the slide fills the screen. */
export function wearVideoLook(v, look, { pics = [] } = {}) {
  if (!v || !look) return v; const size = v.size;
  applyAdTemplate(v, look); v.size = size; v.ad.template = 'vl:' + look.id; v.textX = look.set.textX || 'auto'; v.textY = look.set.textY || 'auto';
  (v.slides || []).forEach((s, i) => {
    ['layout', 'anim', 'textAnim'].forEach((k) => { s[k] = ''; }); if (s.motion !== 'aim') s.motion = '';
    if (look.pair && !s.after) { s.after = pics.length > 1 ? pics.filter((x) => x !== s.image)[i % Math.max(1, pics.filter((x) => x !== s.image).length)] || '' : ''; if (!s.after) s.layout = 'full'; }
  });
  return v;
}

/* ---------- Da Vinci's own looks ---------- */
/** How slides change, in kinds: the three never share one. */
const CHANGES = { soft: ['fade', 'rise', 'blur', 'zoom'], move: ['slide', 'push', 'page', 'whip'], shape: ['wipe', 'diagonal', 'circle', 'blinds', 'doors'], print: ['stripes', 'logowipe'], turn: ['cube', 'flip', 'depth'], light: ['leak', 'burn', 'glitch'] };
const kindOfChange = (a) => Object.keys(CHANGES).find((k) => CHANGES[k].includes(a)) || 'soft';
const POOLS = {
  close: { layout: ['full', 'top', 'band', 'frame', 'split'], anim: ['fade', 'rise', 'zoom', 'slide', 'push', 'wipe', 'circle'], text: ['fade', 'mask', 'underline'], motion: ['kenburns', 'zoomout', 'pan'], style: ['site', 'light', 'blue'], pace: [3.5, 4, 4.5] },
  fresh: { layout: ['full', 'top', 'band', 'frame', 'split', 'stripe', 'poster', 'spotlight', 'duo', 'pip'], anim: ['slide', 'push', 'page', 'wipe', 'diagonal', 'circle', 'blinds', 'doors', 'stripes', 'logowipe', 'leak', 'blur'], text: ['kinetic', 'highlight', 'underline', 'mask', 'pop', 'cascade'], motion: ['kenburns', 'pan', 'parallax', 'shine', 'zoomout'], style: ['site', 'blue', 'night', 'light', 'yellow', 'cmyk'], pace: [2.5, 3, 3.5] },
  wild: { layout: ['full', 'stripe', 'poster', 'spotlight', 'duo', 'pip', 'split', 'band'], anim: ['whip', 'page', 'cube', 'flip', 'depth', 'glitch', 'burn', 'stripes', 'logowipe', 'blinds', 'doors', 'diagonal', 'zoomthrough'], text: ['kinetic', 'cascade', 'flip3d', 'outline', 'depth', 'highlight', 'pop'], motion: ['parallax', 'pan', 'kenburns', 'shine'], style: ['yellow', 'cmyk', 'night', 'blue', 'light'], pace: [2, 2.5, 3] },
};
const known = (l) => new Set(l.map((x) => x[0])), LAYS = known(VIDEO_LAYOUTS), ANIMS = known(SLIDE_ANIMS), LOGOS = ['grow', 'wipe', 'stripes', 'drop'], PAIRS = ['duo', 'pip'];
const ENDS = [T('Let’s make it happen', 'لنصنعها معاً'), T('What are we making next?', 'ماذا نصنع معاً؟'), T('Let’s talk about your project', 'لنتحدث عن مشروعك')];
addSampleTemplates(ENDS.map((title) => ({ set: { outro: { title, line: QUOTE } }, ad: {} }))); // they change with the look, like every ready look's words
const LAY_NAME = { full: 'Full picture', band: 'Colour band', split: 'Side by side', frame: 'Framed picture', stripe: 'Slanted panel', poster: 'Poster', spotlight: 'Spotlight', duo: 'Two pictures', pip: 'Picture in picture' };
const CHANGE_NAME = { fade: 'soft fade', rise: 'rising', blur: 'blur', zoom: 'slow zoom', slide: 'sliding', push: 'pushing', page: 'page turn', whip: 'fast swipe', wipe: 'colour wipe', diagonal: 'slanted wipe', circle: 'circle opening', blinds: 'blinds', doors: 'doors', stripes: 'CMYK stripes', logowipe: 'logo stripes', cube: '3D cube', flip: '3D flip', depth: 'falling back', zoomthrough: 'zoom through', glitch: 'glitch', leak: 'warm light', burn: 'film burn' };
const styleName = (id) => ((STYLE_LIST.find((s) => s[0] === id) || [])[1] || id).replace(/^Website colours$/, 'your website colours');
export const lookSay = (t) => [CHANGE_NAME[t.set.anim] ? 'changes with ' + CHANGE_NAME[t.set.anim] : '', styleName(t.set.style)].filter(Boolean).join(' · ').replace(/^./, (c) => c.toUpperCase());
/** The ingredients, for thumbs down (taste.js). */
export const videoParts = (t) => partsOf({ video: t });
const sigOf = (t) => 'video:' + videoParts(t).join('|');

function drawOne(level, rng) {
  const P = POOLS[level] || POOLS.fresh, layout = pick(P.layout.filter((x) => LAYS.has(x)), rng), anim = pick(P.anim.filter((x) => ANIMS.has(x)), rng), textAnim = pick(P.text, rng), middle = layout === 'full' && ['outline', 'depth', 'flip3d'].includes(textAnim);
  return { id: '', name: LAY_NAME[layout] + ', ' + CHANGE_NAME[anim], hint: '', scope: 'general', ...(PAIRS.includes(layout) ? { pair: true } : {}),
    set: { layout, anim, motion: pick(P.motion, rng), textAnim, style: pick(P.style, rng), logoAnim: pick(LOGOS, rng), logoSpot: layout === 'spotlight' ? 'tc' : pick(['tr', 'tl'], rng), perSlide: pick(P.pace, rng), showText: true, ...(middle ? { textX: 'center', textY: 'middle' } : {}),
      intro: { on: true, seconds: 2 }, outro: { on: true, seconds: 3.5, title: pick(ENDS, rng), line: QUOTE } }, ad: {} };
}
/**
 * n video looks: from Fresh on one of them is a ready one, and one you kept takes a place while there are any not shown yet.
 * No two share a layout, a kind of change or (while there is a choice) the colours.
 * @param {any} cfg @param {{ level: string, n?: number, rng?: () => number, seen?: Set<string>, have?: any[], ok?: (kind: string, parts: string[]) => boolean }} o
 * @returns {any[]} [{ name, say, by, video: look }]
 */
export function makeVideoLooks(cfg, { level, n = 3, rng = Math.random, seen = new Set(), have = [], ok = () => true }) {
  const out = [], all = () => [...have, ...out].map((d) => d.video.set);
  const clash = (t, soft) => all().some((s) => s.layout === t.set.layout || kindOfChange(s.anim) === kindOfChange(t.set.anim) || (!soft && s.style === t.set.style));
  const take = (t, say, by = 'rules') => { seen.add(sigOf(t)); out.push({ name: t.name, say, by, video: t }); };
  const from = (list, say) => { const l = list.filter((t) => !seen.has(sigOf(t)) && !clash(t, true) && ok('video', videoParts(t))); if (l.length) { const t = pick(l, rng); take(t, say(t), t.by); } };
  if (n > 1 && !have.length) {
    from(ownVideoLooks(cfg), () => 'One you kept'); const mine = out.length;
    if (level !== 'close' && n - mine > 1) from(VT_TEMPLATES.filter((t) => LAY_NAME[t.set.layout] && t.set.textAnim !== 'none'), (t) => 'Ready look · ' + t.hint);
  }
  for (let i = 0; i < 400 && out.length < n; i++) { const t = drawOne(level, rng); if (seen.has(sigOf(t)) || clash(t, i > 150) || !ok('video', videoParts(t))) continue; take(t, lookSay(t)); }
  return out;
}

/** A Video templates video in this look, about a service or a Library folder ('' = all your services). keepId: the look is in the
    list, so the video only names it; without it the look travels with this copy (previews). */
export function videoFromLook(cfg, look, { category = '', lang = 'en', keepId = false } = {}) {
  if (!category) { const p = newProject(cfg, { template: keepId ? look.id : 'showcase', lang }); if (keepId) return p; p.tpl = look; applyVtTemplate(p, look.id, { replaceWords: true, cfg }); return fillSlides(cfg, p, { all: true }); }
  const p = normalizeProject({ ...newProject(cfg, { lang }), template: look.id, scope: 'one', one: category, depth: depthOr(cfg, category, '1', 'self') });
  if (!keepId) p.tpl = look; applyVtTemplate(p, look.id, { replaceWords: true, cfg }); return fillSlides(cfg, p, { all: true });
}
export { templateOf };
