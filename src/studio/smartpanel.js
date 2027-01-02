/* ================= STUDIO › CONTENT › CATEGORIES, and "Category and auto pictures" =================
   The site's one category list (shared by the Library, blog, shop, pages, sections, carousels and modals), with
   main and sub-categories and each category's page; a "Category and auto pictures" box for sections, carousels and
   modals; and the Auto switch on single picture slots. The rules themselves are in smartfill.js. */
import { markBadge } from './catdrop';
import { markCounts } from './libcount';
import { h, plain, categoryLabel } from './core';
import { Store } from './store';
import { IC, card, toast, touch, openPanel, fieldsFor, categorySelect, mediaThumb, LIB, Admin, openLibraryFolders } from './admin';
import { categoryEditor, createFromServices, hasServices, serviceGlance } from './catpanel';
import { serviceTextsLink } from './langpanel';
import { catUse, catFamily, groupByDivision, shownCategories, catDepth } from './libcats';
import { TREE_PLAN, hasServiceTree, previewTree, applyTree } from './servicetree';
import { serviceLookSettings } from './servicelook';
import { oldServiceLists, switchToTree, removeOld } from './oldservices';
import { askConfirm } from './confirmdlg';
import { uid } from './core';
import { SECTION_TYPES, mediaUsage } from './data';
import { buildWhat, suggestCount, buildFromCategory } from './catbuild';
import { allLabels } from './labels';
import { AUTO_BLANK, AUTO_ORDERS, AUTO_KINDS, SLOT_RULE, isSlotRule, ruleKey, findSection, ownerCategory, pageCategory, previewSection, previewModal, freezeSection, freezeModal, LOGO_TYPES, logoFill, logoCount, hasOwnItems } from './smartfill';
import { markMany } from './webmark';
import { takesService, toFill } from './followservice';
import { pickedCategory } from './followui';
import { sentencesCard } from './sentencesui';
import { isSystem } from './dormax';
import { fromSystemCard, whoUsesCard } from './fromsystempanel';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const catName = (D, id) => (id ? plain(categoryLabel(D, id)) || id : '');

/* ---------- Pages and content → Services and categories ---------- */
let lastGroup = null; // undo for "Group under Agency and Printing & Production"
export function panelCategories(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'One category list for the whole site. Library pictures and videos, blog posts, products, pages, sections, carousels and pop-ups all use it, so a Print page, a Print gallery and Print products belong together. A section set to a category (or on a page that has one) can fill its pictures by itself from that category in the Library: open the section and use "Category and auto pictures".' }));
  const redraw = () => openPanel('categories');
  const grouped = D.categories.some((c) => c && c.parent);
  const tools = h('div', { class: 'row-tools' });
  if (hasServices(D) && !isSystem(Store.siteId)) tools.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Create from services', title: 'Pick any part of the tree, then make a page, a pop-up, a carousel, tabs or a section', onclick: () => createFromServices() }));
  if (lastGroup) tools.append(h('button', { class: 'btn sm', type: 'button', text: 'Undo the grouping', onclick: () => { lastGroup.undo(); lastGroup = null; touch(); redraw(); toast('Back as it was.'); } }));
  else if (!grouped) tools.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Group under Agency and Printing & Production',
    title: 'Adds the two divisions as main categories and puts Brand, Photo & Video, Digital and Events under Agency, and Print, Signage, Gifts and Exhibitions under Printing & Production. You can change any of them after.',
    onclick: () => { const r = groupByDivision(D); lastGroup = r; touch(); redraw(); toast('Grouped ' + r.moved.length + ' categories under the two divisions. Undo is at the top.'); } }));
  if (!Store.siteId) body.append(treeCard(D, redraw));
  else body.append(isSystem(Store.siteId) ? whoUsesCard() : fromSystemCard(redraw)); // taking from Dorma X, or who took what
  /* the tree at a glance follows every change made in the list below */
  const glanceSlot = h('div', { class: 'svc-gl-slot' });
  let glanceT = 0;
  const redrawGlance = () => { clearTimeout(glanceT); glanceT = setTimeout(() => { const g = serviceGlance(D, svcEd); glanceSlot.replaceChildren(...(g ? [g] : [])); glanceCard.hidden = !g; }, 150); };
  const svcEd = categoryEditor(redrawGlance, { full: true, only: 'service' });
  const glanceCard = card('Your services tree at a glance', glanceSlot);
  { const g = serviceGlance(D, svcEd); if (g) glanceSlot.append(g); else glanceCard.hidden = true; }
  body.append(glanceCard);
  /* every service's texts live in one place: Site care → Site check → Missing texts → Services (21 Dec, Omar) */
  if (hasServices(D)) body.append(serviceTextsLink('Service texts', 'Check, write and translate every service\'s name and descriptions in Missing texts → Services.'));
  body.append(sentencesCard(D, redraw));
  body.append(card(h('span', { class: 'grow' }, 'Services'), tools,
    h('p', { class: 'hint', style: 'margin:0', text: 'Your services tree: company › service group › service. Each service is edited here once: its icon, colour, short line, cover and sentences (open "Icon, colour…" on its row). Make from this builds a page, a pop-up, a carousel or a section from any service, and it keeps following the tree. Sits: which one it is under; its whole branch moves with it. Its page: the page about it. The arrow on a company or group folds it; Fold all and Unfold all are at the top of the list.' }),
    svcEd));
  if (!isObj(D.site.serviceLook)) D.site.serviceLook = serviceLookSettings(D);
  if (!isSystem(Store.siteId)) body.append(card('Where service icons show', fieldsFor(D.site.serviceLook, [
    ['on', 'toggle', 'Use service icons and colours'],
    ['items', 'toggle', 'Items and cards that open a service (linked items, cards, rows, Services sections, moving strips, tile grids)'],
    ['flows', 'toggle', 'Flow buttons that open a service'],
    ['modals', 'toggle', 'The title of a service\'s pop-up'],
    ['pageTop', 'toggle', 'The title at the top of each service page'],
    ['wins', 'select', 'When an item already has its own icon', { options: [['service', 'Show the service icon (recommended)'], ['own', 'Keep the item\'s own icon']], adv: true,
      hint: 'Any single item can still keep its own icon: open it and switch on "Keep this icon here".' }]
  ], () => touch())));
  body.append(card(h('span', { class: 'grow' }, 'Library folders'),
    h('p', { class: 'hint', style: 'margin:0', text: 'Folders for files that are not services: backgrounds, client logos, office and production photos, documents, music. They sort the Library and fill pictures, and they never show up as services. They are edited in one place, the Library.' }),
    h('button', { class: 'btn sm', type: 'button', text: 'Edit Library folders', onclick: () => openLibraryFolders() })));
  const old = oldCard(D, redraw); if (old) body.append(old);
  body.append(card('What is in each category', useTable(D)));
}
/* ---------- Old service lists, typed by hand before the tree (oldservices.js) ---------- */
let lastOld = null; // { label, undo } until the studio reloads
function oldCard(D, redraw) {
  const list = oldServiceLists(D);
  if (!list.length && !lastOld) return null;
  const box = card(h('span', { class: 'grow' }, 'Old, not linked to the tree' + (list.length ? ' (' + list.length + ')' : '')));
  if (lastOld) box.append(h('button', { class: 'btn sm', type: 'button', text: 'Undo: ' + lastOld.label, onclick: () => { lastOld.undo(); lastOld = null; touch(); redraw(); toast('Put back as it was.'); } }));
  if (!list.length) { box.append(h('p', { class: 'hint', text: 'Every service list follows the tree now.' })); return box; }
  box.append(h('p', { class: 'adm-intro', text: 'These lists were typed by hand before the services tree, so a new service doesn\'t show in them and a hidden one doesn\'t leave. Switch each to the tree (it then fills itself) or remove it. A pop-up can only be removed once nothing opens it any more (see Site map → What opens what).' }));
  const svcCats = shownCategories(D, '', { all: true }).filter((c) => c && c.id && catDepth(D, c.id) < 4 && (c.kind === 'service' || catRootKind(D, c.id)));
  list.forEach((e) => {
    const catSel = h('select', { 'aria-label': 'Start from' }, h('option', { value: '', text: e.kind === 'page' ? 'Pick its tree entry…' : 'Start from: the page\'s own, else every company' }));
    svcCats.forEach((c) => catSel.append(h('option', { value: c.id, text: '  '.repeat(catDepth(D, c.id)) + plain(c.label), selected: c.id === e.guess || null })));
    const kindWord = { section: 'Services section', modal: 'Services pop-up (hand-made list)', page: 'Page marked as a service by hand' }[e.kind];
    const open = h('button', { class: 'btn sm', type: 'button', text: 'Open', onclick: () => {
      Admin.sel = Admin.sel || {};
      if (e.kind === 'section') { Admin.sel[e.hostKind === 'modal' ? 'modals' : 'pages'] = e.host; Admin.openSec = e.sec; openPanel(e.hostKind === 'modal' ? 'modals' : 'pages'); }
      else if (e.kind === 'modal') { Admin.sel.modals = e.modal; openPanel('modals'); } else { Admin.sel.pages = e.page; openPanel('pages'); } } });
    const sw = h('button', { class: 'btn sm primary', type: 'button', text: e.kind === 'page' ? 'Link to this entry' : 'Switch to the tree', onclick: () => {
      if (e.kind === 'page' && !catSel.value) { toast('Pick its tree entry first.'); catSel.focus(); return; }
      const r = switchToTree(D, e, catSel.value, uid); if (!r.ok) { toast('That didn\'t work: it may have changed. Reopen this tab.'); return; }
      lastOld = { label: (e.kind === 'page' ? 'link ' : 'switch ') + e.name, undo: r.undo }; touch(); redraw();
      toast(e.kind === 'page' ? e.name + ' is linked to the tree: its icon and colour are on the tree entry now.' : e.name + ' follows the tree now. Undo is at the top of this box.'); } });
    const rmWhy = e.kind === 'modal' && e.opens ? e.opens + (e.opens === 1 ? ' link still opens it' : ' links still open it') : '';
    const rm = h('button', { class: 'btn sm danger', type: 'button', text: e.kind === 'page' ? 'Not a service' : 'Remove', disabled: !!rmWhy || null, title: rmWhy ? rmWhy + ': change those first (Site map → What opens what shows them).' : '',
      onclick: () => askConfirm({ msg: e.kind === 'page' ? 'Stop treating the page "' + e.name + '" as a service? The page stays.' : 'Remove the ' + kindWord.toLowerCase() + ' "' + e.name + '"?', yesLabel: e.kind === 'page' ? 'Remove' : 'Remove',
        yes: () => { const r = removeOld(D, e); if (!r.ok) { toast(r.why === 'opened' ? 'Something still opens it.' : 'That didn\'t work.'); return false; }
          lastOld = { label: 'remove ' + e.name, undo: r.undo }; touch(); redraw(); toast('Removed. Undo is at the top of this box.'); } }) });
    box.append(h('div', { class: 'old-svc' },
      h('div', { class: 'old-svc-t' }, h('b', { text: e.name }), h('small', { class: 'hint', text: kindWord + ' · ' + e.where + (e.count && e.kind !== 'page' ? ' · ' + e.count + (e.count === 1 ? ' service typed' : ' services typed') : '') + (rmWhy ? ' · ' + rmWhy : '') })),
      h('div', { class: 'old-svc-b' }, catSel, open, sw, rm)));
  });
  return box;
}
const catRootKind = (D, id) => { let c = (D.categories || []).find((x) => x && x.id === id), n = 0; while (c && c.parent && n++ < 4) c = (D.categories || []).find((x) => x && x.id === c.parent); return !!(c && c.kind === 'service'); };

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
  const head = h('div', { class: 'cat-use-row head' }, ...['Category', 'Photos', 'Videos', 'For the website', 'Not used yet', 'Posts', 'Products', 'Pages and sections'].map((x) => h('b', { text: x })));
  t.append(head);
  const secCount = (id) => { let n = 0; const look = (list) => (list || []).forEach((s) => { if (s && (s.category === id || (Array.isArray(s.categories) && s.categories.includes(id)))) n++; });
    (D.pages || []).forEach((p) => { if (p && pageCategory(D, p) === id) n++; look(p && p.sections); }); (D.modals || []).forEach((m) => { if (m && m.category === id) n++; look(m && m.sections); }); return n; };
  shownCategories(D, '', { all: true }).forEach((c) => { const d = catDepth(D, c.id);
    const fam = catFamily(D, c.id), items = (D.media || []).filter((m) => m && !m.hidden && fam.has(m.category)), u = catUse(D, c.id);
    const ph = items.filter((m) => m.kind === 'image'), vd = items.filter((m) => m.kind === 'video'), free = [...ph, ...vd].filter((m) => !used.has(m.id)).length;
    t.append(h('div', { class: 'cat-use-row' + (d ? ' is-sub lv' + d : '') },
      h('button', { type: 'button', class: 'linkish', text: (d ? '› ' : '') + plain(c.label), title: 'Show it in the Library', onclick: () => { LIB.cat = c.id; LIB.kind = ''; LIB.q = ''; openPanel('media'); } }),
      h('span', { text: String(ph.length) }), h('span', { text: String(vd.length) }), markBadge(markCounts(items)), h('span', { text: String(free) }),
      h('span', { text: String(u.posts) }), h('span', { text: String(u.products) }), h('span', { text: String(secCount(c.id)) })));
  });
  t.append(h('p', { class: 'hint', text: 'A category counts the pictures in every category under it too. "Not used yet" are the pictures no page, section or pop-up shows: auto pictures take those first.' }));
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
  const logos = kind === 'section' && LOGO_TYPES.includes(obj.type);
  const box = h('details', { class: 'sec-more smart-box' }); box.open = open || !!(lastBuild && lastBuild.obj === obj);
  const sum = h('summary', {}); box.append(sum);
  const followId = () => { if (kind === 'modal') return ''; return ownerCategory(D, findSection(D, obj.id)); };
  const follows = kind !== 'modal' && takesService(obj.type);
  const drawSum = () => { sum.textContent = ''; const own = obj.category ? catName(D, obj.category) : '', fol = followName(), a = isObj(obj.autoPics) && obj.autoPics.on;
    const dflt = !a && (own || fol) && !(isObj(obj.autoPics) && obj.autoPics.off);
    sum.append(h('b', { text: follows ? 'Auto pictures' : 'Category and auto pictures' }), h('span', { text: ' · ' + (own || (fol ? 'follows the page: ' + fol : 'no category')) + (a ? ' · auto pictures on' : dflt ? ' · fills empty pictures' : '') }));
    const L = follows ? toFill(obj) : []; if (L.length) sum.append(h('span', { class: 'svc-tofill', text: L.length + ' to fill' })); };
  const body = h('div', { class: 'smart-body' }); box.append(body);
  let justPicked = false;
  const draw = () => {
    body.textContent = ''; drawSum();
    if (follows) body.append(h('p', { class: 'hint', style: 'margin:0', text: 'Its service is at the top of the ' + (kind === 'carousel' ? 'carousel' : 'section') + '.' }));
    else if (!ownField) {
      const fol = followName();
      body.append(h('div', { class: 'field' }, h('label', { text: 'Category' }),
        categorySelect(obj.category || '', (v) => { if (v) obj.category = v; else delete obj.category; if (logos) obj.categories = []; if (kind === 'modal' && pickedCategory(obj)) return; justPicked = !!v; touch(); draw(); }, { allLabel: fol ? 'Follow the page (' + fol + ')' : 'No category' }),
        h('span', { class: 'hint', text: kind === 'modal' ? 'Sections in this pop-up follow it unless they have their own.' : 'Pictures it needs and has none of come from it by themselves. Empty follows the page.' })));
    }
    const cat = obj.category || followId();
    if (logos) { body.append(logoRow(obj, cat, { fresh: justPicked, onDone: () => { justPicked = false; draw(); } })); if (logoFill(obj, followId())) body.append(previewStrip(obj, kind, draw)); return; }
    if (cat && obj.source !== 'tree' && buildWhat(kind, obj.type) !== null) { const row = buildRow(obj, kind, cat, { fresh: justPicked, onDone: () => { justPicked = false; draw(); } });
      body.append(follows ? h('details', { class: 'adv', open: !!(lastBuild && lastBuild.obj === obj) || null }, h('summary', { text: 'Replace everything here with a set number' }), row) : row); }
    obj.autoPics = isObj(obj.autoPics) ? { ...AUTO_BLANK(), ...obj.autoPics } : AUTO_BLANK();
    const a = obj.autoPics, what = kind === 'carousel' ? 'slides without a picture' : kind === 'modal' ? 'empty pictures of this pop-up' : 'empty pictures in this section';
    const schema = [['on', 'toggle', 'Fill the ' + what + ' from the category, by themselves', { hint: 'New pictures you add to the category show up after the next Publish. Pictures you picked by hand stay.' }]];
    if (!a.on) schema.push(['off', 'toggle', 'Leave empty pictures empty', { adv: true, hint: 'Off (the default): pictures this ' + (kind === 'section' ? 'section' : kind) + ' needs and has none of come from its category, or its page\'s.' }]);
    if (a.on) {
      schema.push(['category', 'category', 'Take them from', { emptyLabel: 'The category above' }], ['kinds', 'select', 'What it uses', { options: AUTO_KINDS }], ['tag', 'select', 'Only pictures labelled', { options: [['', 'Any label'], ...allLabels(Store.draft.media).map((l) => [l.label, l.label + ' (' + l.count + ')'])], hint: 'Label pictures in the Library (open one, or tick several → Label). The site then picks only from those; with none labelled it uses the whole category.' }], ['order', 'select', 'Order', { options: AUTO_ORDERS }],
        ['unusedFirst', 'toggle', 'Pictures not used elsewhere on the site first']);
      if (kind === 'carousel') schema.push(['every', 'toggle', 'Every slide, not only the ones without a picture']);
    }
    body.append(fieldsFor(a, schema, () => draw()));
    if (a.on || hasSlotRules(obj) || (obj.type === 'gallery' && obj.source === 'library')) body.append(previewStrip(obj, kind, draw));
  };
  draw();
  return box;
}
/* ---------- Logo wall and Moving strip: what the category fills in ---------- */
/** Says how many pictures the category puts in (and which ones the "Only marked" choice keeps out, with a button to
    mark them), or offers to follow the category when the section still shows items added by hand. */
function logoRow(obj, cat, { fresh = false, onDone = () => {} } = {}) {
  const D = Store.draft, fill = logoFill(obj, cat), box = h('div', { class: 'cat-build' + (fresh && !fill ? ' is-fresh' : '') });
  const what = obj.type === 'logoWall' ? 'logo' : 'picture', n = (x) => x + ' ' + what + (x === 1 ? '' : 's');
  const cats = fill && fill.length ? fill : [cat].filter(Boolean), names = cats.map((c) => catName(D, c)).join(', ');
  if (!cats.length) { box.append(h('span', { class: 'hint', text: 'Pick a category and every ' + what + ' in it shows here by itself, also the ones you add to it later.' })); return box; }
  const { shown, left } = logoCount(D, cats);
  if (fill) box.append(h('b', { text: 'Shows ' + n(shown) + ' from ' + names + ' by itself' }));
  else {
    const mine = hasOwnItems(obj);
    box.append(h('b', { text: mine ? 'It shows the items added by hand below, not the category' : 'Fill it from ' + names + '?' }),
      h('button', { class: 'btn sm primary', type: 'button', text: 'Show every ' + what + ' in ' + names, onclick: () => {
        const before = JSON.parse(JSON.stringify(obj)), r = buildFromCategory(D, obj, 'section', cat, 1, uid);
        if (!r.ok) { toast(r.msg); return; }
        lastBuild = { obj, before }; touch(); onDone(); redrawAround(obj, 'section'); toast(r.msg); } }));
    if (mine) box.append(h('span', { class: 'hint', text: 'The items added by hand stay saved: set "' + (obj.type === 'logoWall' ? 'Logos' : 'What moves') + '" back to the ones you add to see them again.' }));
  }
  if (left.length) box.append(h('span', { style: 'flex-basis:100%;font-size:.84rem', text: n(left.length) + ' in ' + names + (left.length === 1 ? ' is' : ' are') + ' left out: the site shows only files marked For the website.' }),
    h('button', { class: 'btn sm', type: 'button', text: 'Mark ' + (left.length === 1 ? 'it' : 'all ' + left.length) + ' For the website', onclick: () => { const k = markMany(D.media, left); touch(); onDone(); toast(n(k) + ' marked For the website.'); } }));
  if (lastBuild && lastBuild.obj === obj) box.append(undoBuild(obj, 'section', onDone));
  return box;
}
/** Undo for the last build of this part. */
const undoBuild = (obj, kind, onDone) => h('button', { class: 'btn sm', type: 'button', text: 'Undo the build', onclick: () => {
  const b = lastBuild.before; lastBuild = null;
  Object.keys(obj).forEach((k) => delete obj[k]); Object.assign(obj, b); touch(); onDone(); redrawAround(obj, kind); toast('Put back as it was.'); } });
/* ---------- "Build it from the category": asks only how many, then fills pictures and words ---------- */
/**
 * kind: 'carousel' | 'section' | 'flow' | 'modal'. fresh: the category was just picked (the row stands out).
 * Writes ordinary content (catbuild.js): everything stays editable; Undo puts back what was there.
 */
export function buildRow(obj, kind, cat, { fresh = false, onDone = () => {} } = {}) {
  const D = Store.draft, what = buildWhat(kind, obj.type), name = catName(D, cat);
  const row = h('div', { class: 'cat-build' + (fresh ? ' is-fresh' : '') });
  const services = kind === 'section' && obj.type === 'services';
  const num = h('input', { type: 'number', min: '1', max: '60', step: '1', value: String(suggestCount(obj, kind)), 'aria-label': 'How many ' + what, style: 'width:5em' });
  const go = h('button', { class: 'btn sm primary', type: 'button', text: services ? 'Follow ' + name : 'Build it' });
  row.append(h('b', { text: (fresh ? 'Build it from ' : 'Fill it again from ') + name + '?' }));
  if (what) row.append(h('label', { class: 'cat-build-n' }, 'How many ' + what + ' ', num));
  row.append(go, h('span', { class: 'hint', text: services ? 'Its services, pictures and short lines come from the services tree, and keep following it.'
    : 'Puts in ' + (what ? 'that many ' + what : 'pictures') + ' from ' + name + ' and the categories under it, with their names and short sentences (Categories → Sentences). Nothing is made up. Change anything afterwards.' }));
  go.onclick = () => {
    const before = JSON.parse(JSON.stringify(obj));
    const r = buildFromCategory(D, obj, kind, cat, Math.max(1, Math.min(60, +num.value || 1)), uid);
    if (!r.ok) { toast(r.msg); return; }
    lastBuild = { obj, before };
    touch(); onDone(); redrawAround(obj, kind); toast(r.msg);
  };
  if (lastBuild && lastBuild.obj === obj) row.append(undoBuild(obj, kind, onDone));
  return row;
}
/** Draws the tab again so the new slides, cards or items show, keeping the place and the open section. */
function redrawAround(obj, kind) {
  const body = document.getElementById('admBody'), y = body ? body.scrollTop : 0, wy = window.scrollY;
  if (kind === 'section' && obj.id) Admin.openSec = obj.id;
  openPanel(Admin.panel);
  requestAnimationFrame(() => { const b = document.getElementById('admBody'); if (b) b.scrollTop = y; window.scrollTo(0, wy); });
}
let lastBuild = null;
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
/** Is this object part of a page, modal or saved section (where rules are worked out)? Cached for a moment. */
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
    h('div', { class: 'field' }, h('label', { text: 'Only pictures labelled' }), (() => { const s = h('select', { 'aria-label': 'Only pictures labelled' }, h('option', { value: '', text: 'Any label' }), ...allLabels(D.media).map((l) => h('option', { value: l.label, text: l.label + ' (' + l.count + ')', selected: r.tag === l.label }))); s.addEventListener('change', () => { if (s.value) r.tag = s.value; else delete r.tag; touch(); redraw(); }); return s; })()),
    h('div', { class: 'mp-actions' }, h('button', { class: 'btn sm', type: 'button', text: 'Stop auto', onclick: () => { delete obj[rk]; touch(); redraw(); } }))) };
}
