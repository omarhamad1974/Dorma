/* Debug mode on the site (what it finds: debugmode.js; the switch: debugswitch.js). Loaded only when it is on, for a
   signed-in editor, on the live site and on the studio's full page draft preview, never in the small preview frames.
   The name labels (namelabelsite.js) draw the tags; here a tag opens a card, and a bar at the bottom sums the page up. */
import './debugsite.css';
import { h, $$, mediaUrl, modelThumb } from './core';
import { Store } from './store';
import { FROM_WORDS } from './settingsource';
import { hexOk, valueWords } from './sourcewords';
import { setDebug } from './debugswitch';
import { openStudio } from './namelabelsite';
import { filledSite, findings, sectionFacts, hostFacts, notShown, HOW_WORDS } from './debugmode';

let card = null, back = null;
function closeCard() { if (card) card.remove(); card = null; $$('.dbg-pick').forEach((n) => n.classList.remove('dbg-pick')); if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }

const goBtn = (go, text = 'Open') => (go ? h('button', { type: 'button', class: 'dbg-go', text, onclick: () => { closeCard(); openStudio(go); } }) : null);
const row = (kids, go, words) => h('li', {}, h('div', { class: 'dbg-t' }, kids), goBtn(go, words));
const part = (title, rows) => (rows.length ? h('section', {}, h('p', { class: 'dbg-h', role: 'heading', 'aria-level': '3', text: title }), h('ul', {}, rows)) : null);
const issueRow = (x, where) => row([h('b', { class: 'dbg-' + x.level, text: x.level === 'error' ? 'Broken' : 'To fix' }), h('span', { text: x.title }), h('small', { text: (where && x.where ? x.where + '. ' : '') + (x.detail || '') })], x.go, 'Fix it');
const settingRow = (r, host, go) => row([h('span', {}, r.label + ': ', r.how === 'color' && hexOk(r.value) ? h('i', { class: 'dbg-sw', style: 'background:' + r.value }) : null, h('strong', { text: valueWords(r, r.value) })), h('small', { text: 'From: ' + FROM_WORDS[r.from] })],
  r.from === 'section' ? go : r.from === 'site' ? { panel: r.tab } : host.kind === 'modal' ? { panel: 'modals', sel: host.id } : { panel: 'pages', sel: host.id });
function thumb(cfg, id) { const m = (cfg.media || []).find((x) => x && x.id === id); if (!m) return null; const src = m.kind === 'image' ? mediaUrl(m) : m.kind === 'model' ? modelThumb(m) : ''; return src ? h('img', { src, alt: '', loading: 'lazy' }) : null; }
const pictureRow = (cfg, p) => h('li', {}, thumb(cfg, p.id), h('div', { class: 'dbg-t' }, h('span', { text: p.category + (p.name ? ' › ' + p.name : '') }), h('small', { text: HOW_WORDS[p.how] + '. ' + (p.marked ? 'Marked For the website.' : 'Not marked For the website.') })), goBtn(p.go));

function show(title, sub, go, parts, from) {
  closeCard(); back = from || null;
  const x = h('button', { type: 'button', class: 'dbg-x', 'aria-label': 'Close', text: '✕', onclick: closeCard });
  card = h('div', { class: 'dbg-card', role: 'dialog', 'aria-label': 'Debug mode: ' + title, lang: 'en', dir: 'ltr', 'data-lenis-prevent': '' },
    h('header', {}, h('div', {}, h('b', { text: title }), h('small', { text: sub })), goBtn(go, 'Open in the studio'), x), h('div', { class: 'dbg-body' }, parts.filter(Boolean)));
  /* the site's own keys (pop-ups, carousels) stay out of it */
  card.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') closeCard(); });
  document.body.append(card); x.focus({ preventScroll: true });
}

/** One reading of the settings for the page or pop-up on the screen. */
function reader(host, state) {
  const cfg = (state.preview ? Store.draft : Store.live) || Store.live, filled = filledSite(cfg), issues = findings(cfg);
  return { cfg, filled, issues, facts: (id) => sectionFacts(cfg, host, id, { filled, issues }) };
}

function sectionCard(R, host, f, from) {
  const near = f.settings.filter((r) => r.from !== 'site'), site = f.settings.filter((r) => r.from === 'site');
  show(f.name, [f.type, 'saved as ' + f.id].filter(Boolean).join(' · '), f.go, [
    part('To fix', f.issues.map((x) => issueRow(x))),
    part('Words and content', f.content.map((r) => row(h('span', { text: r.text }), r.go))),
    part('Pictures', f.pictures.map((p) => pictureRow(R.cfg, p))),
    part('Look settings changed here', near.map((r) => settingRow(r, host, f.go))),
    near.length ? null : h('p', { class: 'dbg-note', text: 'No look setting is changed on this section or its ' + (host.kind === 'modal' ? 'pop-up' : 'page') + ': it follows the site style.' }),
    site.length ? h('details', {}, h('summary', { text: 'From the site style (' + site.length + ')' }), h('ul', {}, site.map((r) => settingRow(r, host, f.go)))) : null,
    part('Hidden inside it', f.hidden.map((t) => row(h('span', { text: t }), f.go))),
  ], from);
}

/* The tags the name labels drew: a tap opens the card; a red number says how many things to fix. */
function takeTags(R, host, root) {
  let n = 0;
  $$('[data-sid]', root).forEach((el) => {
    const tag = [...el.children].find((c) => c.matches('.nm-tag:not(.nm-flow)')); if (!tag) return;
    const f = R.facts(el.dataset.sid); n += f.issues.length;
    if (f.issues.length) { tag.classList.add('dbg-bad'); tag.append(h('em', { class: 'dbg-n', text: String(f.issues.length), title: f.issues.length + ' to fix' })); }
    tag.title = 'Where it comes from and what to fix';
    tag.setAttribute('role', 'button');
    tag.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); sectionCard(R, host, f, tag); el.classList.add('dbg-pick'); }, true);
  });
  return n;
}

/** The host's own card: its problems, what is not shown, what opens it, and its own look settings. */
function hostCard(R, host, H, off, all, state, from) {
  show(H.name, (host.kind === 'modal' ? 'Pop-up' : 'Page') + ' · ' + (state.preview ? 'draft' : 'live site'), H.go, [
    state.preview ? null : h('p', { class: 'dbg-note', text: 'This is the live site. The studio opens your draft, where something may already be fixed and waiting for Publish.' }),
    H.made ? h('p', { class: 'dbg-note', text: H.made }) : null,
    part('To fix', all.map((x) => issueRow(x, true))),
    all.length ? null : h('p', { class: 'dbg-note', text: 'Nothing to fix here.' }),
    part('Pictures', H.pictures.map((p) => pictureRow(R.cfg, p))),
    part('Not shown to visitors', off.map((s) => row([h('span', { text: s.name }), h('small', { text: s.why })], s.go))),
    part('Opened from', H.from.slice(0, 12).map((r) => row(h('span', { text: r.text }), r.go))),
    H.from.length > 12 ? h('p', { class: 'dbg-note', text: 'And ' + (H.from.length - 12) + ' more places: Site map → What opens what.' }) : null,
    part('Look settings of this ' + (host.kind === 'modal' ? 'pop-up' : 'page'), H.settings.map((r) => settingRow(r, host, H.go))),
  ], from);
}
const once = (l) => [...new Map(l.map((x) => [x.id, x])).values()];
const shownIn = (root) => $$('[data-sid]', root).map((el) => el.dataset.sid);

export function debugPage(page, main, state) {
  closeCard();
  const host = { kind: 'page', id: page.id }, R = reader(host, state);
  takeTags(R, host, main);
  if (page.isPost) { bar(page.title || 'Article', { panel: 'blog', sel: page.postId }, 0, 0, null, state); return; }
  const ids = shownIn(main), H = hostFacts(R.cfg, host, R), off = notShown(R.cfg, host, ids, { filled: R.filled, faults: state.faults, preview: state.preview });
  const all = once([...H.issues, ...ids.flatMap((id) => R.facts(id).issues)]);
  bar(H.name, H.go, all.length, off.length, (e) => hostCard(R, host, H, off, all, state, e.currentTarget), state);
}

export function debugModal(md, panel, state) {
  const host = { kind: 'modal', id: md.id }, R = reader(host, state);
  takeTags(R, host, panel);
  const tag = [...panel.children].find((c) => c.matches('.nm-tag.nm-pop-up')); if (!tag) return;
  const ids = shownIn(panel), H = hostFacts(R.cfg, host, R), off = notShown(R.cfg, host, ids, { filled: R.filled, faults: state.faults, preview: state.preview });
  const all = once([...H.issues, ...ids.flatMap((id) => R.facts(id).issues)]);
  if (all.length) { tag.classList.add('dbg-bad'); tag.append(h('em', { class: 'dbg-n', text: String(all.length) })); }
  tag.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); hostCard(R, host, H, off, all, state, tag); }, true);
}

function bar(name, go, bad, off, open, state) {
  document.querySelectorAll('.nm-bar').forEach((n) => n.remove());
  document.body.append(h('div', { class: 'nm-bar dbg-bar', role: 'region', 'aria-label': 'Debug mode (only you see it)', lang: 'en', dir: 'ltr' },
    h('b', { text: 'Debug' }), h('span', { class: 'dbg-name', text: (state.preview ? 'Draft: ' : 'Live: ') + name }),
    open ? h('button', { type: 'button', class: bad ? 'dbg-red' : 'dbg-ok', text: (bad ? bad + ' to fix' : 'Nothing to fix') + (off ? ' · ' + off + ' not shown' : ''), onclick: open }) : h('button', { type: 'button', text: 'Open in the studio', onclick: () => openStudio(go) }),
    h('button', { type: 'button', text: 'Turn off', title: 'Turn debug mode off on this browser (Site basics, or the ⋯ menu in the studio, turns it back on)', onclick: () => { setDebug(false); closeCard(); dispatchEvent(new HashChangeEvent('hashchange')); } })));
}
