/* ================= STUDIO › CONTENT › CATEGORIES, and "Category and auto pictures" =================
   The site's one category list (shared by the Library, blog, shop, pages, sections, carousels and modals), with
   main and sub-categories and each category's page; a "Category and auto pictures" box for sections, carousels and
   modals; and the Auto switch on single picture slots. The rules themselves are in smartfill.js. */
import { h, plain, categoryLabel } from './core';
import { Store } from './store';
import { IC, card, toast, touch, openPanel, fieldsFor, categorySelect, mediaThumb, LIB } from './admin';
import { categoryEditor } from './catpanel';
import { catUse, catFamily, groupByDivision, shownCategories, catDepth } from './libcats';
import { TREE_PLAN, hasServiceTree, previewTree, applyTree } from './servicetree';
import { SECTION_TYPES, mediaUsage } from './data';
import { AUTO_BLANK, AUTO_ORDERS, AUTO_KINDS, SLOT_RULE, isSlotRule, ruleKey, findSection, ownerCategory, pageCategory, previewSection, previewModal, freezeSection, freezeModal } from './smartfill';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const catName = (D, id) => (id ? plain(categoryLabel(D, id)) || id : '');

/* ---------- Pages and content → Categories ---------- */
let lastGroup = null; // undo for "Group under Agency and Printing & Production"
export function panelCategories(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'One category list for the whole site. Library pictures and videos, blog posts, products, pages, sections, carousels and modals all use it, so a Print page, a Print gallery and Print products belong together. A section set to a category (or on a page that has one) can fill its pictures by itself from that category in the Library: open the section and use "Category and auto pictures".' }));
  const redraw = () => openPanel('categories');
  const grouped = D.categories.some((c) => c && c.parent);
  const tools = h('div', { class: 'row-tools' });
  if (lastGroup) tools.append(h('button', { class: 'btn sm', type: 'button', text: 'Undo the grouping', onclick: () => { lastGroup.undo(); lastGroup = null; touch(); redraw(); toast('Back as it was.'); } }));
  else if (!grouped) tools.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Group under Agency and Printing & Production',
    title: 'Adds the two divisions as main categories and puts Brand, Photo & Video, Digital and Events under Agency, and Print, Signage, Gifts and Exhibitions under Printing & Production. You can change any of them after.',
    onclick: () => { const r = groupByDivision(D); lastGroup = r; touch(); redraw(); toast('Grouped ' + r.moved.length + ' categories under the two divisions. Undo is at the top.'); } }));
  if (!Store.siteId) body.append(treeCard(D, redraw));
  body.append(card(h('span', { class: 'grow' }, 'Your categories'), tools,
    h('p', { class: 'hint', style: 'margin:0', text: 'Kind: a main category is a Service (the services tree: company › service group › service, three levels) or Other (pictures and topics for the website, two levels). Sits: which category it is under; its whole branch moves with it. Picking a category anywhere also takes everything under it. Its page: the page about this category (for example the Packaging service page); a page without a category of its own follows the category that names it.' }),
    categoryEditor(() => {}, { full: true })));
  body.append(card('What is in each category', useTable(D)));
}
/* ---------- Dorma's services tree, made in one press (servicetree.js) ---------- */
let lastTree = null; // { undo } until the studio reloads
const lbl = (l) => plain(l) || '';
function treeCard(D, redraw) {
  const box = card(h('span', { class: 'grow' }, 'Services tree'));
  if (lastTree) {
    box.append(h('p', { class: 'hint', text: 'The services tree is made. Check it under Your categories below; Undo puts every category back as it was (until you reload the studio).' }),
      h('button', { class: 'btn sm', type: 'button', text: 'Undo the services tree', onclick: () => { lastTree.undo(); lastTree = null; touch(); redraw(); toast('Categories are back as they were.'); } }));
    return box;
  }
  if (hasServiceTree(D)) return h('div'); // made before: edit it below
  const p = previewTree(D);
  const n = p.add.length + p.rename.length + p.move.length + p.merge.length + p.link.length;
  if (!n) return h('div');
  const list = h('ul', { class: 'tree-plan' });
  const line = (t) => list.append(h('li', { text: t }));
  p.rename.forEach((r) => line('Rename ' + lbl(r.from) + ' to ' + lbl(r.to)));
  p.move.forEach((m) => line('Put ' + categoryLabel(D, m.id) + (m.parent ? ' under ' + (categoryLabel(D, m.parent) || lbl((p.add.find((a) => a.id === m.parent) || {}).label)) : ' at the top')));
  p.merge.forEach((m) => line('Move everything in ' + categoryLabel(D, m.from) + ' into ' + (categoryLabel(D, m.to)) + ', then remove ' + categoryLabel(D, m.from)));
  p.add.forEach((a) => line('Add ' + lbl(a.label) + (a.parent ? ' under ' + (categoryLabel(D, a.parent) || lbl((p.add.find((x) => x.id === a.parent) || {}).label)) : '')));
  if (p.link.length) line('Link ' + p.link.length + ' categories to their service pages');
  const folded = h('details', { class: 'tree-plan-box' }, h('summary', { text: 'What it changes (' + n + ')' }), list);
  box.append(h('p', { class: 'adm-intro', text: 'Moves your categories into the services tree you approved: Agency services and Print & Production services, their service groups, and the services under them, each linked to its page. Pictures, posts and products stay with their category. Also adds General, Dorma office images and Dorma production photos. One Undo puts it all back.' }),
    folded,
    h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Make the services tree', onclick: () => {
      const r = applyTree(D, TREE_PLAN); lastTree = r; touch(); redraw();
      toast('Services tree made: ' + r.added + ' added, ' + r.renamed + ' renamed, ' + r.merged + ' merged. Undo is at the top.'); } }));
  return box;
}

function useTable(D) {
  const used = mediaUsage(D), t = h('div', { class: 'cat-use' });
  const head = h('div', { class: 'cat-use-row head' }, ...['Category', 'Photos', 'Videos', 'Not used yet', 'Posts', 'Products', 'Pages and sections'].map((x) => h('b', { text: x })));
  t.append(head);
  const secCount = (id) => { let n = 0; const look = (list) => (list || []).forEach((s) => { if (s && (s.category === id || (Array.isArray(s.categories) && s.categories.includes(id)))) n++; });
    (D.pages || []).forEach((p) => { if (p && pageCategory(D, p) === id) n++; look(p && p.sections); }); (D.modals || []).forEach((m) => { if (m && m.category === id) n++; look(m && m.sections); }); return n; };
  shownCategories(D, '', { all: true }).forEach((c) => { const d = catDepth(D, c.id);
    const fam = catFamily(D, c.id), items = (D.media || []).filter((m) => m && !m.hidden && fam.has(m.category)), u = catUse(D, c.id);
    const ph = items.filter((m) => m.kind === 'image'), vd = items.filter((m) => m.kind === 'video'), free = [...ph, ...vd].filter((m) => !used.has(m.id)).length;
    t.append(h('div', { class: 'cat-use-row' + (d ? ' is-sub lv' + d : '') },
      h('button', { type: 'button', class: 'linkish', text: (d ? '› ' : '') + plain(c.label), title: 'Show it in the Library', onclick: () => { LIB.cat = c.id; LIB.kind = ''; LIB.q = ''; openPanel('media'); } }),
      h('span', { text: String(ph.length) }), h('span', { text: String(vd.length) }), h('span', { text: String(free) }),
      h('span', { text: String(u.posts) }), h('span', { text: String(u.products) }), h('span', { text: String(secCount(c.id)) })));
  });
  t.append(h('p', { class: 'hint', text: 'A category counts the pictures in every category under it too. "Not used yet" are the pictures no page, section or modal shows: auto pictures take those first.' }));
  return t;
}

/* ---------- "Category and auto pictures" on a section, carousel or modal ---------- */
/**
 * kind: 'section' | 'carousel' | 'modal'. The box sets the category (unless the section type already has its own
 * Category field, like Blog posts) and the rule that fills its empty pictures, shows what the rule picks now and
 * can freeze it.
 */
export function smartBox(obj, { kind = 'section', open = false } = {}) {
  const D = Store.draft;
  const T = kind === 'section' ? SECTION_TYPES[obj.type] : null, ownField = !!(T && T.fields.some((f) => f[0] === 'category'));
  const followName = () => { if (kind === 'modal') return ''; const w = findSection(D, obj.id); const c = ownerCategory(D, w); return c ? catName(D, c) : ''; };
  const box = h('details', { class: 'sec-more smart-box' }); box.open = open;
  const sum = h('summary', {}); box.append(sum);
  const drawSum = () => { sum.textContent = ''; const own = obj.category ? catName(D, obj.category) : '', fol = followName(), a = isObj(obj.autoPics) && obj.autoPics.on;
    sum.append(h('b', { text: 'Category and auto pictures' }), h('span', { text: ' · ' + (own || (fol ? 'follows the page: ' + fol : 'no category')) + (a ? ' · auto pictures on' : '') })); };
  const body = h('div', { class: 'smart-body' }); box.append(body);
  const draw = () => {
    body.textContent = ''; drawSum();
    if (!ownField) {
      const fol = followName();
      body.append(h('div', { class: 'field' }, h('label', { text: 'Category' }),
        categorySelect(obj.category || '', (v) => { if (v) obj.category = v; else delete obj.category; touch(); draw(); }, { allLabel: fol ? 'Follow the page (' + fol + ')' : 'No category' }),
        h('span', { class: 'hint', text: kind === 'modal' ? 'Sections in this modal follow it unless they have their own.' : 'Pictures set to Auto here pick from it. Empty follows the page.' })));
    }
    obj.autoPics = isObj(obj.autoPics) ? { ...AUTO_BLANK(), ...obj.autoPics } : AUTO_BLANK();
    const a = obj.autoPics, what = kind === 'carousel' ? 'slides without a picture' : kind === 'modal' ? 'empty pictures of this modal' : 'empty pictures in this section';
    const schema = [['on', 'toggle', 'Fill the ' + what + ' from the category, by themselves', { hint: 'New pictures you add to the category show up after the next Publish. Pictures you picked by hand stay.' }]];
    if (a.on) {
      schema.push(['category', 'category', 'Take them from', { emptyLabel: 'The category above' }], ['kinds', 'select', 'What it uses', { options: AUTO_KINDS }], ['order', 'select', 'Order', { options: AUTO_ORDERS }],
        ['unusedFirst', 'toggle', 'Pictures not used elsewhere on the site first']);
      if (kind === 'carousel') schema.push(['every', 'toggle', 'Every slide, not only the ones without a picture']);
    }
    body.append(fieldsFor(a, schema, () => draw()));
    if (a.on || hasSlotRules(obj) || (obj.type === 'gallery' && obj.source === 'library')) body.append(previewStrip(obj, kind, draw));
  };
  draw();
  return box;
}
const hasSlotRules = (o) => JSON.stringify(o).includes('"smart":true');
function previewStrip(obj, kind, redraw) {
  const D = Store.draft, wrap = h('div', { class: 'smart-pv' });
  let picks = [];
  try { picks = kind === 'modal' ? previewModal(D, obj.id) : previewSection(D, obj.id); } catch (e) { picks = []; }
  if (!picks.length) { wrap.append(h('p', { class: 'hint', text: 'Nothing to fill right now: every picture is picked by hand, or the category has no pictures yet. Add some in the Library.' })); return wrap; }
  const row = h('div', { class: 'smart-thumbs' });
  picks.slice(0, 12).forEach((x) => row.append(h('span', { class: 'smart-thumb', title: x.where || '' }, mediaThumb(x.id))));
  wrap.append(h('p', { class: 'hint', text: 'What it picks now (' + picks.length + '):' }), row,
    h('button', { class: 'btn sm', type: 'button', text: 'Freeze these pictures', title: 'Keep exactly these pictures as fixed ones and turn the rules off', onclick: () => {
      const n = kind === 'modal' ? freezeModal(D, obj.id) : freezeSection(D, obj.id); touch(); redraw(); toast(n ? 'Fixed ' + n + ' picture' + (n === 1 ? '' : 's') + '. They no longer change by themselves.' : 'Nothing to freeze.'); } }));
  return wrap;
}

/* ---------- the Auto switch on one picture slot ---------- */
let siteObjs = null, siteAt = 0, siteOf = null;
/** Is this object part of a page, modal or saved block (where rules are worked out)? Cached for a moment. */
export function inSite(obj) {
  const D = Store.draft; if (!D || !obj || typeof obj !== 'object') return false;
  if (!siteObjs || siteOf !== D || Date.now() - siteAt > 1500) {
    siteObjs = new WeakSet(); siteOf = D; siteAt = Date.now();
    const walk = (v) => { if (!v || typeof v !== 'object' || siteObjs.has(v)) return; siteObjs.add(v); (Array.isArray(v) ? v : Object.values(v)).forEach(walk); };
    walk(D.pages); walk(D.modals); walk(D.blocks);
  }
  return siteObjs.has(obj);
}
/** For mediaPicker: { on, row } — the Auto controls for obj[key], or null where Auto can't be used. */
export function slotAuto(obj, key, redraw) {
  if (!obj || Array.isArray(obj) || !inSite(obj)) return null;
  const D = Store.draft, rk = ruleKey(key), on = isSlotRule(obj[rk]);
  if (!on) return { on: false, button: h('button', { class: 'btn sm', type: 'button', text: 'Auto from category', title: 'Let the site pick this picture from the category (the section\'s, or the page\'s), choosing pictures not used elsewhere first',
    onclick: () => { obj[rk] = SLOT_RULE(''); touch(); redraw(); } }) };
  const r = obj[rk];
  const sel = categorySelect(r.category || '', (v) => { r.category = v; touch(); redraw(); }, { allLabel: 'The section\'s or page\'s category' });
  return { on: true, info: h('div', { class: 'mp-auto' },
    h('b', { text: 'Auto: picked from ' + (r.category ? catName(D, r.category) : 'the section\'s or page\'s category') }),
    h('small', { text: 'Worked out when the site shows it, pictures not used elsewhere first. A picture you pick by hand replaces the rule.' }),
    h('div', { class: 'field' }, h('label', { text: 'Category' }), sel),
    h('div', { class: 'mp-actions' }, h('button', { class: 'btn sm', type: 'button', text: 'Stop auto', onclick: () => { delete obj[rk]; touch(); redraw(); } }))) };
}
