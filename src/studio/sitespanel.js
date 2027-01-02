/* ================= STUDIO › SITE CARE › SITES AND KITS =================
   More websites from the same studio and the same free Supabase project (migration 0016), and the New site wizard:
   1. Kit: a built-in kit by site type, a kit saved from a site, or a copy of the site you are in
   2. Brand: name (English and Arabic), short line, logo, two colours, languages, contact details
   3. Pictures: for each picture place of the kit, the Library category that fills it (unused pictures first)
   4. Address and check, then Create. The new site opens in its own studio at ?site=<id>#admin.
   Dorma is the default site and is never changed by any of this. Model: sitekits.js. */
import { makeOwnCopies } from './libtools';
import { markShared } from './sharedlib';
import { filesChoice } from './sharedlibpanel';
import './sites.css';
import { h, esc, clone, mediaNode } from './core';
import { Store, SystemSite, media, ownsMediaPath, normalize, listSites, createSite, renameSite, deleteSite, unpublishSite, listKits, kitConfig, saveKit, deleteKit, sitesWhere } from './store';
import { Admin, card, toast, touch, goToSlot, libBrowser, openPanel, updateTop, IC } from './admin';
import { askConfirm } from './confirmdlg';
import { catFamily } from './libcats';
import {
  BUILTIN_KITS, SITE_TYPES, typeName, kitById, kitSlots, kitPages, siteIdFrom, siteIdOk, siteAddress, guessSlots, categoryCount,
  buildFromKit, buildFromCopy, kitFromSite, placeholderGroups, sizeKB, siteOwnUrl, builtSite,
} from './sitekits';
import { SYSTEM_ID, SYSTEM_NAME, isSystem } from './dormax';
import { dormaXCard } from './dormaxpanel';
import { SysLib, loadSystem, readSite, replaceDraft } from './store';
import { downloadSite, fromFileCard, sheetChoice, systemChoice } from './newsitepanel';
import { startWith } from './newsite';
import { takeOver, takeOverWords } from './mainsite';
import { rootUrl } from '../config';

const when = (t) => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
/** Studio address of a site ('' = Dorma): always through the Dorma address, so it works before the site's own is built. */
export const studioUrl = (id) => siteAddress(rootUrl(), id) + '#admin';
/** Where visitors see a site: its own address once built (scripts/sites.mjs), else the Dorma address with ?site=. */
const visitUrl = (id) => (!id ? rootUrl() : builtSite(SP.built, id) ? siteOwnUrl(rootUrl(), id) : siteAddress(rootUrl(), id));
const shortUrl = (u) => u.replace(/^https?:\/\//, '');

/* the panel's state survives redraws while the studio is open */
const SP = { sites: null, kits: null, wiz: null, saveKit: null, rename: {}, built: null };
const blankWizard = () => ({ step: 1, kit: null, brand: { name: '', nameAr: '', line: '', lineAr: '', about: '', logo: '', colour: '', colour2: '', languages: (Store.draft && Store.draft.site.languages) || 'both', defaultLang: 'en', phone: '', whatsapp: '', email: '', address: '' },
  keepColours: true, keepPosts: false, keepProducts: false, slots: null, id: '', idEdited: false, busy: false, error: '', made: '' });

async function loadBuilt() { try { const r = await fetch(rootUrl() + 'sites.json?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } }
/** A picture of the kit's home page (with the built-in scenes). */
const kitPicture = (k) => h('div', { class: 'sk-thumb' }, h('img', { src: `${import.meta.env.BASE_URL}templates/kits/${k.id}.webp`, alt: '', loading: 'lazy' }));
async function refresh() { [SP.sites, SP.kits, SP.built] = await Promise.all([listSites(), listKits(), loadBuilt()]); }

/* ---------- small fields (they don't touch the site draft) ---------- */
function input(label, value, set, o = {}) {
  const id = 'sk' + Math.random().toString(36).slice(2, 8);
  const i = h(o.area ? 'textarea' : 'input', { id, type: o.type || 'text', placeholder: o.placeholder || '', dir: o.dir || 'auto', spellcheck: o.mono ? 'false' : 'true', class: o.mono ? 'sk-plain' : '' });
  i.value = value ?? ''; if (o.area) i.rows = o.rows || 3;
  i.addEventListener('input', () => set(i.value));
  return h('div', { class: 'field' + (o.wide ? ' wide' : '') }, h('label', { for: id, text: label }), i, o.hint ? h('p', { class: 'hint', text: o.hint }) : null);
}
function select(label, value, options, set, o = {}) {
  const id = 'sk' + Math.random().toString(36).slice(2, 8);
  const s = h('select', { id, onchange: () => set(s.value) }, ...options.map(([v, l]) => h('option', { value: v, text: l, selected: v === value })));
  return h('div', { class: 'field' + (o.wide ? ' wide' : '') }, h('label', { for: id, text: label }), s, o.hint ? h('p', { class: 'hint', text: o.hint }) : null);
}
function colour(label, value, fallback, set) {
  const id = 'sk' + Math.random().toString(36).slice(2, 8);
  const c = h('input', { type: 'color', value: value || fallback, 'aria-label': label + ' (colour wheel)' }), t = h('input', { id, type: 'text', value: value || '', placeholder: fallback, class: 'sk-plain', style: 'width:110px' });
  c.addEventListener('input', () => { t.value = c.value; set(c.value); });
  t.addEventListener('change', () => { const v = t.value.trim().toLowerCase(); if (/^#[0-9a-f]{6}$/.test(v)) { c.value = v; set(v); } else if (!v) set(''); });
  const sw = h('div', { class: 'sk-sw' }, ...((Store.draft && Store.draft.theme.swatches) || []).filter((s) => /^#[0-9a-f]{6}$/i.test(s.hex)).map((s) =>
    h('button', { type: 'button', title: s.name || s.hex, 'aria-label': 'Use ' + (s.name || s.hex), style: 'background:' + s.hex, onclick: () => { c.value = s.hex; t.value = s.hex.toLowerCase(); set(s.hex.toLowerCase()); } })));
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), h('div', { class: 'sk-colour' }, c, t), sw);
}
const check = (label, value, set) => { const c = h('input', { type: 'checkbox', checked: !!value, onchange: () => set(c.checked) }); return h('label', { class: 'toggle' }, c, label); };

/* ---------- a site at the main address (mainsite.js) ---------- */
async function makeMain(s) {
  const r = await readSite(s.id); if (!r || !r.draft) { toast("Couldn't read the site. Check the connection."); return; }
  const next = normalize(r.draft), w = takeOverWords(Store.draft, next);
  askConfirm({ msg: 'Put "' + s.name + '" in the place of today’s main website? Goes from the draft: ' + w.goes.join(', ') + '. Comes in: ' + w.comes.join(', ') + ' and its design. Services it doesn’t show stay in the list, Hidden for now. The Library, clients, presentations, Social and the team board stay.'
    + (w.comingSoon ? ' Your Coming soon page stays switched on, so visitors see it first.' : '') + ' Visitors see nothing of this until you press Publish, and the draft as it is now is saved in Backups and versions.',
  yesLabel: 'Put it in the draft', noLabel: 'Keep today’s', yes: async () => {
    const ok = await replaceDraft(takeOver(Store.draft, next), 'Before "' + s.name.slice(0, 50) + '" became the main website'); if (!ok) { toast("Couldn't do it. Nothing was changed."); return; }
    Admin.sel = {}; touch({ theme: true }); updateTop(); toast('"' + s.name + '" is now the draft of the main website. Look at it with Preview, then Publish.'); openPanel('pages'); } });
}

/* ---------- the list of sites ---------- */
function sitesCard(redraw) {
  const here = Store.siteId;
  const row = (id, name, meta, actions, on) => h('div', { class: 'sk-site' + (on ? ' on' : '') },
    h('div', { class: 'sk-site-t' }, h('b', { text: name }), on ? h('span', { class: 'sk-here', text: 'You are editing this site' }) : null, h('span', { class: 'mono', text: meta })), h('div', { class: 'sk-site-a' }, ...actions));
  const list = h('div', { class: 'sk-sites' });
  list.append(row('', 'Dorma', 'Default site · ' + shortUrl(rootUrl()), [
    here ? h('a', { class: 'btn sm', href: studioUrl(''), text: 'Open its studio' }) : null,
    h('a', { class: 'btn sm', href: visitUrl(''), target: '_blank', rel: 'noopener', text: 'View site' })], !here));
  (SP.sites || []).forEach((s) => {
    const b = builtSite(SP.built, s.id), own = siteOwnUrl(rootUrl(), s.id);
    const stale = b && s.published_at && Date.parse(s.published_at) > Date.parse(b.published_at || '');
    const addr = !s.hasLive ? 'Its own address ' + shortUrl(own) + ' is made after the first Publish'
      : b ? shortUrl(own) + (stale ? ' · the newest Publish shows there in a few minutes' : '')
      : 'Own address ' + shortUrl(own) + ' is being made (a few minutes after Publish) · until then ?site=' + s.id;
    const meta = [typeName(s.kind), s.hasLive ? 'Published ' + when(s.published_at) : 'Not published yet', s.kb + ' KB', addr].filter(Boolean).join(' · ');
    const ren = SP.rename[s.id];
    const actions = ren != null ? [
      h('input', { type: 'text', value: ren, 'aria-label': 'New name', oninput: (e) => { SP.rename[s.id] = e.target.value; } }),
      h('button', { class: 'btn sm primary', type: 'button', text: 'Save name', onclick: async () => { const n = String(SP.rename[s.id] || '').trim(); if (!n) return; if (await renameSite(s.id, n)) { delete SP.rename[s.id]; await refresh(); redraw(); toast('Renamed.'); } else toast("Couldn't rename it. Check the connection."); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Cancel', onclick: () => { delete SP.rename[s.id]; redraw(); } })] : [
      s.id !== here ? h('a', { class: 'btn sm primary', href: studioUrl(s.id), text: 'Open its studio' }) : null,
      h('a', { class: 'btn sm', href: visitUrl(s.id), target: '_blank', rel: 'noopener', text: s.hasLive ? 'View site' : 'View (not published)' }),
      Store.isOwner ? h('button', { class: 'btn sm', type: 'button', text: 'Rename', onclick: () => { SP.rename[s.id] = s.name; redraw(); } }) : null,
      Store.isOwner && s.hasPrev ? h('button', { class: 'btn sm', type: 'button', text: 'Back to the last Publish', title: 'Visitors see the version before the last Publish again; the draft goes back to it too',
        onclick: () => askConfirm({ msg: 'Go back to the version of "' + s.name + '" before its last Publish? The draft changes to it too.', yesLabel: 'Go back', noLabel: 'Keep', yes: async () => { if (await unpublishSite(s.id, true)) { await refresh(); redraw(); toast('Done. Visitors see the earlier version.'); if (s.id === here) location.reload(); } else toast("Couldn't do it. Check the connection."); } }) }) : null,
      Store.isOwner && s.hasLive ? h('button', { class: 'btn sm', type: 'button', text: 'Take off line', title: 'Visitors see "not published" until the next Publish',
        onclick: () => askConfirm({ msg: 'Take "' + s.name + '" off line? Visitors see "This website is not published yet" until you publish it again. The draft stays.', yesLabel: 'Take off line', noLabel: 'Keep it live', yes: async () => { if (await unpublishSite(s.id, false)) { await refresh(); redraw(); toast('The site is off line.'); } else toast("Couldn't do it. Check the connection."); } }) }) : null,
      !here && (Store.isOwner || Store.mode === 'local') ? h('button', { class: 'btn sm', type: 'button', text: 'Make it the main website', title: 'Its pages and design take the place of Dorma’s, in the draft', onclick: () => makeMain(s) }) : null,
      Store.isOwner || Store.mode === 'local' ? h('button', { class: 'btn sm', type: 'button', text: 'Download a copy', title: 'The whole site as a file. New site from a file brings it back', onclick: () => downloadSite(s) }) : null,
      Store.isOwner && s.id !== here ? h('button', { class: 'btn sm danger', type: 'button', text: 'Delete',
        onclick: () => askConfirm({ msg: 'Delete the site "' + s.name + '" (' + s.id + ')? Its pages, draft and live copy are removed. Press Download a copy first if you may want it back.', yesLabel: 'Delete', yes: async () => { if (await deleteSite(s.id)) { await refresh(); redraw(); toast('Deleted.'); } else toast("Couldn't delete it."); } }) }) : null];
    list.append(row(s.id, s.name || s.id, meta, actions, s.id === here));
  });
  const note = sitesWhere === 'missing' ? h('p', { class: 'role-note', html: IC.eye + '<span>Extra sites need a database step that is added automatically when this update is merged. Until then this list stays empty.</span>' })
    : Store.mode === 'local' ? h('p', { class: 'hint', text: 'Offline studio: new sites are kept in this browser only.' }) : null;
  return card('Your websites', h('p', { class: 'adm-intro', text: 'Every site here uses this studio and the same free database. Each has its own pages, colours, Library list and Publish, and its own address: ' + shortUrl(siteOwnUrl(rootUrl(), 'name')) + ', made a few minutes after its first Publish. For a domain of its own (www.client.com), use Client hosting and pick the site there.' }),
    note, list,
    isSystem(here) ? null : Store.isOwner || Store.mode === 'local' ? h('button', { class: 'btn primary', type: 'button', html: IC.plus + 'New site', onclick: () => { SP.wiz = blankWizard(); redraw(); } }) : h('p', { class: 'hint', text: 'Only the owner can make new sites.' }));
}

/* ---------- placeholder words left on this site ---------- */
function placeholdersCard() {
  const D = Store.draft, groups = placeholderGroups(D), kit = D.site && D.site.kit;
  if (!kit && !groups.length) return null;
  const n = groups.reduce((a, g) => a + g.texts.length, 0);
  const list = h('div', { class: 'sk-ph' });
  groups.slice(0, 60).forEach((g) => list.append(h('div', { class: 'sk-ph-row' }, h('div', {}, h('b', { text: g.where }), h('span', { text: g.texts.map((t) => '[' + t + ']').join('  ') })),
    h('button', { class: 'btn sm', type: 'button', text: 'Go there', onclick: () => goToSlot(g.go) }))));
  const warn = kit && kit.placeholders;
  return card('Words to replace' + (n ? ' (' + n + ')' : ''),
    h('p', { class: 'adm-intro', text: n ? 'Words in [square brackets] came with the kit. Replace them with your own (or hide the part). ' + (warn ? 'Publish reminds you while any are left.' : '') : 'No placeholder words left. Well done.' }),
    n ? list : null,
    warn != null ? check('Remind me before Publish while words in [brackets] are left', !!warn, (v) => { D.site.kit.placeholders = v; import('./admin').then((m) => m.touch()); }) : null);
}

/* ---------- kits ---------- */
function kitsCard(redraw) {
  const grid = h('div', { class: 'sk-kits' });
  BUILTIN_KITS.forEach((k) => grid.append(h('div', { class: 'sk-kit' }, kitPicture(k), h('b', { text: typeName(k.type) }), h('span', { class: 'hint', text: kitPages(k).join(' · ') }))));
  const saved = h('div', { class: 'sk-sites' });
  (SP.kits || []).forEach((k) => saved.append(h('div', { class: 'sk-site' }, h('div', { class: 'sk-site-t' }, h('b', { text: k.name }), h('span', { class: 'mono', text: [typeName(k.kind), when(k.created_at), k.kb + ' KB'].join(' · ') }), k.note ? h('span', { class: 'hint', text: k.note }) : null),
    h('div', { class: 'sk-site-a' }, Store.isOwner ? h('button', { class: 'btn sm danger', type: 'button', text: 'Delete', onclick: () => askConfirm({ msg: 'Delete the kit "' + k.name + '"? Sites made from it stay as they are.', yesLabel: 'Delete', yes: async () => { if (await deleteKit(k.id)) { await refresh(); redraw(); } else toast("Couldn't delete it."); } }) }) : null))));
  const S = SP.saveKit;
  const form = S ? h('div', { class: 'sk-form' },
    input('Kit name', S.name, (v) => { S.name = v; }, { placeholder: 'e.g. Dorma agency layout' }),
    select('Site type', S.kind, SITE_TYPES.filter((t) => t[0] !== 'saved').map((t) => [t[0], t[1]]), (v) => { S.kind = v; }),
    input('Note (optional)', S.note, (v) => { S.note = v; }, { wide: true, placeholder: 'What it is good for' }),
    check('Keep the blog posts', S.posts, (v) => { S.posts = v; }), check('Keep the products', S.products, (v) => { S.products = v; }),
    h('div', { class: 'skw-nav' }, h('button', { class: 'btn primary', type: 'button', text: 'Save the kit', onclick: async (e) => {
      if (!S.name.trim()) { toast('Give the kit a name.'); return; }
      e.currentTarget.disabled = true;
      const cfg = kitFromSite(Store.draft, { keepPosts: S.posts, keepProducts: S.products });
      const err = await saveKit(S.name.trim(), S.kind, S.note.trim(), cfg);
      if (err) { toast(err); e.currentTarget.disabled = false; return; }
      SP.saveKit = null; await refresh(); redraw(); toast('Saved. It is offered in the New site wizard.'); } }),
    h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: () => { SP.saveKit = null; redraw(); } }))) : null;
  return card('Kits',
    h('p', { class: 'adm-intro', text: 'A kit is a whole site to start from. The five built-in kits have about five pages each, words to replace in [brackets] and pictures that fill themselves from the Library. Save any site as a kit, Dorma included, to start new sites from it.' }),
    grid,
    h('h3', { class: 'sk-h3', text: 'Saved kits' }),
    (SP.kits || []).length ? saved : h('p', { class: 'hint', text: 'None yet.' }),
    form || (Store.isOwner || Store.mode === 'local' ? h('button', { class: 'btn', type: 'button', text: 'Save this site as a kit', onclick: () => { SP.saveKit = { name: (P(Store.draft.site.brand) || 'Site') + ' layout', kind: (Store.siteInfo && Store.siteInfo.kind !== 'saved' && Store.siteInfo.kind) || 'company', note: '', posts: false, products: false }; redraw(); } }) : null));
}

/* ---------- the wizard ---------- */
const STEPS = ['Kit', 'Brand', 'Services', 'Pictures', 'Address and check'];
/** Saves a new site as a draft. Its pictures are Dorma's stored files, or get their own copies in the new site's folder. */
async function saveNew(id, name, kind, kit, cfg, share) {
  const api = media();
  if (api) { const r = await makeOwnCopies(cfg, (p) => ownsMediaPath(p, id) || (share && ownsMediaPath(p, '')), (p) => api.copy(p, id));
    if (r.failed) return r.failed + " pictures couldn't be copied into the new site's folder. Check the connection and try again."; }
  if (share) markShared(cfg);
  return createSite(id, name, kind, kit, cfg);
}
function wizard(redraw) {
  const W = SP.wiz, D = Store.draft;
  const builtin = W.kit && W.kit.kind === 'builtin' ? kitById(W.kit.id) : null;
  const steps = builtin || !W.kit ? STEPS : STEPS.filter((s) => s !== 'Pictures' && s !== 'Services');
  const stepName = steps[W.step - 1];
  const bar = h('ol', { class: 'sk-steps' }, ...steps.map((s, i) => h('li', { class: i + 1 === W.step ? 'on' : i + 1 < W.step ? 'done' : '', text: (i + 1) + '. ' + s })));
  const go = (n) => { W.step = n; W.error = ''; redraw(); scrollTo(0, 0); };
  const body = h('div', { class: 'sk-wiz-body' }), add = (...k) => body.append(...k.filter((x) => x != null));

  if (stepName === 'Kit') {
    const pick = (kit) => { W.kit = kit; W.slots = null; go(2); };
    const grid = h('div', { class: 'sk-kits pick' });
    BUILTIN_KITS.forEach((k) => grid.append(h('button', { type: 'button', class: 'sk-kit' + (W.kit && W.kit.id === k.id ? ' on' : ''), onclick: () => pick({ kind: 'builtin', id: k.id }) },
      kitPicture(k), h('b', { text: typeName(k.type) }), h('span', { class: 'sk-kit-n', text: k.hint }), h('span', { class: 'hint', text: kitPages(k).join(' · ') }))));
    const others = h('div', { class: 'sk-kits pick' });
    others.append(h('button', { type: 'button', class: 'sk-kit' + (W.kit && W.kit.kind === 'copy' ? ' on' : ''), onclick: () => pick({ kind: 'copy', id: 'copy', name: 'Copy of ' + (P(D.site.brand) || 'this site') }) },
      h('div', { class: 'sk-thumb sk-copy', html: '<span>⧉</span>' }), h('b', { text: 'Copy this site' }), h('span', { class: 'sk-kit-n', text: 'Every page, pop-up, flow, colour and Library picture of ' + (P(D.site.brand) || 'this site') + ', with the new brand on it.' })));
    (SP.kits || []).forEach((k) => others.append(h('button', { type: 'button', class: 'sk-kit' + (W.kit && W.kit.id === k.id ? ' on' : ''), onclick: () => pick({ kind: 'saved', id: k.id, name: k.name }) },
      h('div', { class: 'sk-thumb sk-copy', html: '<span>' + esc((k.name || '?').slice(0, 1).toUpperCase()) + '</span>' }), h('b', { text: k.name }), h('span', { class: 'sk-kit-n', text: k.note || typeName(k.kind) }))));
    add(h('p', { class: 'adm-intro', text: 'Pick the kind of site and its starting pages. Everything can be changed afterwards, like any page in the studio.' }), grid,
      h('h3', { class: 'sk-h3', text: 'Or start from a whole site' }), others);
  }

  if (stepName === 'Brand') {
    const B = W.brand, k = builtin, fb1 = (k && k.colours.accent) || D.theme.accent || '#2f7df6', fb2 = (k && k.colours.second) || '#ffc93c';
    const logoBox = h('div', { class: 'sk-logo' });
    const drawLogo = () => { logoBox.textContent = ''; const n = B.logo ? mediaNode(D, B.logo, { w: 240, hh: 120, thumb: true }) : null;
      logoBox.append(n || h('span', { class: 'hint', text: 'No logo: the header shows the name as text.' }),
        h('button', { class: 'btn sm', type: 'button', text: B.logo ? 'Change' : 'Pick from the Library', onclick: () => { const drawer = h('div', { class: 'sk-drawer' }); logoBox.append(drawer);
          drawer.append(libBrowser({ current: B.logo, kinds: ['image'], onPick: (m) => { B.logo = m.id; drawLogo(); }, onClose: () => drawer.remove() })); } }),
        ...(B.logo ? [h('button', { class: 'btn sm', type: 'button', text: 'No logo', onclick: () => { B.logo = ''; drawLogo(); } })] : [])); };
    drawLogo();
    const nameIn = input('Name (English)', B.name, (v) => { B.name = v; if (!W.idEdited) W.id = ''; }, { placeholder: 'e.g. Al Noor Clinic' });
    add(h('div', { class: 'sk-form' },
      nameIn, input('Name (Arabic)', B.nameAr, (v) => { B.nameAr = v; }, { dir: 'rtl', placeholder: 'مثال: عيادة النور' }),
      input('Short line (English)', B.line, (v) => { B.line = v; }, { wide: true, placeholder: 'What the business does, in a few words', hint: 'Used for search engines and the AI writing notes.' }),
      input('About the business (for the AI, optional)', B.about, (v) => { B.about = v; }, { area: true, wide: true, placeholder: 'A few facts: services, place, since when, who it helps. Write AI fills the [placeholder] words from this later.' }),
      h('div', { class: 'field wide' }, h('label', { text: 'Logo (optional)' }), logoBox, h('p', { class: 'hint', text: 'From this site\'s Library. Add more logo versions later under Design → Header, logo and menus → Logo.' })),
      colour('Main colour', B.colour, fb1, (v) => { B.colour = v; }), colour('Second colour', B.colour2, fb2, (v) => { B.colour2 = v; }),
      select('Languages', B.languages, [['both', 'English and Arabic'], ['en', 'English only'], ['ar', 'Arabic only']], (v) => { B.languages = v; redraw(); }),
      B.languages === 'both' ? select('Opens in', B.defaultLang, [['en', 'English'], ['ar', 'Arabic']], (v) => { B.defaultLang = v; }) : null,
      input('Phone', B.phone, (v) => { B.phone = v; }, { mono: true, placeholder: '+971 …' }), input('WhatsApp (optional)', B.whatsapp, (v) => { B.whatsapp = v; }, { mono: true, placeholder: '+971 …' }),
      input('Email', B.email, (v) => { B.email = v; }, { mono: true, placeholder: 'hello@…' }), input('Address', B.address, (v) => { B.address = v; }, { wide: true, placeholder: 'Street, city' }),
      !builtin ? h('div', { class: 'field wide sk-checks' },
        check('Keep the colours of ' + (W.kit.name || 'the copy') + ' (untick to use the two colours above)', W.keepColours, (v) => { W.keepColours = v; }),
        check('Keep the blog posts', W.keepPosts, (v) => { W.keepPosts = v; }), check('Keep the products', W.keepProducts, (v) => { W.keepProducts = v; })) : null,
      sheetChoice(W, redraw)));
  }

  if (stepName === 'Services') add(systemChoice(W));

  if (stepName === 'Pictures') {
    if (!W.slots) W.slots = guessSlots(D, builtin);
    const cats = (D.categories || []).filter((c) => c && !c.hidden);
    const opts = [['', 'Empty for now (I\'ll upload pictures later)'], ...cats.map((c) => [c.id, (c.parent ? '— ' : '') + P(c.label) + ' (' + categoryCount(D, c.id) + ')'])];
    const rows = h('div', { class: 'sk-slots' });
    kitSlots(builtin).forEach((s) => {
      const strip = h('div', { class: 'sk-strip' });
      const drawStrip = () => { strip.textContent = ''; const id = W.slots[s.key];
        if (!id) { strip.append(h('span', { class: 'hint', text: 'A new category "' + s.label + '" is made. Until it has pictures, a generated background shows.' })); return; }
        const fam = catFamily(D, id);
        const pics = (D.media || []).filter((m) => m && !m.hidden && m.kind === 'image' && fam.has(m.category)).slice(0, 8);
        pics.forEach((m) => { const n = mediaNode(D, m.id, { w: 120, hh: 90, thumb: true }); if (n) strip.append(h('span', { class: 'sk-pic' }, n)); });
        if (!pics.length) strip.append(h('span', { class: 'hint', text: 'No pictures in this category yet.' })); };
      drawStrip();
      rows.append(h('div', { class: 'sk-slot' }, select(s.label, W.slots[s.key] || '', opts, (v) => { W.slots[s.key] = v; drawStrip(); }, { wide: true }), strip));
    });
    add(h('p', { class: 'adm-intro', text: 'Each picture place of the kit fills itself from one Library category: carousels, page headers, cards, tile grids and photo grids. Pictures nobody uses yet come first. The chosen categories and their pictures are copied into the new site\'s Library list (the files stay where they are). Change any of it later under Pages and content → Services and categories, or Freeze a part to keep its pictures.' }), rows);
  }

  if (stepName === 'Address and check') {
    const taken = (SP.sites || []).map((s) => s.id);
    if (!W.idEdited || !W.id) W.id = siteIdFrom(W.brand.name, taken);
    const okId = siteIdOk(W.id) && !taken.includes(W.id);
    const pages = builtin ? kitPages(builtin) : [];
    add(h('div', { class: 'sk-form' },
      input('Site address word', W.id, (v) => { W.id = v.toLowerCase().trim(); W.idEdited = true; }, { mono: true, hint: 'Small letters, numbers and dashes. After the first Publish the site is at ' + siteOwnUrl(rootUrl(), W.id || 'name') + '.' })),
      !okId ? h('p', { class: 'role-note', html: IC.eye + '<span>' + esc(taken.includes(W.id) ? 'A site already uses "' + W.id + '". Pick another word.' : 'Use 3 to 40 small letters, numbers or dashes (not "dorma").') + '</span>' }) : null,
      h('dl', { class: 'sk-sum' },
        h('dt', { text: 'Starts from' }), h('dd', { text: builtin ? typeName(builtin.type) + ' kit' : W.kit.name || 'A copy' }),
        h('dt', { text: 'Name' }), h('dd', { text: [W.brand.name || '(no name)', W.brand.nameAr].filter(Boolean).join(' · ') }),
        h('dt', { text: 'Languages' }), h('dd', { text: { both: 'English and Arabic', en: 'English', ar: 'Arabic' }[W.brand.languages] }),
        pages.length ? h('dt', { text: 'Pages' }) : null, pages.length ? h('dd', { text: pages.join(' · ') }) : null,
        W.sys && W.sys.set.size ? h('dt', { text: 'From Dorma X' }) : null, W.sys && W.sys.set.size ? h('dd', { text: W.sys.set.size + ' services and folders' }) : null,
        builtin ? h('dt', { text: 'Pictures' }) : null, builtin ? h('dd', { text: kitSlots(builtin).map((s) => s.label + ': ' + (W.slots[s.key] ? P(((D.categories || []).find((c) => c.id === W.slots[s.key]) || {}).label) || W.slots[s.key] : 'empty for now')).join(' · ') }) : null),
      Store.siteId ? null : filesChoice(W.share !== false, (v) => { W.share = v; }, !!W.busy),
      h('p', { class: 'hint', text: 'The site is made as a draft. Nothing is public until you press Publish in its studio. Dorma does not change.' }));
    W._okId = okId;
  }
  if (W.error) add(h('p', { class: 'role-note', html: IC.eye + '<span>' + esc(W.error) + '</span>' }));

  const last = W.step === steps.length;
  const nav = h('div', { class: 'skw-nav' },
    h('button', { class: 'btn', type: 'button', text: W.step === 1 ? 'Cancel' : 'Back', onclick: () => { if (W.step === 1) { SP.wiz = null; redraw(); } else go(W.step - 1); } }),
    W.step > 1 ? h('button', { class: 'btn primary', type: 'button', disabled: W.busy, text: last ? (W.busy ? 'Making the site…' : 'Create the site') : 'Next', onclick: async () => {
      if (stepName === 'Brand' && !W.brand.name.trim()) { W.error = 'The site needs a name.'; redraw(); return; }
      if (!last) { go(W.step + 1); return; }
      if (!W._okId) return;
      W.busy = true; W.error = ''; redraw();
      try {
        let cfg;
        if (builtin) cfg = buildFromKit(normalize(null), D, { kit: builtin.id, brand: W.brand, slots: W.slots || {} });
        else {
          const from = W.kit.kind === 'copy' ? clone(D) : await kitConfig(W.kit.id);
          if (!from) throw new Error("Couldn't read the kit. Check the connection.");
          cfg = buildFromCopy(normalize(from), { brand: W.brand, keepColours: W.keepColours, keepPosts: W.keepPosts, keepProducts: W.keepProducts, name: W.kit.name });
        }
        cfg = normalize(cfg);
        if (sizeKB(cfg) > 4000) throw new Error('This site is very large (' + sizeKB(cfg) + ' KB). Leave out the blog posts or products and try again.');
        const sys = builtin && W.sys && W.sys.set.size ? SysLib.src || (await loadSystem(true)) : null;
        if (W.sheet || sys) startWith(cfg, sys, { ids: sys ? W.sys.set : [], words: !!(W.sys && W.sys.words), writer: !!(W.sys && W.sys.writer), sheet: W.sheet && W.sheet.got });
        const err = await saveNew(W.id, W.brand.name.trim(), builtin ? builtin.type : 'saved', builtin ? builtin.id : W.kit.kind === 'copy' ? 'copy' : W.kit.id, cfg, W.share !== false && !Store.siteId);
        if (err) throw new Error(err);
        W.made = W.id; W.busy = false; await refresh(); redraw();
      } catch (e) { W.busy = false; W.error = (e && e.message) || "Couldn't make the site."; redraw(); }
    } }) : null);

  if (W.made) return card('New site made', h('p', { class: 'adm-intro', text: '"' + W.brand.name + '" is ready as a draft. Open its studio to look at every page in the Live preview, replace the words in [brackets], then Publish.' }),
    h('div', { class: 'skw-nav' }, h('a', { class: 'btn primary', href: studioUrl(W.made), text: 'Open its studio' }), h('button', { class: 'btn', type: 'button', text: 'Back to the list', onclick: () => { SP.wiz = null; redraw(); } })));
  return card('New site · ' + stepName, bar, body, nav);
}

export function panelSites(body) {
  const redraw = () => { const y = scrollY; body.textContent = ''; draw(); requestAnimationFrame(() => scrollTo(0, y)); };
  const draw = () => {
    if (SP.wiz) { body.append(wizard(redraw)); return; }
    body.append(dormaXCard(async (again) => { if (again) { await refresh(); switcherSites = null; } redraw(); }));
    const ph = isSystem(Store.siteId) ? null : placeholdersCard(); if (ph) body.append(ph);
    body.append(sitesCard(redraw));
    if (!isSystem(Store.siteId) && (Store.isOwner || Store.mode === 'local')) body.append(card('New site from a plan', h('p', { class: 'adm-intro', text: 'Answer one list of questions about a company, here or in a file you fill in outside, and get a whole draft website.' }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: 'Start from a plan', onclick: async () => { const [m, a] = await Promise.all([import('./sitemakerpanel'), import('./admin')]); m.startPlan(); a.openPanel('davinci'); } }))));
    if (!Store.siteId && (Store.isOwner || Store.mode === 'local')) body.append(fromFileCard({ taken: () => (SP.sites || []).map((s) => s.id), save: (id, name, kind, kit, cfg) => saveNew(id, name, kind, kit, normalize(cfg), true), studioUrl, done: async () => { await refresh(); switcherSites = null; redraw(); } }));
    if (!isSystem(Store.siteId)) body.append(kitsCard(redraw));
  };
  if (SP.sites == null) { body.append(h('p', { class: 'hint', text: 'Loading your sites…' })); void refresh().then(() => { body.textContent = ''; draw(); }); return; }
  draw();
  void refresh().then(() => { if (!SP.wiz && body.isConnected) { body.textContent = ''; draw(); } });
}

/* ---------- the site switcher at the top of the studio's side bar ---------- */
let switcherSites = null;
export function siteSwitcher(openSites) {
  const wrap = h('div', { class: 'sk-switch' });
  const draw = () => {
    wrap.textContent = '';
    const cur = Store.siteId, curName = cur ? (Store.siteInfo && Store.siteInfo.name) || cur : 'Dorma';
    const s = h('select', { 'aria-label': 'Site you are editing', title: 'Site you are editing', onchange: () => {
      const v = s.value; if (v === '__new') { s.value = cur; openSites(true); return; } if (v === '__all') { s.value = cur; openSites(false); return; }
      if (v !== cur) location.href = studioUrl(v); } },
      SystemSite.row || isSystem(cur) ? h('option', { value: SYSTEM_ID, text: SYSTEM_NAME + ' (shared parts)', selected: isSystem(cur) }) : null,
      h('option', { value: '', text: 'Dorma', selected: !cur }),
      ...(switcherSites || (cur && !isSystem(cur) ? [{ id: cur, name: curName }] : [])).map((x) => h('option', { value: x.id, text: x.name || x.id, selected: x.id === cur })),
      h('option', { value: '__all', text: 'All sites and kits…' }),
      (Store.isOwner || Store.mode === 'local') && !isSystem(cur) ? h('option', { value: '__new', text: '＋ New site…' }) : null);
    wrap.append(h('span', { class: 'mono', text: 'Site' }), s);
    wrap.classList.toggle('other', !!cur);
  };
  draw();
  if (switcherSites == null) void listSites().then((l) => { switcherSites = l.map((x) => ({ id: x.id, name: x.name })); draw(); });
  return wrap;
}
/** Starts the New site wizard (from the switcher). */
export function startWizard() { SP.wiz = blankWizard(); }
