/* ================= READY PARTS THAT FIT THE SITE =================
   Ready sections (blocks.js) are the same for every site. This file makes a new one fit the site it goes on:
   - "Request a quote" buttons are made for the pop-up `md-quote`. A site without that pop-up gets its own quote place
     instead (quotePlace): the page chosen in Solution finder, else the first pop-up or page with a form.
   - Parts about services (FROM_TREE) take their words, pictures and links from the services tree.
   mendQuotes also runs on the whole site when it loads (data.js normalize), and core.js runAction asks quotePlace once
   more when a button is pressed, so a button made before never does nothing.
   Pure: no DOM. Tested in tests/templatefit.test.ts. */
import { quotePage } from './needs';
import { formPlaces } from './ctaquick';
import { topCategories, childCategories } from './libcats';
import { coverOf, serviceAction } from './servicesfill';

export const QUOTE_POPUP = 'md-quote';
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T2 = (en, ar) => ({ en, ar });

/** Where "Request a quote" goes on this site when it has no `md-quote` pop-up: an action, or null (it has the pop-up, or no form at all). */
export function quotePlace(cfg) {
  if (!cfg || (cfg.modals || []).some((m) => m && m.id === QUOTE_POPUP)) return null;
  const page = quotePage(cfg); if (page) return { type: 'page', target: page };
  const p = formPlaces(cfg)[0]; if (!p) return null;
  return { type: p.type, target: p.target, ...(p.section ? { section: p.section } : {}) };
}
/** Sends every dead "Request a quote" button inside `root` to the site's quote place, in place. Returns how many. */
export function mendQuotes(cfg, root) {
  const to = quotePlace(cfg); if (!to) return 0;
  let n = 0;
  const walk = (o) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!isObj(o)) return;
    if (o.type === 'modal' && o.target === QUOTE_POPUP) { delete o.section; Object.assign(o, to); n++; return; }
    Object.values(o).forEach(walk);
  };
  walk(root); return n;
}

/* ---------- parts about services ---------- */
const live = (list) => list.filter((c) => c && !c.off && !c.hidden);
const companies = (cfg) => live(topCategories(cfg).filter((c) => c.kind === 'service'));
const explore = (cfg, c) => { const { action } = serviceAction(cfg, c); return { label: action.type === 'none' ? '' : T2('Explore', 'استكشف'), action }; };
const pic = (cfg, c) => coverOf(cfg, c) || '';
const tab = (cfg, c, kicker) => ({ title: c.label || c.id, kicker, icon: c.icon || '', subtitle: '', text: c.text || '', bullets: [], media: pic(cfg, c), button: explore(cfg, c) });
/* the groups under a company, or the company itself when nothing is under it */
const under = (cfg, c, n) => { const k = live(childCategories(cfg, c.id)); return (k.length ? k : [c]).slice(0, n); };
const listed = (sec) => { sec.source = 'tree'; sec.category = ''; sec.levels = 2; sec.groups = []; };
const SIZES = ['s', 's', 'w', 't', 's', 's', 'w', 's'];

/** Template id → what the services tree puts in it. cos = the companies (main service categories) shown on the site. */
export const FROM_TREE = {
  'services-columns': (cfg, sec) => listed(sec),
  'services-cards': (cfg, sec) => listed(sec),
  'services-tiles': (cfg, sec) => listed(sec),
  'services-honeycomb': (cfg, sec) => listed(sec),
  'services-folders': (cfg, sec) => listed(sec),
  'division-intro': (cfg, sec, [co]) => {
    Object.assign(sec, { title: co.label || co.id, text: co.text || sec.text, media: pic(cfg, co), button: explore(cfg, co) });
    sec.items = under(cfg, co, 6).map((c) => ({ title: c.label || c.id, text: '', action: serviceAction(cfg, c).action, icon: c.icon || '' }));
  },
  'tabs-services': (cfg, sec, [co]) => { sec.eyebrow = co.label || ''; sec.items = under(cfg, co, 5).map((c) => tab(cfg, c, '')); },
  'tabs-cards': (cfg, sec, cos) => { const co = cos[1] || cos[0]; sec.eyebrow = co.label || ''; sec.items = under(cfg, co, 4).map((c) => tab(cfg, c, '')); },
  'bento-services': (cfg, sec, cos) => {
    const colour = ['#0072BC', '#FFCB08', '#ED0677'], blank = { media: '', icon: '', kicker: '', text: '', color: '', fg: '' };
    const groups = cos.flatMap((co) => under(cfg, co, 4)).filter((c) => !cos.includes(c));
    sec.items = [...cos.slice(0, 2).map((co, i) => ({ ...blank, size: i ? 'w' : 'l', title: co.label || co.id, text: co.text || '', action: serviceAction(cfg, co).action, color: colour[i], fg: i ? '#111111' : '' })),
      ...groups.slice(0, 8).map((c, i) => ({ ...blank, size: SIZES[i], title: c.label || c.id, icon: c.icon || '', action: serviceAction(cfg, c).action, color: SIZES[i] === 'w' && i < 4 ? colour[2] : '' }))];
  },
};

/**
 * A fresh section from a template, made to fit the site. Changes and returns the section.
 * With no services tree the parts about services keep their sample words, without links.
 */
export function fitTemplate(cfg, sec, tid) {
  if (!cfg || !sec) return sec;
  const cos = companies(cfg);
  if (FROM_TREE[tid] && cos.length) FROM_TREE[tid](cfg, sec, cos);
  mendQuotes(cfg, sec);
  return sec;
}
