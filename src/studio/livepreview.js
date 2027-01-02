/* ================= LIVE PREVIEW WINDOW (studio) =================
   A floating window inside the studio that shows the draft site while you edit.
   - It loads this same site in a frame (?dpreview=1, see embed.js) and sends it the draft a moment after each change.
   - It follows what you are editing: the selected page, the section you click on, the carousel, blog post or modal.
   - Drag it by its bar, resize it from the corner, minimise it, switch between computer and phone width,
     or dock it beside the studio on wide screens. On phones it fills the screen, and the studio behind it stays still until it is closed.
   - Where it sits, its size and its settings are kept in this browser only (localStorage "dorma.livePreview").
   Nothing is sent while the window is closed or minimised, so editing stays as fast as before. */
/* A small element helper of its own, so this file loads without the rest of the studio (and can be tested alone). */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  kids.flat().forEach((c) => { if (c != null && c !== false) el.append(c); });
  return el;
}

const KEY = 'dorma.livePreview';
/** The width the site is laid out at inside the window, before it is scaled down to fit. */
export const DEVICE_W = { desktop: 1280, phone: 390 };
export const LP_DEFAULT = { open: false, mode: 'float', device: 'desktop', sheetDevice: 'phone', min: false, follow: true, x: -1, y: -1, w: 440, h: 320, splitW: 560 };
export const LP_LIMITS = { minW: 260, minH: 180, minSplit: 360, splitFrom: 1200, phoneBelow: 900 };

const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
/** Settings read back from this browser, with anything missing or broken replaced by the defaults. */
export function lpState(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    open: r.open === true,
    mode: r.mode === 'split' ? 'split' : 'float',
    device: r.device === 'phone' ? 'phone' : 'desktop',
    sheetDevice: r.sheetDevice === 'desktop' ? 'desktop' : 'phone', // on a phone the preview starts at phone width
    min: r.min === true,
    follow: r.follow !== false,
    x: num(r.x, -1), y: num(r.y, -1),
    w: Math.max(LP_LIMITS.minW, num(r.w, LP_DEFAULT.w)), h: Math.max(LP_LIMITS.minH, num(r.h, LP_DEFAULT.h)),
    splitW: Math.max(LP_LIMITS.minSplit, num(r.splitW, LP_DEFAULT.splitW)),
  };
}

/** Keeps the floating window inside the screen. A new window (x = -1) starts at the bottom right. */
export function clampBox(s, vw, vh, margin = 12) {
  const w = Math.min(Math.max(LP_LIMITS.minW, s.w), Math.max(LP_LIMITS.minW, vw - margin * 2));
  const hh = Math.min(Math.max(LP_LIMITS.minH, s.h), Math.max(LP_LIMITS.minH, vh - margin * 2));
  let x = s.x < 0 ? vw - w - margin - 8 : s.x, y = s.y < 0 ? vh - hh - margin - 8 : s.y;
  x = Math.min(Math.max(margin, x), Math.max(margin, vw - w - margin));
  y = Math.min(Math.max(margin, y), Math.max(margin, vh - 44 - margin)); // the bar always stays reachable
  return { ...s, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(hh) };
}

/** The docked width on a wide screen: never more than half the screen, never less than the minimum. */
export const splitWidth = (w, vw) => Math.round(Math.min(Math.max(LP_LIMITS.minSplit, w), Math.max(LP_LIMITS.minSplit, vw * 0.5)));

/** How the site is scaled to fit: laid out at the device width, shrunk (never enlarged) to the window. */
export function fitFrame(boxW, boxH, device) {
  const V = DEVICE_W[device] || DEVICE_W.desktop, scale = Math.min(1, boxW / V);
  return { width: V, height: Math.ceil(boxH / scale), scale, left: Math.max(0, Math.round((boxW - V * scale) / 2)) };
}

/**
 * The section the editor is looking at, from the section cards on screen ([{ id, top, bottom, open }], screen pixels).
 * An open section editor that fills most of the visible band wins; with none open, the row nearest the middle.
 * top/bottom of the band leave out the studio's sticky bars. '' when no section is on screen.
 */
export function sectionInView(cards, bandTop, bandBottom) {
  const list = (cards || []).filter((c) => c && c.id && c.bottom > bandTop && c.top < bandBottom);
  if (!list.length) return '';
  const seen = (c) => Math.min(c.bottom, bandBottom) - Math.max(c.top, bandTop);
  const open = list.filter((c) => c.open);
  if (open.length) return open.reduce((a, b) => (seen(b) > seen(a) ? b : a)).id;
  const mid = (bandTop + bandBottom) / 2, dist = (c) => Math.abs((c.top + c.bottom) / 2 - mid);
  return list.reduce((a, b) => (dist(b) < dist(a) ? b : a)).id;
}

/** What the preview should show for the studio tab being edited. null fields mean "leave it where it is". */
export function previewTarget(D, panel, sel = {}, focusSec = '') {
  const pages = (D && D.pages) || [];
  const pageOf = (secId) => pages.find((p) => (p.sections || []).some((s) => s.id === secId));
  if (panel === 'pages') {
    const p = pages.find((x) => x.id === sel.pages) || pages[0]; if (!p) return { page: null, sec: null, modal: null };
    const sec = focusSec && (p.sections || []).some((s) => s.id === focusSec) ? focusSec : null;
    return { page: p.id, sec, modal: null };
  }
  if (panel === 'carousels') {
    const p = sel.carousels ? pageOf(sel.carousels) : pages.find((x) => (x.sections || []).some((s) => s.type === 'heroCarousel'));
    const sec = p && sel.carousels && pageOf(sel.carousels) === p ? sel.carousels : null;
    return { page: p ? p.id : null, sec, modal: null };
  }
  if (panel === 'blog') {
    const post = ((D && D.posts) || []).find((x) => x.id === sel.blog);
    return { page: post ? 'post/' + (post.slug || post.id) : null, sec: null, modal: null };
  }
  if (panel === 'modals') return { page: null, sec: null, modal: sel.modals || null };
  if (panel === 'langcheck' && typeof sel.langcheck === 'string' && sel.langcheck) { // Language check: "page:<id>:<section>" or "modal:<id>"
    const [kind, id, sec] = sel.langcheck.split(':');
    if (kind === 'modal') return { page: null, sec: null, modal: id || null };
    if (kind === 'page' && pages.some((p) => p.id === id)) return { page: id, sec: focusSec || sec || null, modal: null };
  }
  if (panel === 'carouselLib') { // a carousel of the list, shown on its own (site.js: #_ad/<id>)
    const list = ((D && D.adCarousels) || []).filter((x) => x && x.id);
    const a = list.find((x) => x.id === sel.carouselLib) || list[0];
    return { page: a ? '_ad/' + a.id : null, sec: null, modal: null };
  }
  if (panel === 'blockLib') { // a saved section, shown on its own (site.js: #_blk/<id>)
    const b = ((D && D.blocks) || []).find((x) => x && x.id === sel.blockLib) || ((D && D.blocks) || [])[0];
    return { page: b ? '_blk/' + b.id : null, sec: null, modal: null };
  }
  return { page: null, sec: null, modal: null };
}

const IC = {
  pv: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2"/><rect x="11" y="10" width="8" height="5" rx="1"/><path d="M8 21h8"/></svg>',
  desk: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>',
  follow: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  reload: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.6"/><path d="M20 4v4.6h-4.6"/></svg>',
  dock: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/></svg>',
  float: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="11" width="7" height="6" rx="1"/></svg>',
  min: '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',
  max: '<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
  x: '<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>',
  pick: '<svg viewBox="0 0 24 24"><path d="M4 4l7 17 2.5-7.5L21 11z"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
};

function load() { try { return lpState(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return lpState(null); } }
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }

/**
 * Adds the live preview to the studio.
 * @param {HTMLElement} root  the studio (.adm); the window lives inside it, so it goes away with the studio
 * @param {{ draft: () => any, where: () => { panel: string, sel: object }, onChange?: () => void }} api
 * @returns {{ toggle(): void, changed(): void, isOpen(): boolean }}
 */
export function mountLivePreview(root, api) {
  let S = load(), ready = false, sentCfg = '', sentGo = '', focusSec = '', timer = 0;
  /* Saved sections open the preview by themselves (auto): what it was before, so leaving that tab puts it back; autoOff = closed by hand there */
  let auto = null, autoOff = false;
  const keep = () => save(auto ? { ...S, ...auto } : S);
  const phoneMq = matchMedia(`(max-width:${LP_LIMITS.phoneBelow}px)`);
  const layout = () => (phoneMq.matches ? (auto ? 'top' : 'sheet') : S.mode === 'split' && innerWidth >= LP_LIMITS.splitFrom ? 'split' : 'float');

  const frame = h('iframe', { class: 'lp-frame', title: 'Live preview of the draft site', tabindex: '0' });
  const stage = h('div', { class: 'lp-stage' }, frame);
  const btn = (cls, title, icon, onclick) => h('button', { class: 'lp-b ' + cls, type: 'button', title, 'aria-label': title, html: icon, onclick });
  const devKey = () => (phoneMq.matches ? 'sheetDevice' : 'device'), dev = () => S[devKey()];
  const bDesk = btn('dev', 'Computer width', IC.desk, () => set({ [devKey()]: 'desktop' }));
  const bPhone = btn('dev', 'Phone width', IC.phone, () => set({ [devKey()]: 'phone' }));
  const bFollow = btn('fol', 'Follow what I edit', IC.follow, () => { set({ follow: !S.follow }); if (S.follow) schedule(0); });
  const bDock = btn('dock', '', IC.dock, () => set({ mode: S.mode === 'split' ? 'float' : 'split', min: false }));
  const bMin = btn('min', '', IC.min, () => set({ min: !S.min }));
  /* Edit on page: a tap in the preview opens that text or picture in the side panel (pageedit.js). */
  let picking = false;
  const bPick = h('button', { class: 'lp-b pick', type: 'button', 'aria-pressed': 'false', title: 'Edit on page: tap any text or picture in the preview to change it', html: IC.pick + '<span>Edit on page</span>', onclick: () => setPicking(!picking) });
  function setPicking(on) {
    const was = picking; picking = !!on; bPick.setAttribute('aria-pressed', String(picking)); win.classList.toggle('is-picking', picking); sendPick();
    if (was && !picking && api.onPickEnd) api.onPickEnd();
  }
  /* gaps: may this person add sections on the page / in a modal ("+ Add section here" lines in the preview) */
  const sendPick = () => send({ type: 'dorma:pickmode', on: picking, gaps: picking && api.pickGaps ? api.pickGaps() : null });
  let scaleNow = 1;
  const title = h('span', { class: 'lp-t' }, h('i'), 'Live preview', h('small', { text: 'Draft' }));
  const bar = h('div', { class: 'lp-bar' }, title,
    h('span', { class: 'lp-tools' }, bPick, bDesk, bPhone, bFollow, btn('rel', 'Reload the preview', IC.reload, reload), bDock, bMin, btn('cls', 'Close the preview', IC.x, () => { if (auto) { autoOff = true; endAuto(false); } else set({ open: false }); })));
  const grip = h('span', { class: 'lp-resize', title: 'Drag to resize', 'aria-hidden': 'true' });
  const edge = h('span', { class: 'lp-edge', title: 'Drag to change the width', 'aria-hidden': 'true' });
  const win = h('section', { class: 'lp', 'aria-label': 'Live preview' }, bar, stage, grip, edge);
  /* Phones: one floating pill, always in reach while scrolling through sections. "Preview" opens the live preview sheet
     at the section being edited; the second button shows the whole page full screen, at that section (api.fullPage). */
  const fabOpen = h('button', { class: 'lp-fab-b', type: 'button', html: IC.pv + '<span>Preview</span>', title: 'Live preview here, at the section you are editing', 'aria-label': 'Open the live preview at the section you are editing', onclick: () => { const v = api.secInView && api.secInView(); if (v) { focusSec = v; sentGo = ''; } set({ open: true, min: false }); } });
  const fabFull = api.fullPage ? h('button', { class: 'lp-fab-b full', type: 'button', html: IC.full + '<span>Full page</span>', title: 'See the whole page full screen, starting at the section you are editing', 'aria-label': 'See the whole page full screen, starting at the section you are editing', onclick: () => api.fullPage(target()) }) : null;
  const fab = h('div', { class: 'lp-fab', role: 'group', 'aria-label': 'Preview' }, fabOpen, fabFull);
  root.append(win); if (!api.noPages) root.append(fab);

  const active = () => win.isConnected && S.open && !S.min;
  /* What is being edited now: the page (or post, block…) and the section, as the preview would follow it */
  const target = () => { const w = api.where(); return previewTarget(api.draft(), w.panel, w.sel, (api.secInView && api.secInView()) || focusSec); };
  function send(msg) { if (frame.contentWindow) frame.contentWindow.postMessage(msg, location.origin); }
  /* A choice being tried (trypanel.js): the preview shows a copy of the draft with it. The draft itself is not changed. */
  let over = null, overGo = '';
  /* Language check: parts with a missing language are outlined in the preview ([{ sec, modal, text, need }] or null) */
  let marks = null, marksFocus = null;
  function push(force) {
    if (!ready || !active()) return;
    const O = over ? over.build() : null;
    const D = O ? O.cfg : api.draft(); if (!D) return;
    const cfg = JSON.stringify(D);
    const w = api.where(), t = previewTarget(api.draft() || D, w.panel, w.sel, focusSec), go = JSON.stringify(t);
    const msg = { type: 'dorma:preview' };
    if (force || cfg !== sentCfg) { msg.cfg = D; sentCfg = cfg; }
    if (O && O.modal && overGo !== O.key) { msg.go = { modal: O.modal }; overGo = O.key; }
    else if (!O && S.follow && (force || go !== sentGo)) { msg.go = t; sentGo = go; }
    if (msg.cfg || msg.go) send(msg);
  }
  function schedule(ms = 450) { if (!active()) return; clearTimeout(timer); timer = setTimeout(() => push(false), ms); }
  /* A page asked for by the studio (the style preview "How your site looks"): shown even when the preview is not following edits */
  let askPage = '';
  function reload() { ready = false; sentCfg = ''; sentGo = ''; frame.src = location.origin + location.pathname + '?dpreview=1#' + (askPage || (api.draft() || {}).site?.homePage || ''); }
  const onMsg = (e) => {
    if (!win.isConnected) { removeEventListener('message', onMsg); return; }
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === 'dorma:pick') {
      /* Edit on page answers true: the change is made in a side panel, so the preview stays open and keeps listening for taps. */
      const keep = api.onPick ? api.onPick(e.data) === true : false;
      if (!keep) {
        setPicking(false);
        if (layout() === 'sheet') set({ open: false }); // on a phone the full editor needs the whole screen
      }
      return;
    }
    /* Add, duplicate, hide or delete from the bar on the picked part, or "+ Add section here" between sections (embedtools.js) */
    if (e.data.type === 'dorma:act') { if (picking && api.onAct) api.onAct(String(e.data.act || '')); return; }
    if (e.data.type === 'dorma:addat') { if (picking && api.onAddAt) api.onAddAt(e.data); return; }
    /* "Change these in …" on the style preview page: open that studio tab */
    if (e.data.type === 'dorma:goto') { if (api.onGoto) api.onGoto(String(e.data.panel || '')); return; }
    if (e.data.type !== 'dorma:ready') return;
    ready = true; sentCfg = ''; sentGo = ''; send({ type: 'dorma:ui', scale: scaleNow }); if (picking) sendPick(); push(true);
    if (marks) { send({ type: 'dorma:marks', list: marks, focus: marksFocus }); marksFocus = null; }
    if (askPage) { send({ type: 'dorma:preview', go: { page: askPage } }); askPage = ''; }
  };
  addEventListener('message', onMsg);

  function fit() {
    const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    const f = fitFrame(r.width, r.height, dev());
    Object.assign(frame.style, { width: f.width + 'px', height: f.height + 'px', transform: `scale(${f.scale})`, left: f.left + 'px' });
    if (f.scale !== scaleNow) { scaleNow = f.scale; if (ready) send({ type: 'dorma:ui', scale: scaleNow }); }
  }
  new ResizeObserver(() => fit()).observe(stage);

  function endAuto(open) { if (!auto) return; const was = auto; auto = null; S = { ...S, ...was, open }; save(S); apply(); if (api.onChange) api.onChange(); }
  function apply() {
    const L = layout();
    win.dataset.layout = L; win.dataset.device = dev();
    win.hidden = !S.open; fab.hidden = S.open || L !== 'sheet';
    bPick.hidden = L === 'top';
    root.classList.toggle('lp-top', S.open && L === 'top');
    if (L === 'top') { const hd = root.querySelector('.adm-head'); root.style.setProperty('--lp-at', Math.round(hd ? hd.getBoundingClientRect().height : 0) + 'px'); }
    win.classList.toggle('is-min', S.min && L !== 'sheet');
    bDesk.setAttribute('aria-pressed', String(dev() === 'desktop')); bPhone.setAttribute('aria-pressed', String(dev() === 'phone'));
    bFollow.setAttribute('aria-pressed', String(S.follow)); bFollow.title = S.follow ? 'Following what you edit. Tap to stay on this page' : 'Staying on this page. Tap to follow what you edit';
    bDock.hidden = phoneMq.matches || innerWidth < LP_LIMITS.splitFrom;
    bDock.innerHTML = S.mode === 'split' ? IC.float : IC.dock; bDock.title = S.mode === 'split' ? 'Float the preview' : 'Show the preview beside the studio'; bDock.setAttribute('aria-label', bDock.title);
    bMin.hidden = L === 'sheet'; bMin.innerHTML = S.min ? IC.max : IC.min; bMin.title = S.min ? 'Restore the preview' : 'Minimise the preview'; bMin.setAttribute('aria-label', bMin.title);
    root.classList.toggle('lp-split', S.open && L === 'split');
    if (L === 'split') { const w = splitWidth(S.splitW, innerWidth); root.style.setProperty('--lp-w', w + 'px'); Object.assign(win.style, { left: '', top: '', width: '', height: '' }); }
    else if (L === 'float') { const b = clampBox(S, innerWidth, innerHeight); Object.assign(win.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: S.min ? '' : b.h + 'px' }); }
    else Object.assign(win.style, { left: '', top: '', width: '', height: '' });
    if (S.open && !frame.getAttribute('src')) reload(); // the frame only loads once the preview is first opened
    fit();
    if (active()) schedule(0);
  }
  function set(patch) { const was = S.open; S = { ...S, ...patch }; if (auto && 'mode' in patch) auto.mode = patch.mode; keep(); apply(); if (was !== S.open && api.onChange) api.onChange(); }

  /* Dragging the bar moves the window; the corner resizes it; the left edge sets the docked width.
     The frame ignores the pointer while dragging, so the drag isn't lost over it. */
  function drag(el, onMove, ok = () => true) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !ok(e)) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId); win.classList.add('dragging');
      const start = { x: e.clientX, y: e.clientY, s: { ...S, ...clampBox(S, innerWidth, innerHeight) } };
      const move = (ev) => onMove(ev.clientX - start.x, ev.clientY - start.y, start.s);
      const up = () => { el.removeEventListener('pointermove', move); win.classList.remove('dragging'); keep(); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', up, { once: true });
    });
  }
  drag(bar, (dx, dy, s) => { S = { ...S, x: s.x + dx, y: s.y + dy }; apply(); }, (e) => layout() === 'float' && !e.target.closest('button'));
  drag(grip, (dx, dy, s) => { S = { ...S, w: s.w + dx, h: s.h + dy }; apply(); }, () => layout() === 'float' && !S.min);
  drag(edge, (dx, dy, s) => { S = { ...S, splitW: splitWidth(s.splitW - dx, innerWidth) }; apply(); }, () => layout() === 'split');
  bar.addEventListener('dblclick', (e) => { if (layout() === 'float' && !e.target.closest('button')) set({ min: !S.min }); });

  /* Follow the section being edited: any click inside a section's editor points the preview at that section. */
  root.addEventListener('click', (e) => {
    if (win.contains(e.target)) return;
    const s = e.target.closest && e.target.closest('[data-sec]'); if (s && root.contains(s) && !s.closest('.site-nav')) focusSec = s.dataset.sec;
    schedule(250);
  });
  const onResize = () => { if (!win.isConnected) { removeEventListener('resize', onResize); return; } apply(); };
  addEventListener('resize', onResize);
  phoneMq.addEventListener('change', () => { if (win.isConnected) apply(); });
  apply();

  return {
    toggle() { if (auto && S.open) { autoOff = true; endAuto(false); return; } set({ open: !S.open, min: false }); },
    /** Saved sections: opens by itself (beside the studio when there is room, across the top on phones) and goes back to how it
     *  was when that tab is left. Closed by hand, it stays closed until asked for again (force). */
    auto(on, force) {
      if (!on) { if (auto) endAuto(auto.open); return; }
      if (force) autoOff = false; if (autoOff) return;
      if (!auto) { auto = { open: S.open, mode: S.mode, min: S.min }; S = { ...S, open: true, min: false, mode: 'split' }; apply(); if (api.onChange) api.onChange(); } else if (force) set({ open: true, min: false });
      schedule(150);
    },
    /** Opens the preview with "Edit on page" switched on. */
    pick() { set({ open: true, min: false }); setPicking(true); },
    /** Switches Edit on page off (the side panel was closed). */
    stopPick() { if (picking) setPicking(false); },
    isPicking: () => picking,
    /** Tells the preview which level of the tapped part is picked and what can be done to it (null clears the bar). */
    level(spec) { if (ready) send({ type: 'dorma:level', level: spec || null }); },
    /** The Edit on page sheet covers this many screen pixels of the preview's bottom (phones); the bar on the page stays above it. */
    cover(px) { if (ready) send({ type: 'dorma:cover', px: (px || 0) / (scaleNow || 1) }); },
    /** Who may add sections changed (or a modal opened): the "+ Add section here" lines are drawn again. */
    pickAgain() { if (picking) sendPick(); },
    /** The preview window on screen, so the side panel can sit beside it. */
    box: () => (S.open && win.isConnected ? win.getBoundingClientRect() : null),
    layout,
    changed() { schedule(); },
    /** Shows a copy of the draft instead of the draft ({ build: () => ({ cfg, modal, key }) }), or the draft again (null). */
    override(o) { over = o || null; overGo = ''; sentCfg = ''; schedule(0); },
    panelChanged() { focusSec = ''; schedule(150); },
    /** Points the preview at one section (just added or moved). */
    focus(secId) { focusSec = secId || ''; sentGo = ''; schedule(200); },
    isOpen: () => S.open,
    /** The page and section being edited ({ page, sec, modal }), as the preview follows them. */
    target,
    /** Outlines the parts missing a language (Language check), or clears the outlines (null). */
    marks(list, focus = null) { marks = list && list.length ? list : null; if (ready) send({ type: 'dorma:marks', list: marks, focus }); else marksFocus = focus; },
    /** Opens the preview on one page that is not in the draft's page list (STYLE_PAGE, "How your site looks"). */
    showPage(id) {
      const w = api.where(); sentGo = JSON.stringify(previewTarget(api.draft(), w.panel, w.sel, focusSec)); // don't jump straight back to what is being edited
      if (ready) { send({ type: 'dorma:preview', go: { page: id } }); } else askPage = id;
      if (!S.open || S.min) set({ open: true, min: false });
    },
  };
}
