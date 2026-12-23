/* ================= STUDIO › NEWS AND ARTICLES › SELECT SEVERAL =================
   A list of every post with a tick box, and a bar to delete, duplicate, publish or unpublish the ticked posts
   together. Rules are pure in postbulk.js. The studio's Undo brings deleted posts back. */
import { h, plain, uid, fmtDate } from './core';
import { Store, allowed } from './store';
import { IC, Admin, toast, touch } from './admin';
import { askConfirm } from './confirmdlg';
import { byNewest, kindOf, postState } from './schedule';
import { deletePosts, duplicatePosts, newsPage, postsImpact, setPostsPublished } from './postbulk';

const ST = { on: false, sel: new Set() };
const STATE = { draft: 'Draft', scheduled: 'Scheduled', live: 'Published', ended: 'Taken down' };
const name = (p) => plain(p.title) || 'Untitled';
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const posts = (n) => plural(n, 'post', 'posts');

/** The "Select several posts" switch, for the top of News and articles. */
export function postsBulkButton(redraw) {
  if ((Store.draft.posts || []).length < 2) { ST.on = false; return null; }
  return h('button', { class: 'btn sm' + (ST.on ? ' primary' : ''), type: 'button', html: IC.check + (ST.on ? 'Selecting posts…' : 'Select several posts'), 'aria-pressed': String(ST.on),
    title: 'Tick several posts to delete, duplicate, publish or unpublish together',
    onclick: () => { ST.on = !ST.on; ST.sel.clear(); redraw(); } });
}

/** The list with tick boxes and the bar under it. Empty while "Select several posts" is off. */
export function postsBulkCard(redraw) {
  if (!ST.on) return null;
  const D = Store.draft, all = (D.posts || []).filter(Boolean).sort(byNewest);
  [...ST.sel].forEach((id) => { if (!all.some((p) => p.id === id)) ST.sel.delete(id); });
  /* a tick only changes its row and the bar, so a long list stays where it was scrolled to */
  const ticks = [];
  const refresh = () => { ticks.forEach((t) => t()); const b = makeBar(); bar.replaceWith(b); bar = b; };
  const rows = h('div', { class: 'pb-list', role: 'group', 'aria-label': 'Posts' }, ...all.map((p) => {
    const box = h('input', { type: 'checkbox', 'aria-label': 'Tick ' + name(p) });
    box.addEventListener('change', () => { if (box.checked) ST.sel.add(p.id); else ST.sel.delete(p.id); refresh(); });
    const tags = [STATE[postState(p)], kindOf(p) === 'news' ? 'News' : 'Article', fmtDate(p.date) || 'No date', p.featured ? 'Featured' : ''].filter(Boolean).join(' · ');
    const row = h('label', { class: 'pb-row' }, box,
      h('span', { class: 'grow' }, h('b', { dir: 'auto', text: name(p) }), h('small', { text: tags })));
    const show = () => { const on = ST.sel.has(p.id); box.checked = on; row.classList.toggle('on', on); };
    ticks.push(show); show(); return row;
  }));
  const go = (fn, msg) => { const r = fn(); touch(); redraw(); toast(msg(r)); };
  const btn = (label, fn, o = {}) => h('button', { type: 'button', class: 'btn sm' + (o.danger ? ' danger' : ''), disabled: !ST.sel.size || null, title: o.title || null, html: (o.icon || '') + label, onclick: fn });
  const makeBar = () => { const n = ST.sel.size; return h('div', { class: 'qa-bulk', role: 'toolbar', 'aria-label': 'Picked posts' },
    h('b', { text: n ? n + ' picked' : 'Tick posts' }),
    h('button', { type: 'button', class: 'btn sm', text: n === all.length ? 'None' : 'All', onclick: () => { if (n === all.length) ST.sel.clear(); else all.forEach((p) => ST.sel.add(p.id)); refresh(); } }),
    btn('Duplicate', () => go(() => duplicatePosts(D, ST.sel, () => uid('p')), (c) => posts(c.length) + ' copied as ' + (c.length === 1 ? 'a draft.' : 'drafts.')), { icon: IC.copy }),
    btn('Mark published', () => go(() => setPostsPublished(D, ST.sel, true), (k) => k ? posts(k) + ' marked published. Press Publish to put ' + (k === 1 ? 'it' : 'them') + ' on the site.' : 'They are published already.'), { icon: IC.eye }),
    btn('Back to draft', () => go(() => setPostsPublished(D, ST.sel, false), (k) => k ? posts(k) + ' back to draft. Press Publish to take ' + (k === 1 ? 'it' : 'them') + ' off the site.' : 'They are drafts already.'), { icon: IC.eyeOff }),
    btn('Delete', () => askDelete(redraw), { danger: true, title: 'Delete the ticked posts. Undo brings them back.' }),
    h('button', { type: 'button', class: 'btn sm primary', text: 'Done', onclick: () => { ST.on = false; ST.sel.clear(); redraw(); } })); };
  let bar = makeBar();
  return h('section', { class: 'card-a pb-card' },
    h('h2', {}, 'Select several posts'),
    h('p', { class: 'hint', style: 'margin:0', text: 'Tick the posts, then use the bar. Undo (top of the studio) brings deleted posts back.' }),
    rows, bar);
}

function askDelete(redraw) {
  const D = Store.draft, im = postsImpact(D, ST.sel), n = im.posts.length;
  if (!n) return;
  const lines = ['Delete ' + posts(n) + '?', im.posts.slice(0, 8).map(name).join(', ') + (n > 8 ? ' and ' + (n - 8) + ' more' : '') + '.'];
  if (im.live) lines.push(plural(im.live, 'of them is', 'of them are') + ' published and will leave the site when you press Publish.');
  let pick = null;
  if (im.links.length) {
    const where = [...new Set(im.links.map((l) => l.where))], to = newsPage(D);
    lines.push(plural(im.links.length, 'button or link elsewhere opens', 'buttons or links elsewhere open') + ' these posts: ' + where.slice(0, 5).join('; ') + (where.length > 5 ? ' and ' + (where.length - 5) + ' more places' : '') + '.');
    /* a role that only edits the blog can't change links on pages: the database would refuse the save */
    if (allowed('pages', 'edit') && allowed('blocks', 'edit')) pick = h('select', { 'aria-label': 'What happens to those buttons and links' },
      to ? h('option', { value: 'news', text: 'Send them to the page “' + (plain(to.title) || to.id) + '”' }) : null,
      h('option', { value: 'clear', text: 'Clear them (they do nothing until you choose again)' }),
      h('option', { value: 'keep', text: 'Leave them (Health check will list them as broken)' }));
  }
  lines.push('Undo brings everything back.');
  askConfirm({ msg: lines.join('\n'), yesLabel: 'Delete ' + posts(n), extra: pick ? [h('label', { class: 'hint', text: 'Those buttons and links:' }), pick] : null, yes: () => {
    const how = pick ? pick.value : 'keep', r = deletePosts(D, ST.sel, { links: how });
    r.removed.forEach((id) => ST.sel.delete(id));
    if (r.removed.includes(Admin.sel.blog)) Admin.sel.blog = null;
    touch(); redraw();
    toast(posts(r.removed.length) + ' deleted' + (r.relinked ? ', ' + plural(r.relinked, 'link', 'links') + (how === 'news' ? ' sent to another page' : ' cleared') : '') + '. Undo brings ' + (r.removed.length === 1 ? 'it' : 'them') + ' back.');
  } });
}
