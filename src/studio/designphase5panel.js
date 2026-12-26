/* ================= STUDIO › MOTION LEVELS, SECTION BACKGROUNDS, PAGE THEMES =================
   - motionLevelCard(M): Design → Motion → Motion level (motion.level, motion.maxWait).
   - backdropPicker(holder, {mode}): a grid of small samples to pick a still section background, then colours, strength,
     size and angle. mode 'site' (Design → Sections, theme.sections.backdrop), 'page' (page.backdrop) or
     'section' (sec.backdrop). Page and section have "Follow …" (empty) and "None here" ({kind:'none'}).
   - pageThemeCard(page): Pages → a page → Page theme: tiles, Apply (Undo), Back to site style, and the page's own
     motion level and background.
   Models: motionlevel.js, backdrops.js, pagethemes.js. */
import { h } from './core';
import { Admin, fieldsFor, touch } from './admin';
import { undoToast } from './sitestylepanel';
import { MOTION_LEVELS, PAGE_MOTION_LEVELS } from './motionlevel';
import { BACKDROPS, BACKDROP_GROUPS, cleanBackdrop, backdropCss, backdropOpacity, backdropWords } from './backdrops';
import { PAGE_THEMES, applyPageTheme, clearPageTheme, themeWords } from './pagethemes';
import { myStyles, wearStyle, styleDrawing } from './davincistyle';
import './stylespanel.css';
import { Store } from './store';
import { PAGE_CHANGES_OWN } from './pagechange';
import { styleOf } from './stylekit';
import { styleFields, styleTiles, leaveStyle } from './stylespanel';
import { canGoBack } from './styleall';
import { locate, tryCopy } from './trymodel';
import { copyWith, tryTile } from './trypanel';
import './backdrops.css';
import './designphase5.css';

const before = () => { if (Admin.hist) Admin.hist.commit(); };

/** Design → Motion: the motion level for the whole site. */
export function motionLevelCard(M, card) {
  return card('Motion level',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'How much the whole site moves. Static: nothing animates in or out. Subtle: short, quiet fades. Standard: every setting below, as chosen. Cinematic: slower, fuller entrances. A page can choose its own (Pages → a page → Page theme). Visitors whose phone or computer asks for less motion always get Static. Hovers, carousels and slide timing keep their own settings.' }),
    fieldsFor(M, [['level', 'select', 'Motion level', { options: MOTION_LEVELS }],
      ['maxWait', 'number', 'Longest wait for an animation (seconds)', { min: 0.5, max: 6, step: 0.5, adv: true, hint: 'Words and pictures never wait longer than this once their section is on screen: anything an animation still hides is shown.' }]],
    () => touch({ theme: true })));
}

/** A small sample tile for one backdrop kind. */
function sample(kind, bd) {
  const css = kind && kind !== 'none' ? backdropCss({ ...(bd || {}), kind }) : null;
  const el = h('span', { class: 'bdp-sw' + (css ? ' has-bd' : ''), 'aria-hidden': 'true' });
  if (css) {
    el.style.setProperty('--bd-img', css.image); el.style.setProperty('--bd-size', css.size); el.style.setProperty('--bd-pos', css.position);
    el.style.setProperty('--bd-rep', css.repeat); el.style.setProperty('--bd-blend', 'normal'); // samples: no blending, so textures show on any studio colour
    el.style.setProperty('--bd-op', String(Math.max(0.35, backdropOpacity({ ...(bd || {}), kind, strength: Math.max(60, (bd && bd.strength) || 0) }))));
    if (css.mask) el.style.setProperty('--bd-mask', css.mask);
  }
  return el;
}

/**
 * The picker. holder[key] is the backdrop object (or missing).
 * @param {{ mode: 'site'|'page'|'section', onChange?: () => void }} o
 */
export function backdropPicker(holder, key, { mode = 'site', onChange = () => {} } = {}) {
  const box = h('div', { class: 'bdp' });
  const changed = () => { touch({ theme: true }); onChange(); draw(); };
  const draw = () => {
    box.textContent = '';
    const cur = cleanBackdrop(holder[key]), now = cur ? cur.kind : '';
    const put = (kind) => {
      if (!kind) delete holder[key];
      else if (kind === 'none') holder[key] = { kind: 'none' };
      else holder[key] = { ...(cur && cur.kind !== 'none' ? cur : { strength: 35, size: 100, angle: 135 }), kind };
    };
    const back = () => { const had = Object.prototype.hasOwnProperty.call(holder, key), was = holder[key]; return () => { if (had) holder[key] = was; else delete holder[key]; }; };
    const where = locate(Store.draft, holder);
    /* pointing at a sample shows it on the site first (trypanel.js); a click keeps it there until Use this */
    const tile = (kind, label) => {
      const el = h('button', { type: 'button', class: 'bdp-t' + (now === kind ? ' on' : ''), 'aria-pressed': now === kind ? 'true' : 'false', title: label }, sample(kind, cur), h('small', { text: label }));
      const use = () => { before(); put(kind); changed(); };
      el.addEventListener('click', where.level === 'none' ? use : tryTile(el, { id: kind, label, family: 'backdrop', where, now: now === kind, copy: () => tryCopy(Store.draft, () => put(kind), back()), use }));
      return el;
    };
    const first = mode === 'site' ? [['', 'None']] : [['', mode === 'page' ? 'Same as the site' : 'Same as the page'], ['none', 'None here']];
    box.append(h('div', { class: 'bdp-grid' }, first.map(([k, l]) => tile(k, l))));
    BACKDROP_GROUPS.forEach(([g, gl]) => box.append(h('p', { class: 'bdp-g', text: gl }), h('div', { class: 'bdp-grid' }, BACKDROPS.filter((b) => b[2] === g).map(([k, l]) => tile(k, l)))));
    if (cur && cur.kind !== 'none') {
      const o = holder[key]; Object.entries(cur).forEach(([k, v]) => { if (o[k] === undefined || o[k] === '' && k !== 'color' && k !== 'color2') o[k] = v; });
      box.append(h('p', { class: 'hint', style: 'margin:6px 0 0', text: 'Chosen: ' + backdropWords(cur) + '. Empty colours follow the site\'s pop colour and title colour.' }),
        fieldsFor(o, [['color', 'color', 'Colour', { optional: true, placeholder: 'Pop colour' }], ['color2', 'color', 'Second colour (two-colour, mesh, linen)', { optional: true, placeholder: 'Title colour' }],
          ['strength', 'range', 'Strength', { min: 5, max: 100, step: 5 }], ['size', 'range', 'Pattern size (%)', { min: 50, max: 200, step: 10 }],
          ['angle', 'range', 'Angle (lines, two-colour, dot fade)', { min: 0, max: 360, step: 15, adv: true }]], () => { touch({ theme: true }); onChange(); }));
    }
  };
  draw();
  return box;
}

/** Pages → a page → Page theme. */
export function pageThemeCard(p, card, onChange = () => {}) {
  const body = h('div', { class: 'pth' });
  const redraw = () => { onChange(); draw(); };
  const draw = () => {
    body.textContent = '';
    body.append(h('p', { class: 'adm-intro', style: 'margin:0', text: 'Give this page a whole look in one press: its rhythm, its cards and buttons, a background behind its sections and how much it moves. Colours and fonts stay the site\'s. Sections with their own settings keep them. Now: ' + themeWords(p) + '.' }));
    body.append(h('p', { class: 'deco-h', text: 'Site styles' }), h('p', { class: 'hint', style: 'margin:0', text: 'Each has its own sections, header and pop-ups. Press one: the page\'s opening, services and contact become the style\'s own, with their words and pictures. Undo takes it back, and so does Back to site style.' }), styleTiles(p, redraw), h('p', { class: 'deco-h', text: 'Or a lighter look for ordinary sections' }));
    body.append(h('div', { class: 'pth-grid' }, PAGE_THEMES.filter((t) => !t.set.skin).map((t) => {
      const on = p.pageTheme === t.id, el = h('button', { type: 'button', class: 'pth-t' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false' }, sample(t.set.backdrop.kind, t.set.backdrop), h('b', { text: t.label }), h('small', { text: t.say }));
      const use = () => { before(); const snap = applyPageTheme(p, t.id); touch({ theme: true }); redraw(); if (snap) undoToast('This page now uses ' + t.label + '.'); };
      el.addEventListener('click', tryTile(el, { id: t.id, label: t.label, family: 'page', where: { level: 'page', page: p.id }, now: on, copy: () => copyWith((c) => { const q = (c.pages || []).find((x) => x.id === p.id); if (q) applyPageTheme(q, t.id); }), use }));
      return el;
    })));
    const kept = myStyles(Store.draft);
    if (kept.length) body.append(h('p', { class: 'deco-h', text: 'Made by Da Vinci' }), h('div', { class: 'pth-grid' }, kept.map((e) => {
      const on = p.pageTheme === 'dv:' + e.id, el = h('button', { type: 'button', class: 'pth-t' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false' }, h('span', { class: 'sty-pic', html: styleDrawing(e.style, Store.draft.theme) }), h('b', { text: e.name }), h('small', { text: e.say }));
      const use = () => { before(); const snap = wearStyle(p, e); touch({ theme: true }); redraw(); if (snap) undoToast('This page now uses ' + e.name + '.'); };
      el.addEventListener('click', tryTile(el, { id: 'dv:' + e.id, label: e.name, family: 'page', where: { level: 'page', page: p.id }, now: on, copy: () => copyWith((c) => { const q = (c.pages || []).find((x) => x.id === p.id); if (q) wearStyle(q, e); }), use }));
      return el;
    })));
    body.append(h('div', { class: 'pth-acts' },
      h('button', { type: 'button', class: 'btn sm', text: 'Back to site style', disabled: p.pageTheme || p.rhythm || p.backdrop || p.motionLevel || (p.deco && Object.keys(p.deco).length) ? null : true,
        onclick: () => { if (canGoBack(p)) { leaveStyle(p, redraw); return; } before(); const snap = clearPageTheme(p); touch({ theme: true }); redraw(); undoToast('This page follows the site style again.'); void snap; } })));
    if (styleOf(p.skin)) body.append(h('p', { class: 'deco-h', text: styleOf(p.skin).label + ': colours and titles (every page with this style)' }), styleFields(p.skin));
    body.append(h('p', { class: 'deco-h', text: 'Motion on this page' }), fieldsFor(p, [['motionLevel', 'select', 'Motion level', { options: PAGE_MOTION_LEVELS }], ['pageChange', 'select', 'Page change (on the way to this page)', { options: PAGE_CHANGES_OWN, preview: false, hint: 'Colours, speed and logo are the site\'s: Design → Motion → Page changes.' }]], () => { if (!p.motionLevel) delete p.motionLevel; if (!p.pageChange) delete p.pageChange; touch({ theme: true }); }));
    body.append(h('p', { class: 'deco-h', text: 'Background behind this page\'s sections' }), backdropPicker(p, 'backdrop', { mode: 'page' }));
  };
  draw();
  return card('Page theme', body);
}

