/* ================= STUDIO › CONTENT › SHOP =================
   The product catalogue for the whole site (cfg.products) and the shop settings (cfg.shop): product types, currency,
   prices on or off (product categories come from Pages and content → Services and categories), price ranges for the filter, the wish list's words and who may send one, search-engine data.
   Each product: name, short line, full description, type, price range, unit, minimum order (MOQ), its own price
   on or off, a code, photos and videos from the Library, YouTube links, hidden, sample.
   Products go live with Publish. Shop sections (Pages, Blocks, the ＋ gallery) choose which of them they show.
   Model: shop.js. Site: shopsite.js. */
import './shoppanel.css';
import { h, plain, mediaNode } from './core';
import { Store } from './store';
import { IC, card, toast, touch, openPanel, fieldsFor, masterDetail, libBrowser, confirmInline, Admin, PICK } from './admin';
import { shownCategories, levelMark } from './libcats';
import { PRODUCT_BLANK, priceText, typeName, sampleProducts, minQty } from './shop';
import { youtubeId, thumbUrl } from './video';
import { logoCard, logoProductCard } from './logosetup';
import { logoState, STATE_WORDS } from './logopreview';

const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const clone = (o) => JSON.parse(JSON.stringify(o));
const canEdit = () => !Admin.readOnly;

/** Where each product shows: the shop sections on pages, in modals and in saved sections. */
function shopPlaces(D) {
  const out = [];
  const look = (list, where, go) => (list || []).forEach((s) => {
    const sec = s && s.type === 'block' ? ((D.blocks || []).find((b) => b.id === s.blockId) || {}).section : s;
    if (sec && sec.type === 'shop') out.push({ where: where + ' · ' + (plain(sec.title) || plain(sec.eyebrow) || 'Shop section'), go, sec, hidden: !!(s.hidden || sec.hidden) });
  });
  (D.pages || []).forEach((p) => look(p.sections, 'Page: ' + (plain(p.title) || p.id), () => { Admin.sel.pages = p.id; openPanel('pages'); }));
  (D.modals || []).forEach((m) => look(m.sections, 'Pop-up: ' + (m.name || plain(m.title) || m.id), () => { Admin.sel.modals = m.id; openPanel('modals'); }));
  (D.blocks || []).forEach((b) => { if (b.section && b.section.type === 'shop') out.push({ where: 'Saved section: ' + plain(b.name), go: () => { Admin.sel.blockLib = b.id; openPanel('blockLib'); }, sec: b.section, hidden: false }); });
  return out;
}

export function panelShop(body) {
  const D = Store.draft; D.products = D.products || []; D.shop = D.shop || {};
  body.append(h('p', { class: 'adm-intro' },
    'Your products, added once and shown by any Shop section (add one with ＋ on a page: Shop and products). Visitors filter them, open a product to see every photo and video, ',
    'choose a quantity (never under the minimum order) and send a wish list. Wish lists arrive under ',
    h('button', { type: 'button', class: 'linkish', text: 'Clients and messages → Wish lists', onclick: () => openPanel('wishlists') }), '. Publish to put product changes live.'));
  body.append(h('p', { class: 'hint' }, 'To choose products for one page or one client, make a catalogue in ', h('button', { type: 'button', class: 'linkish', text: 'Pages and content → Catalogues', onclick: () => openPanel('catalogues') }), '.'));
  const places = shopPlaces(D);
  body.append(card('Where products show',
    places.length ? h('ul', { class: 'shop-places' }, ...places.map((x) => h('li', {}, h('button', { type: 'button', class: 'linkish', text: x.where, onclick: x.go }), x.hidden ? ' (hidden)' : '')))
      : h('p', { class: 'adm-intro', style: 'margin:0', text: 'No Shop section yet. On a page, press ＋ and choose a template under "Shop and products" (grid, list with side filters, large cards, compact catalogue or a featured strip).' })));

  /* ---------- products ---------- */
  /* A product's category comes from the site's one list (Pages and content → Services and categories); sub-categories show under their main one */
  const typeOpts = () => productTypeOptions(D);
  const wrap = h('div'); body.append(card('Products (' + D.products.length + ')', wrap));
  const tools = h('div', { class: 'pr-tools' });
  if (canEdit()) tools.append(h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add 4 sample products', title: 'Marked as samples: they show only in the full page preview, never to visitors. Replace their words and pictures, then untick Sample.',
    onclick: () => { const l = sampleProducts(D); Admin.sel.products = l[0].id; touch(); toast('Added 4 sample products. They show only in the full page preview until you untick Sample.'); openPanel('shop'); } }));
  wrap.append(tools);
  if (!D.products.length) wrap.append(h('p', { class: 'adm-intro', text: 'No products yet. Press New product, or add four samples to try the layouts.' }));
  const kind = (p) => [plain(typeName(D, p.type)) || 'No category', priceText(p, D.shop.currency || ''), p.catOnly ? 'only in catalogues' : '', p.sample ? 'sample' : '', p.hidden ? 'hidden' : '', { photo: STATE_WORDS.photo, setup: STATE_WORDS.setup }[logoState(D, p)]].filter(Boolean).join(' · ');
  masterDetail(wrap, { items: () => D.products, selKey: 'products', label: (p) => plain(p.title) || 'Untitled product', kind, addLabel: 'New product',
    onAdd: canEdit() ? () => { const p = PRODUCT_BLANK(); D.products.push(p); return p; } : null,
    detail: (p, redrawList) => productDetail(D, p, redrawList, typeOpts) });

  body.append(logoCard(D));

  /* ---------- categories (they used to be the Shop's own product types) ---------- */
  body.append(card('Product categories', h('p', { class: 'adm-intro', style: 'margin:0' },
    'Products use the site\'s one category list, the same one as the Library, the blog, pages and sections. Visitors filter by the categories your products are in, in the list\'s order. Add, rename or reorder them in ',
    h('button', { type: 'button', class: 'linkish', text: 'Pages and content → Services and categories', onclick: () => openPanel('categories') }), '.')));

  /* ---------- prices ---------- */
  const bands = h('div', { class: 'shop-types' });
  const drawBands = () => { bands.textContent = '';
    (D.shop.bands || []).forEach((b, i) => bands.append(h('div', { class: 'shop-type' }, fieldsFor(b, [['min', 'number', 'From', { optional: true, min: 0 }], ['max', 'number', 'Up to (empty = and above)', { optional: true, min: 0 }], ['label', 'text', 'Label (optional, e.g. "Budget")']], () => {}),
      canEdit() ? h('button', { class: 'btn sm', type: 'button', text: 'Remove', onclick: () => { D.shop.bands.splice(i, 1); touch(); drawBands(); } }) : null)));
    if (canEdit()) bands.append(h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add a price range', onclick: () => { D.shop.bands.push({ id: rid('b'), min: '', max: '', label: '' }); touch(); drawBands(); } }));
  };
  drawBands();
  body.append(card('Prices',
    fieldsFor(D.shop, [['currency', 'text', 'Currency (shown before prices, e.g. AED, SAR, USD)', { placeholder: 'AED' }], ['showPrices', 'toggle', 'Show prices on the site (each Shop section and product can change this)']], () => {}),
    h('p', { class: 'hint', text: 'Price ranges for the price filter. Leave none and the site makes up to four from your prices (round numbers). Products without a price show "Price on request".' }), bands));

  /* ---------- photo backdrop ---------- */
  D.shop.backdrop = D.shop.backdrop || { on: false, color: '#f1f2f4', whole: true, pad: 6 };
  body.append(card('Photo backdrop',
    h('p', { class: 'hint', text: 'For product photos shot on white: each photo sits on a tile of this colour and its white background takes the tile\'s colour, so every product shares one backdrop. Light colours work best (white parts can only get darker). Shop sections, product pop-ups and the wish list.' }),
    fieldsFor(D.shop, [['catPics', 'toggle', 'Products without photos show pictures from their category', { hint: 'A product with no photos of its own shows pictures from its category in the Library (and the categories under it), so a service\'s products share its work photos. Add photos to a product and it shows only its own.' }]], () => {}),
    fieldsFor(D.shop.backdrop, [['on', 'toggle', 'Blend white photo backgrounds into a backdrop'], ['color', 'color', 'Backdrop colour'],
      ['whole', 'toggle', 'Show the whole product (no cropping)'], ['pad', 'number', 'Space around the product (% of the tile, 0 to 20)', { min: 0, max: 20, step: 1 }]], () => {})));

  /* ---------- wish list ---------- */
  D.shop.wish = D.shop.wish || {};
  body.append(card('Wish list',
    fieldsFor(D.shop.wish, [['on', 'toggle', 'Visitors can make and send a wish list'], ['guests', 'toggle', 'Visitors without a client sign-in can send one (with name and email or phone)'],
      ['title', 'text', 'Name of the wish list (button and panel)'], ['intro', 'area', 'Line at the top of the list', { wide: true, rows: 2 }], ['thanks', 'area', 'Thank-you message after sending', { wide: true, rows: 2 }],
      ['addLabel', 'text', 'Product button (empty: "Add to wish list")', { placeholder: 'Add to quote list' }], ['openLabel', 'text', 'Link in a product pop-up (empty: "Open wish list")', { placeholder: 'Open quote list' }],
      ['sendLabel', 'text', 'Send button (empty: "Send wish list")', { placeholder: 'Send quote request' }], ['emptyText', 'area', 'When the list is empty (empty: "Your wish list is empty. Add products from the shop.")', { wide: true, rows: 2 }]], () => {}),
    fieldsFor(D.shop, [['ld', 'toggle', 'Tell search engines about the products (name, picture, type and, when shown and a currency is set, the price range)']], () => {})));
}

export function productDetail(D, p, redrawList, typeOpts, { back = 'shop' } = {}) {
  const ch = () => { redrawList(); };
  const out = [];
  const head = h('div', { class: 'pr-tools' },
    p.sample ? h('span', { class: 'shop-flag', text: 'Sample: shows only in the full page preview' }) : null,
    p.hidden ? h('span', { class: 'shop-flag', text: 'Hidden from visitors' }) : null,
    h('span', { class: 'hint', text: 'Card: ' + priceText(p, D.shop.currency || '') + (minQty(p) > 1 ? ' · MOQ ' + minQty(p) : '') }));
  if (canEdit()) {
    const i = D.products.indexOf(p);
    head.append(
      h('button', { class: 'btn sm', type: 'button', text: '↑ Earlier', disabled: i <= 0, onclick: () => { D.products.splice(i, 1); D.products.splice(i - 1, 0, p); touch(); openPanel(back); } }),
      h('button', { class: 'btn sm', type: 'button', text: '↓ Later', disabled: i >= D.products.length - 1, onclick: () => { D.products.splice(i, 1); D.products.splice(i + 1, 0, p); touch(); openPanel(back); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Duplicate', onclick: () => { const c = { ...clone(p), id: rid('p') }; D.products.splice(i + 1, 0, c); Admin.sel.products = c.id; touch(); openPanel('shop'); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Delete', onclick: (e) => confirmInline(e.currentTarget, 'Delete this product? Shop sections and catalogues stop showing it, and wish lists already sent keep its name.', () => {
        D.products.splice(D.products.indexOf(p), 1); (D.catalogues || []).forEach((c) => { c.items = (c.items || []).filter((x) => x !== p.id); }); touch(); openPanel(back); }) }));
  }
  out.push(head);
  out.push(card('Product', fieldsFor(p, [['title', 'text', 'Name', { wide: true }], ['text', 'area', 'Short line (on the card)', { wide: true, rows: 2 }],
    ['type', 'select', 'Category', { options: typeOpts(), preview: false }], ['sku', 'text', 'Code (optional)'],
    ['link', 'text', 'More information link (optional, https://…: a button in the pop-up opens it in a new tab)', { wide: true, placeholder: 'https://' }], ['linkLabel', 'text', 'Its button words (empty: "More information")'],
    ['body', 'area', 'Full description (in the pop-up). Leave an empty line between paragraphs; ## for a heading, - for a list.', { wide: true, rows: 8 }]], ch)));
  out.push(card('Price and minimum order', fieldsFor(p, [['priceFrom', 'number', 'Price from', { optional: true, min: 0 }], ['priceTo', 'number', 'Price up to (same or empty for one price)', { optional: true, min: 0 }],
    ['unit', 'text', 'Unit (e.g. piece, box of 100)'], ['priceNote', 'text', 'Price words (e.g. "On request", "incl. printing")'],
    ['moq', 'number', 'Minimum order (MOQ, optional): visitors can\'t ask for fewer', { optional: true, min: 1, step: 1 }], ['hidePrice', 'toggle', 'Hide this product\'s price everywhere']], ch)));
  out.push(card('Photos and videos', mediaList(D, p), fieldsFor(p, [['videos', 'strings', 'YouTube links (one per line; they show after the photos)', { wide: true }]], ch)));
  const lg = logoProductCard(D, p); if (lg) out.push(lg);
  const pageOpts = [['', 'None'], ...(D.pages || []).filter((x) => x && x.id && !String(x.id).startsWith('for/')).map((x) => [x.id, (plain(x.title) || x.id) + (x.nav ? '' : ' (service page)')])];
  out.push(card('Service page', fieldsFor(p, [['page', 'select', 'Its service page (a button in the pop-up opens it)', { options: pageOpts, preview: false }]], ch),
    h('p', { class: 'hint', text: 'Products made from a service in Catalogues keep the page here. The button opens the page on the site.' })));
  out.push(card('Showing', fieldsFor(p, [['hidden', 'toggle', 'Hidden: not shown to visitors'],
    ['catOnly', 'toggle', 'Only in catalogues: not in "Every product" or category Shop sections (it still shows where it is picked)'], ['sample', 'toggle', 'Sample: only in the full page preview (never to visitors, can\'t be sent in a wish list)']], ch)));
  return out;
}

/** The product's photos and videos from the Library: the first is the card picture. Reorder, remove, add several at once. */
function mediaList(D, p) {
  const box = h('div', { class: 'shop-media' });
  const draw = () => { box.textContent = '';
    const row = h('div', { class: 'shop-thumbs' });
    p.media.forEach((id, i) => {
      const m = (D.media || []).find((x) => x.id === id);
      const t = h('div', { class: 'shop-thumb' + (i === 0 ? ' first' : '') }, m ? (mediaNode(D, id, { w: 240, hh: 180, thumb: true }) || h('span', { text: '?' })) : h('span', { class: 'hint', text: 'Missing' }),
        i === 0 ? h('small', { class: 'mono', text: 'Card picture' }) : null);
      if (canEdit()) t.append(h('span', { class: 'row-tools' },
        h('button', { type: 'button', class: 'btn sm', text: '‹', title: 'Earlier', disabled: i === 0, onclick: () => { [p.media[i - 1], p.media[i]] = [p.media[i], p.media[i - 1]]; touch(); draw(); } }),
        h('button', { type: 'button', class: 'btn sm', text: '›', title: 'Later', disabled: i === p.media.length - 1, onclick: () => { [p.media[i + 1], p.media[i]] = [p.media[i], p.media[i + 1]]; touch(); draw(); } }),
        h('button', { type: 'button', class: 'btn sm', text: '×', title: 'Remove (the Library keeps the file)', onclick: () => { p.media.splice(i, 1); touch(); draw(); } })));
      row.append(t);
    });
    (p.videos || []).map(youtubeId).filter(Boolean).forEach((y) => row.append(h('div', { class: 'shop-thumb yt' }, h('img', { src: thumbUrl(y), alt: '', loading: 'lazy' }), h('small', { class: 'mono', text: 'YouTube' }))));
    box.append(row);
    if (canEdit()) {
      const tray = h('div');
      box.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Add photos and videos from the Library', onclick: () => {
        tray.textContent = ''; PICK.q = ''; PICK.use = 'all';
        tray.append(libBrowser({ multi: true, addLabel: 'Add to this product', kinds: ['image', 'video'], onClose: () => { tray.textContent = ''; },
          onAdd: (ids) => { ids.forEach((id) => { if (!p.media.includes(id)) p.media.push(id); }); touch(); draw(); toast('Added ' + ids.length + (ids.length === 1 ? ' item.' : ' items.')); } })); } }), tray);
    }
  };
  draw(); return box;
}

/** Category choices for a product: the site's one list, sub-categories under their main one. */
export function productTypeOptions(D) {
  return [['', 'No category'], ...shownCategories(D).map((c) => [c.id, levelMark(D, c) + (plain(c.label) || c.id)])];
}
