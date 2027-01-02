// @ts-nocheck
/* Site care → Site check → Missing texts → Needs an update: the texts written before one of their facts changed. Rules in freshness.js.
   Services are written again here (only the old texts of the ticked ones, one AI request each); an article opens in its editor;
   a text that still states an older company number opens at its box. "Still right" takes a mark away. */
import { h } from './core';
import { Store } from './store';
import { Admin, card, goToSlot, openPanel, toast, touch } from './admin';
import { SECTION_TYPES } from './data';
import { siteTexts } from './langcheck';
import { labelOf } from './libcats';
import { WRITE_PARTS } from './svcrefs';
import { writeServices } from './svcrefsui';
import { svcStyle } from './svctextspanel';
import { numbersRight, oldNumbers, partsAgain, staleCount, stalePosts, staleServices, stillRight } from './freshness';

const U = { off: new Set() }; // services unticked by hand
const btn = (text, onclick, cls = 'btn sm', o = {}) => h('button', { type: 'button', class: cls, text, onclick, ...o });
const many = (n, one, more = one + 's') => n + ' ' + (n === 1 ? one : more);
const PART = Object.fromEntries(WRITE_PARTS.map(([k, l]) => [k, l.toLowerCase()]));
const title = (p) => { const v = p.title; return (v && typeof v === 'object' ? v.en || v.ar : v) || 'Untitled'; };
const numbers = (D) => ((D.site || {}).factsWas ? oldNumbers(D, siteTexts(D, SECTION_TYPES, { hidden: true })) : []);

export const updateCount = (D) => staleCount(D) + numbers(D).length;

export function updateView(body, redraw) {
  const D = Store.draft, svc = staleServices(D), posts = stalePosts(D), nums = numbers(D), edit = !Admin.readOnly;
  body.append(h('p', { class: 'adm-intro', text: 'When you change the name, brief or notes of a service, or a company number, the texts written before that are listed here. Only these need another look; the rest of the site stays as it is.' }));
  if (!svc.length && !posts.length && !nums.length) { body.append(h('div', { class: 'miss-done' }, h('b', { text: 'Every text is up to date.' }), h('span', { text: ' Nothing it was written from has changed since.' }))); return; }
  const right = (list) => { list.forEach(stillRight); touch(); redraw(); };
  const line = (name, why, more, ...acts) => h('div', { class: 'fr-row' }, h('div', { class: 'fr-what' }, h('b', { dir: 'auto', text: name }), h('small', { class: 'fr-why', text: [why, more].filter(Boolean).join('. ') + '.' })), h('div', { class: 'fr-do' }, ...acts));

  if (svc.length) {
    const out = h('div', { class: 'sr-run' }), picked = () => svc.filter((x) => !U.off.has(x.c.id));
    const go = btn('', () => {
      const S = svcStyle(D);
      writeServices(picked().map((x) => ({ id: x.c.id, want: partsAgain(x.c) })), out, { note: S.note, tune: S.tune, general: S.general, again: true }, redraw);
    }, 'btn primary');
    const count = () => { const n = picked().length; go.textContent = n ? 'Write ' + many(n, 'service') + ' again' : 'Nothing ticked'; go.disabled = !n || !edit; }; count();
    body.append(card('Services to check', h('p', { class: 'hint', text: 'One AI request for each, and you check the new texts before they go in.' }),
      ...svc.map(({ c, why }) => { const tick = h('input', { type: 'checkbox', 'aria-label': 'Write ' + labelOf(c) + ' again' }); tick.checked = !U.off.has(c.id); tick.disabled = !edit; tick.addEventListener('change', () => { if (tick.checked) U.off.delete(c.id); else U.off.add(c.id); count(); });
        const r = line(labelOf(c), why, 'Written before: ' + partsAgain(c).map((k) => PART[k]).join(', '), edit ? btn('Still right', () => right([c])) : null, btn('Go there', () => { openPanel('categories'); setTimeout(() => { if (Admin.revealService) Admin.revealService(c.id); }, 150); })); r.prepend(tick); return r; }),
      h('div', { class: 'ai-row' }, go, edit && svc.length > 1 ? btn('All of them are still right', () => right(svc.map((x) => x.c)), 'btn') : null), out));
  }
  if (posts.length) body.append(card('Articles to check', ...posts.map(({ p, why }) => line(title(p), why, '', edit ? btn('Still right', () => right([p])) : null, btn('Open the article', () => { Admin.sel.blog = p.id; openPanel('blog'); }))),
    edit && posts.length > 1 ? h('div', { class: 'ai-row' }, btn('All of them are still right', () => right(posts.map((x) => x.p)), 'btn')) : null));
  if (nums.length) body.append(card('Texts with an older company number', ...nums.map(({ row, label, was, now }) => line((row.where || []).join(' › '), label + (now ? ' is now ' + now : ' is now empty') + ', this text says ' + was, '', btn('Go there', () => goToSlot(row.go, { obj: row.obj, key: row.key, owners: row.owners, parent: row.parent, pkey: row.pkey, lang: row.en ? 'en' : 'ar' })))),
    edit ? h('div', { class: 'ai-row' }, btn('All of them are still right', () => { numbersRight(D); touch(); toast('Kept as they are.'); redraw(); }, 'btn')) : null));
}
