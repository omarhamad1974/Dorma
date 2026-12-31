/* ================= STUDIO › BACKGROUND BOX =================
   One small box for the change people make most: the colour or picture behind a section, behind all its cards or behind
   one card. First in Edit on page (pageedit.js), at the top of every section in Pages and pop-ups and of every saved
   block (admin.js, blockpanel.js). Every choice shows in the preview at once and is one Undo step.
   Rules and where it is saved: quickbg.js. */
import { h, plain } from './core';
import { Store } from './store';
import { Admin, IC, F, touch, colorPanel } from './admin';
import { backdropPicker } from './designphase5panel';
import { paletteFromTheme, colourWords, hexOk, sectionShade } from './palettes';
import { canSectionBg, canCardBg, photoCards, canItemBg, cleanBg, sectionColour, setSectionColour, clearSectionColour, shadeOf, bgStore, bgSummary, clearAllBg, DARK_SHADE, LIGHT_SHADE } from './quickbg';
import { shownCategories, isServiceCat, levelMark } from './libcats';
import { onePicture } from './followservice';
import './quickbg.css';

const WHEEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

/** The colours offered first: the site's own, then My colours. */
function choices() {
  const T = Store.draft.theme, p = paletteFromTheme(T), out = [];
  const add = (name, hex) => { if (hexOk(hex) && !out.some((x) => same(x[1], hex))) out.push([name, hex]); };
  add('Page', p.dark.page); add('Section', p.dark.section); add('Panel', p.dark.panel); add('Pop colour', p.dark.pop);
  add('Light page', p.light && p.light.page); add('White', '#ffffff'); add('Light pop', p.light && p.light.pop);
  (T.swatches || []).slice(0, 8).forEach((s) => s && add(s.name || colourWords(s.hex), s.hex));
  return out;
}

const shown = new Map(); // the pictures "Another one" already offered, per folder, until the studio reloads
/** "Take one from a folder": picks a picture nothing else uses; Another one brings the next. */
function fromFolder(now, put) {
  const D = Store.draft, from = now.from || '', groups = [['Library folders', false], ['Services', true]];
  const sel = h('select', { 'aria-label': 'Take one from a folder' }, h('option', { value: '', text: 'Take one from a folder…' }), ...groups.map(([label, svc]) => h('optgroup', { label }, ...shownCategories(D, '').filter((c) => isServiceCat(D, c.id) === svc).map((c) => { const n = onePicture(D, c.id).left; return n ? h('option', { value: c.id, selected: c.id === from || null, text: levelMark(D, c) + plain(c.label) + ' (' + n + ')' }) : null; }).filter(Boolean))));
  const take = (cat) => { const seen = shown.get(cat) || [], r = onePicture(D, cat, now.media ? [...seen.filter((x) => x !== now.media), now.media] : seen); if (!r.id) return; shown.set(cat, seen.length + 1 >= r.left ? [r.id] : [...seen, r.id]); put(r.id, cat); };
  sel.addEventListener('change', () => { if (sel.value) take(sel.value); });
  return h('div', { class: 'qb-from field' }, sel, from && now.media && onePicture(D, from).left > 1 ? h('button', { type: 'button', class: 'btn sm', text: 'Another one', onclick: () => take(from) }) : null,
    h('span', { class: 'hint', text: 'Takes one that nothing on the site uses yet. Change it whenever you like.' }));
}

/**
 * @param {any} sec the section (the draft's own object)
 * @param {{ item?: any, svc?: { id: string, name: string }, at?: 'section'|'cards'|'one', open?: boolean, onChange?: () => void }} o
 *   item or svc: the card that was tapped. at: what to start on.
 * @returns {HTMLElement|null} the box, with _draw() and _show(at); null when this section has no background to set
 */
export function backgroundBox(sec, { item = null, svc = null, at = '', open = false, onChange = () => {} } = {}) {
  const hasSec = canSectionBg(sec), hasCards = canCardBg(sec); if ((!hasSec && !hasCards) || Admin.wordsOnly) return null; // a words-only role changes no colours
  if (item && !canItemBg(sec, item)) item = null;
  const one = () => !!(item || svc);
  let target = at === 'one' && one() ? 'one' : at === 'cards' && hasCards ? 'cards' : hasSec ? 'section' : 'cards', patOpen = false;
  const dot = h('i', { class: 'qb-dot' }), sum = h('span', {}), body = h('div', { class: 'qb-body' });
  const box = h('details', { class: 'qb', open: open || null }, h('summary', {}, dot, h('b', { text: 'Background' }), sum), body);
  const head = () => { const s = bgSummary(sec); sum.textContent = s.words; dot.style.background = s.colour || ''; };
  const before = () => { if (Admin.hist) Admin.hist.commit(); };
  const changed = (redraw = true) => { touch({ theme: true }); head(); onChange(); if (redraw) draw(); };
  const cardName = () => (svc ? svc.name : item ? plain(item.title || item.name || item.quote) || 'Card ' + (sec.items.indexOf(item) + 1) : '');

  const slider = (from, to, label, o, value, set) => {
    const i = h('input', { type: 'range', min: o.min, max: o.max, step: o.step, value: String(value), 'aria-label': label });
    i.addEventListener('input', () => { set(+i.value); changed(false); });
    return h('div', { class: 'qb-slide' }, h('span', { text: from }), i, h('span', { text: to }));
  };

  function draw() {
    if (!box.open) return;
    body.textContent = '';
    /* what to change: the section, all its cards, one card */
    const chip = (id, text, title) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(target === id), class: target === id ? 'on' : '', text, title: title || null, onclick: () => { target = id; draw(); } });
    const row = h('div', { class: 'qb-at', role: 'radiogroup', 'aria-label': 'What to change' });
    if (hasSec) row.append(chip('section', 'Section'));
    if (hasCards) row.append(chip('cards', 'All cards', 'Every card in this section'));
    if (one()) row.append(chip('one', 'This card', cardName()));
    if (canItemBg(sec) && !svc && sec.items.length) {
      const s = h('select', { 'aria-label': 'One card' }, h('option', { value: '', text: item ? 'Another card…' : 'One card…' }),
        ...sec.items.map((it, i) => h('option', { value: String(i), text: (plain(it && (it.title || it.name || it.quote)) || 'Card ' + (i + 1)).slice(0, 40) })));
      s.addEventListener('change', () => { if (s.value === '') return; item = sec.items[+s.value]; target = 'one'; draw(); });
      row.append(s);
    }
    if (row.children.length > 1) body.append(row);
    if (target === 'one') body.append(h('p', { class: 'hint', style: 'margin:0', text: 'Only “' + cardName() + '”. It wins over All cards.' + (svc ? ' In this section only.' : '') }));

    if (target !== 'section' && photoCards(sec)) body.append(h('p', { class: 'hint', style: 'margin:0', text: 'In this design a card with its own picture keeps that picture as its background. Change it in the card itself.' }));

    const onSection = target === 'section';
    const store = onSection ? bgStore(sec, { pic: true }) : target === 'one' ? bgStore(sec, { item, svc: svc ? svc.id : '' }) : bgStore(sec);
    const now = store.read(), colour = onSection ? sectionColour(sec) : hexOk(now.color) ? now.color : '';
    const pick = (hex) => { if (onSection) { if (hex) setSectionColour(sec, hex); else clearSectionColour(sec); } else store.write({ color: hex, base: hex, dark: 0 }); };

    /* colour */
    const base = onSection ? (colour && hexOk(sec.style.bgBase) ? sec.style.bgBase : colour) : colour && hexOk(now.base) ? now.base : colour;
    const list = choices(), known = list.some(([, hex]) => same(hex, base));
    const sws = h('div', { class: 'qb-sws' });
    const sw = (name, hex, on) => h('button', { type: 'button', class: 'qb-sw' + (hex ? '' : ' none') + (on ? ' on' : ''), 'aria-pressed': String(on), title: hex ? colourWords(hex) + ' ' + hex : 'No colour of its own', onclick: () => { before(); pick(hex); changed(); } },
      h('i', { style: hex ? 'background:' + hex : null }), h('span', { text: name }));
    sws.append(sw(target === 'one' ? 'Like the others' : 'As the site', '', !colour));
    list.forEach(([name, hex]) => sws.append(sw(name, hex, !!base && same(hex, base))));
    if (base && !known) sws.append(sw('Yours', base, true));
    const more = h('button', { type: 'button', class: 'qb-sw', title: 'Colour wheel, shades and hex code' }, h('i', { html: WHEEL }), h('span', { text: 'More…' }));
    more.addEventListener('click', () => { before(); colorPanel(more, { value: colour || '#0b1630', title: onSection ? 'Section background' : 'Card background', onPick: (hex) => { pick(hex); changed(false); }, onClose: () => { if (box.isConnected) draw(); } }); });
    sws.append(more);
    body.append(h('p', { class: 'qb-h' }, 'Colour ', h('span', { text: colour ? '· ' + colourWords(colour) + ' ' + colour : '' })), sws);
    if (colour) body.append(slider('Darker', 'Lighter', 'Darker or lighter', { min: -1, max: 1, step: .05 }, onSection ? +sec.style.bgShade || 0 : +now.dark || 0,
      (v) => { if (onSection) { sectionShade(sec.style, base, v); } else store.write({ base, dark: v, color: shadeOf(base, v) }); }));

    /* picture */
    const hold = { media: now.media || '' };
    body.append(h('p', { class: 'qb-h' }, 'Picture or video ', h('span', { text: 'covers the colour' })),
      F(hold, 'media', 'media', '', { allowNone: true, noAuto: true, wide: true, kinds: ['image', 'video', 'scene'] }, () => { before(); store.write({ media: hold.media || '', from: '' }); changed(); }));
    body.append(fromFolder(now, (media, from) => { before(); store.write({ media, from }); changed(); }));
    if (now.media) {
      const b = cleanBg(now) || {};
      const tint = (name, hex) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(same(b.shadeColor, hex)), class: same(b.shadeColor, hex) ? 'on' : '', text: name, onclick: () => { before(); store.write({ shadeColor: hex }); changed(); } });
      body.append(h('div', { class: 'qb-at', role: 'radiogroup', 'aria-label': 'Shade over the picture' }, tint('Dark shade', DARK_SHADE), tint('Light shade', LIGHT_SHADE), colour ? tint('In the colour above', colour) : null),
        slider('Clear', 'Strong shade', 'Strength of the shade over the picture', { min: 0, max: .95, step: .05 }, b.shade, (v) => store.write({ shade: v })),
        slider('Sharp', 'Blurred', 'Blur of the picture', { min: 0, max: 20, step: 1 }, b.blur, (v) => store.write({ blur: v })));
    }

    /* words */
    if (now.media || colour) {
      const useStyle = onSection && !now.media, t = { on: (useStyle ? sec.style.tone === 'auto' : now.tone !== 'off') };
      body.append(F(t, 'on', 'toggle', 'Change the words to dark or light so they stay readable', {}, () => { before(); if (useStyle) sec.style.tone = t.on ? 'auto' : 'off'; else store.write({ tone: t.on ? 'auto' : 'off' }); changed(false); }));
    }
    /* patterns and how strong the colour is: the section only */
    if (onSection) {
      const pat = h('details', { class: 'qb-more', open: patOpen || null }, h('summary', { text: 'Pattern, texture or gradient' }));
      const fill = () => { if (pat.open && pat.children.length === 1) pat.append(backdropPicker(sec, 'backdrop', { mode: 'section', onChange: () => { head(); onChange(); } })); };
      pat.addEventListener('toggle', () => { patOpen = pat.open; fill(); }); fill();
      if (colour) body.append(slider('See-through', 'Solid', 'Strength of the section colour', { min: .05, max: 1, step: .05 }, sec.style.bgAlpha ?? 1, (v) => { sec.style.bgAlpha = v; }));
      body.append(pat);
    }
    if (bgSummary(sec).words !== 'same as the site') body.append(h('div', { class: 'qb-acts' },
      target !== 'section' && cleanBg(now) ? h('button', { type: 'button', class: 'btn sm', html: IC.x + (target === 'one' ? 'Clear this card' : 'Clear all cards'), onclick: () => { before(); store.clear(); changed(); } }) : null,
      h('button', { type: 'button', class: 'btn sm', text: 'Put everything back to the site\'s look', title: 'This section\'s colour, picture and pattern, and the backgrounds of its cards. Undo brings them back.', onclick: () => { before(); clearAllBg(sec); changed(); } })));
  }
  box.addEventListener('toggle', () => draw());
  box._draw = () => { head(); draw(); };
  box._show = (to) => { if (to === 'one' && one()) target = 'one'; else if (to === 'section' && hasSec) target = 'section'; else if (to === 'cards' && hasCards) target = 'cards'; box.open = true; head(); draw(); };
  head(); if (open) draw();
  return box;
}
