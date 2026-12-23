/* ================= STUDIO › PRODUCTS › LOGO ON THE PRODUCTS =================
   Every product in the chosen categories (Giveaways…) goes through one step: place this site's logo on its photo and
   press "Use this for every logo". That place, size and bend is then the default for every visitor's logo
   (logopreview.js, logopreviewsite.js). Until it is done the product stays off the site. The setup lives with the photo in
   cfg.mockups.photos, so Library → Product mockups shares it; the editor is that tab's own (placementEditor). */
import './logosetup.css';
import { h, plain, mediaNode, mediaItem } from './core';
import { Store } from './store';
import { IC, card, toast, touch, fieldsFor, libBrowser, openPanel, advBox, Admin, PICK } from './admin';
import { placementEditor, mkStore } from './mockuppanel';
import { renderMockup } from './mockupdraw';
import { newPhoto, MOCK_LOOKS } from './mockup';
import { PRODUCT_BLANK } from './shop';
import { EXAMPLES, STATE_WORDS, LOGO_DEFAULTS, logoQueue, logoState, logoPhotos, setupOf, readySetup, productsFromPictures } from './logopreview';

const LS = { sel: '', photo: '', adding: false };
const canEdit = () => !Admin.readOnly;
const nameOf = (p) => plain(p.title) || 'Untitled product';

/** The setup record of a photo, made when it has none (the four corners start as a box in the middle). */
function recordFor(D, s, mediaId, label) {
  let r = setupOf(D, mediaId);
  if (!r) { r = { ...newPhoto(mediaId, label), fit: 'fit', scale: 80 }; s.photos.push(r); }
  return r;
}
let test = null;
/** A plain square logo, to check that shapes other than ours sit well too. */
function squareLogo() {
  if (test) return test;
  const c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d');
  g.fillStyle = '#1b2a41'; g.beginPath(); g.arc(200, 200, 195, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = '700 74px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('YOUR', 200, 160); g.fillText('LOGO', 200, 244);
  return (test = { img: c, w: 400, h: 400, light: 0.3, label: 'Test logo' });
}

/** The step for one product: its photos, the placement editor and the button that approves it. */
function setupStep(D, p, done, { next = null } = {}) {
  const wrap = h('div', { class: 'ls-step' }), photos = logoPhotos(D, p);
  if (!photos.length || p.media[0] !== photos[0]) {
    wrap.append(h('p', { class: 'role-note', text: 'Give this product a photo of its own first, as the card picture (Photos and videos, first in the list). Use a photo of the plain product, with no logo on it.' }));
    return wrap;
  }
  const s = mkStore(D), mid = photos.includes(LS.photo) ? LS.photo : photos[0]; LS.photo = mid;
  const redraw = () => { const n = setupStep(D, p, done, { next }); wrap.replaceWith(n); };
  if (photos.length > 1) wrap.append(h('div', { class: 'ls-photos', role: 'group', 'aria-label': 'Photos of this product' }, ...photos.map((id, i) => h('button', { type: 'button', class: 'ls-ph' + (id === mid ? ' on' : ''), 'aria-pressed': String(id === mid),
    onclick: () => { LS.photo = id; redraw(); } }, mediaNode(D, id, { w: 160, hh: 120, thumb: true }) || '', h('small', { text: (i ? 'Photo ' + (i + 1) : 'Card picture') + (readySetup(D, id) ? ' ✓' : '') })))));
  if (!canEdit()) { wrap.append(h('p', { class: 'hint', text: readySetup(D, mid) ? 'The logo is set up on this photo.' : 'The logo is not set up on this photo yet.' })); return wrap; }
  const had = !!setupOf(D, mid), r = recordFor(D, s, mid, plain((mediaItem(D, mid) || {}).label)), logoOnly = { ...s, design: 'logo' };
  const sq = h('canvas', { class: 'ls-sq', 'aria-label': 'The same place with a square logo' });
  const drawSq = () => renderMockup(D, logoOnly, r, { maxSide: 420, canvas: sq, mesh: 8, given: squareLogo() }).catch(() => { /* the editor says why */ });
  const ed = placementEditor(D, logoOnly, r, drawSq, { mode: had ? 'design' : 'corners' });
  const look = h('div');
  const drawLook = () => look.replaceChildren(fieldsFor(r, [['look', 'select', 'Look', { options: MOCK_LOOKS, preview: false }],
    ...(r.look === 'solid' ? [['shade', 'range', 'Photo\'s light and folds on top', { min: 0, max: 1, step: 0.05 }]] : []),
    ['bend', 'range', 'Bend (mugs, cups, bottles)', { min: -1, max: 1, step: 0.01 }], ['wrap', 'range', 'Wrap round (round things)', { min: 0, max: 1, step: 0.01 }],
    ['opacity', 'range', 'How strong the print is', { min: 0.1, max: 1, step: 0.05 }]], (v, k) => { touch(); ed.redraw(); void drawSq(); if (k === 'look') drawLook(); }));
  drawLook(); void drawSq();
  const ready = r.ready === true;
  wrap.append(h('ol', { class: 'ls-how' }, h('li', { text: 'Print area corners: drag the four corners onto the part of the product that takes the logo.' }), h('li', { text: 'Move the design: place and size our logo as you want every logo to look.' }), h('li', { text: 'Press "Use this for every logo".' })),
    h('div', { class: 'mu-ed-cols' }, ed.el, h('div', {}, look, h('p', { class: 'hint', text: 'The same place with a square logo:' }), sq)),
    h('div', { class: 'mk-row' },
      h('button', { type: 'button', class: 'btn primary', text: ready ? 'Saved for every logo ✓' : 'Use this for every logo', disabled: ready, onclick: () => {
        r.ready = true; touch(); const more = photos.find((id) => !readySetup(D, id));
        if (more && more !== mid) toast('Done. The product can show now. Its other photos stay plain until you set them up too.'); else toast('Done. Every logo now follows this on "' + nameOf(p) + '".');
        done(); } }),
      ready ? h('span', { class: 'hint', text: 'Anything you change here is used at once. Publish to put it live.' }) : null,
      next ? h('button', { type: 'button', class: 'btn', text: 'Next product', onclick: next }) : null));
  return wrap;
}

/** The card in Pages and content → Products. */
export function logoCard(D) {
  D.shop.logo = { ...LOGO_DEFAULTS(), ...(D.shop.logo || {}) };
  const L = D.shop.logo, box = h('div', { class: 'ls-box' });
  const draw = () => {
    box.textContent = ''; if (!L.on) return;
    if (!L.cats.length) { box.append(h('p', { class: 'role-note', text: 'Tick the categories whose products carry a logo, for example Giveaways.' })); return; }
    const list = logoQueue(D), left = list.filter((x) => x.state !== 'ready');
    if (canEdit()) {
      const tray = h('div');
      box.append(h('div', { class: 'mk-row' }, h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add products from Library pictures', onclick: () => {
        PICK.q = ''; PICK.use = 'all';
        tray.replaceChildren(libBrowser({ multi: true, addLabel: 'Make products', kinds: ['image'], onClose: () => { tray.textContent = ''; }, onAdd: (ids) => {
          const made = productsFromPictures(D, ids, PRODUCT_BLANK); D.products.push(...made); touch(); if (made[0]) { LS.sel = made[0].id; LS.photo = ''; }
          toast(made.length ? 'Made ' + made.length + (made.length === 1 ? ' product' : ' products') + '. Set up the logo on each, then add names, prices and minimum orders.' : 'Those pictures already have products.'); openPanel('shop'); } })); } }),
      h('span', { class: 'hint', text: 'One product for each picture. Pick photos of plain products, with no logo on them.' })), tray);
    }
    if (!list.length) { box.append(h('p', { class: 'hint', text: 'No products in these categories yet.' })); return; }
    box.append(h('p', { class: left.length ? 'role-note' : 'hint', role: 'status', text: left.length ? left.length + ' of ' + list.length + ' still need the logo setup. They stay off the site until it is done.' : 'All ' + list.length + ' are set up.' }));
    box.append(h('div', { class: 'ls-list' }, ...list.map(({ p, state }) => h('button', { type: 'button', class: 'ls-item' + (LS.sel === p.id ? ' on' : '') + (state === 'ready' ? ' ok' : ''), 'aria-pressed': String(LS.sel === p.id),
      onclick: () => { LS.sel = LS.sel === p.id ? '' : p.id; LS.photo = ''; draw(); } }, h('span', { class: 'ls-pic' }, (p.media[0] && mediaNode(D, p.media[0], { w: 160, hh: 120, thumb: true })) || ''), h('span', { text: nameOf(p) }), h('small', { text: state === 'ready' ? 'Ready ✓' : state === 'photo' ? 'Needs a photo' : 'Logo setup needed' })))));
    const cur = list.find((x) => x.p.id === LS.sel); if (!cur) return;
    const go = (from) => { const rest = logoQueue(D).filter((x) => x.p.id !== from && x.state === 'setup'); LS.sel = rest.length ? rest[0].p.id : ''; LS.photo = ''; draw(); };
    box.append(h('div', { class: 'ls-cur' }, h('h4', { text: 'Logo on: ' + nameOf(cur.p) }), setupStep(D, cur.p, () => { const more = logoPhotos(D, cur.p).find((id) => !readySetup(D, id)); if (more) { LS.photo = more; draw(); } else go(cur.p.id); }, { next: left.some((x) => x.p.id !== cur.p.id && x.state === 'setup') ? () => go(cur.p.id) : null })));
  };
  draw();
  return card('Logo on the products',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Visitors add their own logo and see it on these products. You place our logo once on each product photo; every visitor\'s logo then lands in the same place and size. Visitors can\'t move it.' }),
    fieldsFor(L, [['on', 'toggle', 'Visitors can see their logo on the products'], ['cats', 'categories', 'Categories whose products carry a logo (the ones under them too)', { services: false, noHint: true }],
      ['example', 'select', 'Before a visitor adds a logo, show', { options: EXAMPLES, preview: false }]], () => { touch(); draw(); }),
    advBox(['Words'], fieldsFor(L, [['title', 'text', 'Heading of the bar', { wide: true }], ['text', 'area', 'Line under it', { wide: true, rows: 2 }], ['add', 'text', 'Button'], ['note', 'area', 'Line once a logo is added', { wide: true, rows: 2 }]], () => touch())),
    box);
}

/** The card inside one product: where it stands, and the same step. */
export function logoProductCard(D, p) {
  const state = logoState(D, p); if (state === 'none') return null;
  const box = h('div'), open = h('button', { type: 'button', class: 'btn sm', text: state === 'ready' ? 'Change the logo\'s place' : 'Set up the logo', onclick: () => { LS.photo = ''; if (box.children.length) { box.textContent = ''; return; } show(); } });
  const show = () => box.replaceChildren(setupStep(D, p, () => { status.textContent = words(); show(); }));
  const words = () => (logoState(D, p) === 'ready' ? 'Set up. Every visitor\'s logo follows it.' : 'This product ' + STATE_WORDS[logoState(D, p)] + ', so it stays off the site.');
  const status = h('p', { class: state === 'ready' ? 'hint' : 'role-note', role: 'status', text: words() });
  return card('Logo on this product', status, h('div', { class: 'mk-row' }, open), box);
}
