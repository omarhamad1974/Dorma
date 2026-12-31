/* ================= STUDIO › READY PAGES =================
   ＋ New page → Ready pages: pick a standard page (Questions and answers, Team, Our work…), then the look it wears:
   the site's own, or one of the seven site styles. The rules are in readypages.js. */
import { h, uid, plain } from './core';
import { Admin, makePage, openPanel, toast, touch } from './admin';
import { Store } from './store';
import { SECTION_BLANK } from './data';
import { sectionFromTemplate } from './blocks';
import { pageId } from './pageplan';
import { applyPageTheme } from './pagethemes';
import { STYLES } from './stylekit';
import { READY_GROUPS, READY_PAGES, buildReadyPage, readyToFill } from './readypages';

void makePage; // (kept so the panel and the starters stay in one import cycle order)
const H = {
  make: (tid) => sectionFromTemplate(tid),
  hero: (w) => ({ id: uid('s'), type: 'hero', ...SECTION_BLANK.hero(), height: 'compact', ...w }),
  pageId,
};
/** Makes a ready page in the draft and opens it. */
export function makeReady(recipeId, styleId = '') {
  if (Admin.hist) Admin.hist.commit();
  const page = buildReadyPage(Store.draft, recipeId, styleId, H); if (!page) return null;
  if (styleId) applyPageTheme(page, styleId);
  Admin.sel.pages = page.id; touch({ theme: !!styleId }); openPanel('pages');
  const todo = readyToFill(page);
  toast('New page made, not in the menu yet.' + (todo ? ' Next: ' + todo : '') + ' Undo takes it back.');
  return page;
}
/** The tiles of ready pages and, under them, the looks to pick from. close() shuts the New page window. */
export function readyTiles(close) {
  const looks = h('div', { class: 'np-style', hidden: true });
  const choose = (r) => {
    looks.hidden = false;
    looks.replaceChildren(h('b', { text: plain(r.label) + ': which look?' }), h('small', { class: 'hint', text: 'The page can be moved to another look later (Pages → the page → Page theme).' }),
      h('div', { class: 'pp-tiles' },
        h('button', { type: 'button', class: 'pp-tile', onclick: () => { close(); makeReady(r.id, ''); } }, h('b', { text: 'The site’s own look' }), h('small', { text: 'The ordinary opening and contact form.' })),
        ...STYLES.map((st) => h('button', { type: 'button', class: 'pp-tile', onclick: () => { close(); makeReady(r.id, st.id); } }, h('b', { text: st.label }), h('small', { text: st.best })))));
    looks.scrollIntoView && looks.scrollIntoView({ block: 'nearest' });
  };
  return h('div', { class: 'np-starters' },
    h('p', { class: 'hint', text: 'Standard pages with the parts they need. Real people, logos, quotes and files are left for you to add: nothing is invented, and the page starts out of the menu.' }),
    ...READY_GROUPS.map(([g, name]) => h('div', { class: 'np-style' }, h('b', { text: name }),
      h('div', { class: 'pp-tiles' }, ...READY_PAGES.filter((r) => r.group === g).map((r) => h('button', { type: 'button', class: 'pp-tile', onclick: () => choose(r) }, h('b', { text: r.label }), h('small', { text: r.say })))))),
    looks);
}
