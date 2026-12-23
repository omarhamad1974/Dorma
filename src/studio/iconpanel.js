/* ================= ADDING ICONS (studio) =================
   Studio → Library → Icon library, and the "＋ More icons" button under every icon picker:
   - Upload SVG files: one or many files (or a sprite file holding many icons), dropped or chosen; each is cleaned
     (svgimport.js prepareSvg, then core.js sanitizeSvg) and named from its file name.
   - Find free icons: search thousands of open-licence icons (Lucide, Tabler, Phosphor, Material, Remix, brand logos)
     through the free Iconify service; the picked ones are copied into the site, so nothing loads from outside later.
   Every added icon lands in cfg.icons with a group, and shows in every icon picker on the studio. */
import { h, esc, sanitizeSvg, uid } from './core';
import { Store } from './store';
import { touch, toast } from './admin';
import { iconsFromFile, prepareSvg, sameIcon, FREE_SETS, searchUrl, dataUrl, iconFromData, splitName, iconName } from './svgimport';
import { PACK, PACK_GROUPS, ensureIcon, packNotInSite, matchIcons } from './iconpack';

const ST = { q: '', sets: FREE_SETS.slice(0, 6).map(s => s[0]), colours: 'theme', group: '', bq: '', bgroup: '' };

/** Built-in icons (iconpack.js) the site doesn't have yet: search in English or Arabic, a group list, one tap adds. */
function builtInBox(D, done) {
  const wrap = h('div', { class: 'ia-col ia-built' });
  const q = h('input', { type: 'search', value: ST.bq, placeholder: 'Find: printer, banner, لافتة, هدايا…', 'aria-label': 'Find a built-in icon', style: 'flex:1;min-width:180px' });
  const gs = h('select', { 'aria-label': 'Built-in icon group' }, h('option', { value: '', text: 'All groups' }), ...PACK_GROUPS.map(g => h('option', { value: g, text: g + ' (' + PACK.filter(p => p.group === g).length + ')' })));
  gs.value = ST.bgroup;
  const res = h('div', { class: 'ia-res' }), allBtn = h('button', { class: 'btn sm', type: 'button' });
  const shown = () => matchIcons(packNotInSite(D, ST.bgroup), ST.bq);
  const draw = () => { res.textContent = ''; const list = shown();
    list.forEach(p => { const b = h('button', { type: 'button', class: 'ia-ic', title: p.label + ' · ' + p.group + ' · ' + p.ar, 'aria-label': 'Add ' + p.label, html: sanitizeSvg(p.svg) + `<span>${esc(p.label)}</span>` });
      b.addEventListener('click', () => { ensureIcon(D, p.id); done({ ids: [p.id], added: 1, same: 0 }, 'icon'); draw(); }); res.append(b); });
    if (!list.length) res.append(h('p', { class: 'hint', text: packNotInSite(D).length ? 'No built-in icon matches. Try another word, or the free icon sets.' : 'All built-in icons are in your icons already.' }));
    allBtn.hidden = list.length < 2 || list.length > 60; allBtn.textContent = 'Add these ' + list.length; };
  allBtn.addEventListener('click', () => { const ids = shown().map(p => ensureIcon(D, p.id)).filter(Boolean); done({ ids, added: ids.length, same: 0 }, 'icon'); draw(); });
  q.addEventListener('input', () => { ST.bq = q.value; draw(); });
  gs.addEventListener('change', () => { ST.bgroup = gs.value; draw(); });
  draw();
  wrap.append(h('h3', { text: 'Built-in icons for print and advertising work' }), h('div', { class: 'pick-row' }, q, gs, allBtn), res,
    h('p', { class: 'hint', style: 'margin:0', text: 'The two-tone ones are drawn for Dorma or come from Phosphor Icons; the line ones from Tabler Icons (both MIT licence: free on a business website). One tap copies an icon into your icons. Icon pickers find these too when you type a word.' }));
  return wrap;
}

/** The groups icons are kept in, with counts: [[name, n]]. Icons without one are "Dorma". */
export function iconGroups(D) {
  const m = new Map(); (D.icons || []).forEach(ic => { const g = groupOf(ic); m.set(g, (m.get(g) || 0) + 1); });
  return [...m.entries()];
}
export const groupOf = ic => (ic && ic.group) || 'Dorma';

/** Adds icons to the site (skipping drawings already there). Returns the ids of the added (or matching) icons. */
export function addIcons(D, list, { group = '' } = {}) {
  D.icons = D.icons || []; const ids = []; let added = 0, same = 0;
  list.forEach(x => {
    const clean = sanitizeSvg(x.svg); if (!clean) return;
    const have = D.icons.find(ic => sameIcon(sanitizeSvg(ic.svg), clean));
    if (have) { ids.push(have.id); same++; return; }
    const ic = { id: uid('i'), label: x.name || 'Icon', svg: clean, ...(group || x.group ? { group: group || x.group } : {}), ...(x.source ? { source: x.source } : {}), ...(x.licence ? { licence: x.licence } : {}) };
    D.icons.push(ic); ids.push(ic.id); added++;
  });
  return { ids, added, same };
}

/** Upload + free icon search, in one box. onAdded(ids) after icons are added. opts.compact for pickers. */
export function iconAdder(onAdded, opts = {}) {
  const D = Store.draft;
  const box = h('div', { class: 'ia' + (opts.compact ? ' compact' : '') });
  /* colours */
  const colourSel = h('select', { 'aria-label': 'Colours of added icons' },
    h('option', { value: 'theme', text: 'Use the site’s icon colour (recommended)' }), h('option', { value: 'keep', text: 'Keep the original colours (logos)' }));
  colourSel.value = ST.colours; colourSel.addEventListener('change', () => { ST.colours = colourSel.value; });
  const groupIn = h('input', { type: 'text', list: 'ia-groups', value: ST.group, placeholder: 'Group (e.g. Contact, Brands)', 'aria-label': 'Group for the added icons', style: 'width:220px' });
  groupIn.addEventListener('input', () => { ST.group = groupIn.value.trim(); });
  const dl = h('datalist', { id: 'ia-groups' }, ...iconGroups(D).map(([g]) => h('option', { value: g })));
  const done = (r, what) => {
    if (!r.ids.length) return;
    touch(); toast(r.added ? `Added ${r.added} ${what}${r.added === 1 ? '' : 's'}${r.same ? ` (${r.same} already there)` : ''}.` : 'Already in your icons.');
    onAdded && onAdded(r.ids);
  };

  /* ---- upload ---- */
  const file = h('input', { type: 'file', accept: '.svg,image/svg+xml', multiple: true, hidden: true });
  const report = h('div', { class: 'ia-report', 'aria-live': 'polite' });
  const take = async files => {
    const list = [], bad = [];
    for (const f of [...files]) {
      if (!/\.svg$/i.test(f.name) && f.type !== 'image/svg+xml') { bad.push(f.name + ': not an SVG file'); continue; }
      const text = await f.text();
      iconsFromFile(f.name, text, { colours: ST.colours, prefix: uid('s') }).forEach(x => x.error ? bad.push(x.name + ': ' + x.error) : list.push({ ...x, source: 'upload' }));
    }
    report.textContent = ''; bad.forEach(b => report.append(h('p', { class: 'hint warn', text: b })));
    done(addIcons(D, list, { group: ST.group || 'Uploaded' }), 'icon');
  };
  file.addEventListener('change', () => { if (file.files.length) take(file.files); file.value = ''; });
  const drop = h('div', { class: 'ia-drop', tabindex: '0', role: 'button', 'aria-label': 'Upload SVG files',
    html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/></svg><span><b>Upload SVG files</b> or drop them here. Several at once, or one file holding many icons.</span>' });
  drop.addEventListener('click', () => file.click());
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) take(e.dataTransfer.files); });

  /* paste code */
  const paste = h('textarea', { rows: 3, placeholder: 'Or paste SVG code here', 'aria-label': 'SVG code' });
  const pasteName = h('input', { type: 'text', placeholder: 'Name', 'aria-label': 'Name of the pasted icon', style: 'width:160px' });
  const pasteBtn = h('button', { class: 'btn sm', type: 'button', text: 'Add pasted SVG', onclick: () => {
    const r = prepareSvg(paste.value, { colours: ST.colours, prefix: uid('p') });
    if (!r.ok) { report.textContent = ''; report.append(h('p', { class: 'hint warn', text: r.note })); return; }
    report.textContent = ''; done(addIcons(D, [{ name: pasteName.value.trim() || 'Pasted icon', svg: r.svg, source: 'paste' }], { group: ST.group || 'Uploaded' }), 'icon'); paste.value = ''; pasteName.value = ''; } });

  /* ---- free icon search ---- */
  const q = h('input', { type: 'search', value: ST.q, placeholder: 'Search free icons: phone, whatsapp, printer, truck…', 'aria-label': 'Search free icons', style: 'flex:1;min-width:180px' });
  const go = h('button', { class: 'btn sm primary', type: 'button', text: 'Search' });
  const chips = h('div', { class: 'ia-sets', role: 'group', 'aria-label': 'Icon sets' }, ...FREE_SETS.map(([k, name, lic, about]) => {
    const b = h('button', { type: 'button', class: 'chip' + (ST.sets.includes(k) ? ' on' : ''), title: about + ' · ' + lic + ' licence, free for commercial use', text: name, 'aria-pressed': String(ST.sets.includes(k)) });
    b.addEventListener('click', () => { ST.sets = ST.sets.includes(k) ? ST.sets.filter(x => x !== k) : [...ST.sets, k]; b.classList.toggle('on'); b.setAttribute('aria-pressed', String(ST.sets.includes(k))); });
    return b; }));
  const res = h('div', { class: 'ia-res' }), bar = h('div', { class: 'ia-bar', hidden: true });
  const picked = new Map(); // full name → svg
  const drawBar = () => { bar.hidden = !picked.size; bar.textContent = '';
    if (!picked.size) return;
    bar.append(h('span', { text: picked.size + ' picked' }),
      h('button', { class: 'btn sm primary', type: 'button', text: 'Add ' + picked.size + ' icon' + (picked.size === 1 ? '' : 's'), onclick: () => {
        const list = [...picked.entries()].map(([full, svg]) => { const [set, n] = splitName(full), info = FREE_SETS.find(s => s[0] === set) || [];
          const r = prepareSvg(svg, { colours: ST.colours, prefix: uid('f') }); return r.ok ? { name: iconName(n), svg: r.svg, source: full, licence: info[2] || '', group: info[1] || 'Free icons' } : null; }).filter(Boolean);
        picked.clear(); [...res.querySelectorAll('.on')].forEach(b => b.classList.remove('on')); drawBar();
        done(addIcons(D, list, { group: ST.group }), 'icon'); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Clear', onclick: () => { picked.clear(); [...res.querySelectorAll('.on')].forEach(b => b.classList.remove('on')); drawBar(); } })); };
  const search = async () => {
    const term = q.value.trim(); ST.q = term; if (!term) { q.focus(); return; }
    if (!ST.sets.length) { res.textContent = ''; res.append(h('p', { class: 'hint', text: 'Pick at least one icon set.' })); return; }
    res.textContent = ''; res.append(h('p', { class: 'hint', text: 'Searching…' }));
    try {
      const r = await fetch(searchUrl(term, ST.sets, 120)); if (!r.ok) throw new Error('HTTP ' + r.status);
      const names = ((await r.json()).icons || []).slice(0, 120);
      if (!names.length) { res.textContent = ''; res.append(h('p', { class: 'hint', text: 'Nothing found. Try another word in English (e.g. "call" instead of "phone number").' })); return; }
      const bySet = {}; names.forEach(full => { const [s, n] = splitName(full); (bySet[s] = bySet[s] || []).push(n); });
      const svgs = {};
      await Promise.all(Object.entries(bySet).map(async ([s, list]) => { const d = await (await fetch(dataUrl(s, list))).json(); list.forEach(n => { const v = iconFromData(d, n); if (v) svgs[s + ':' + n] = v; }); }));
      res.textContent = '';
      names.filter(n => svgs[n]).forEach(full => {
        const [s, n] = splitName(full), info = FREE_SETS.find(x => x[0] === s) || [];
        const shown = sanitizeSvg(prepareSvg(svgs[full], { colours: ST.colours, prefix: 'v' + Math.random().toString(36).slice(2, 7) }).svg);
        const b = h('button', { type: 'button', class: 'ia-ic' + (picked.has(full) ? ' on' : ''), title: iconName(n) + ' · ' + (info[1] || s), 'aria-label': iconName(n) + ', ' + (info[1] || s), html: shown + `<span>${esc(iconName(n))}</span>` });
        b.addEventListener('click', () => { if (picked.has(full)) picked.delete(full); else picked.set(full, svgs[full]); b.classList.toggle('on', picked.has(full)); drawBar(); });
        res.append(b);
      });
    } catch (e) {
      res.textContent = '';
      res.append(h('p', { class: 'hint warn', text: 'The free icon search could not be reached (' + (e && e.message || 'offline') + '). Uploading SVG files still works.' }));
    }
  };
  go.addEventListener('click', search); q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });

  box.append(
    h('div', { class: 'ia-opts' }, colourSel, groupIn, dl),
    builtInBox(D, done),
    h('div', { class: 'ia-cols' },
      h('div', { class: 'ia-col' }, h('h3', { text: 'Your own SVG files' }), drop, file, h('div', { class: 'ia-paste' }, paste, h('div', { class: 'pick-row' }, pasteName, pasteBtn)), report),
      h('div', { class: 'ia-col' }, h('h3', { text: 'Free icon sets' }), h('div', { class: 'pick-row' }, q, go), chips, bar, res,
        h('p', { class: 'hint', style: 'margin:0', text: 'Open licences (ISC, MIT, Apache 2.0, CC0): free on a business website. Picked icons are copied into your site. Brand logos belong to their owners; use them only to link to that brand.' }))));
  return box;
}

/** A filter row for long icon lists: search words + group chips. onChange() redraws. */
export function iconSearchBox(state, D, onChange) {
  const row = h('div', { class: 'ia-filter' });
  const q = h('input', { type: 'search', value: state.q || '', placeholder: 'Find an icon (English or Arabic)', 'aria-label': 'Find an icon' });
  q.addEventListener('input', () => { state.q = q.value; onChange(); });
  row.append(q);
  const groups = iconGroups(D);
  if (groups.length > 1) {
    const s = h('select', { 'aria-label': 'Icon group' }, h('option', { value: '', text: 'All groups (' + (D.icons || []).length + ')' }), ...groups.map(([g, n]) => h('option', { value: g, text: g + ' (' + n + ')' })));
    s.value = state.group || ''; s.addEventListener('change', () => { state.group = s.value; onChange(); }); row.append(s);
  }
  return row;
}
/** Icons matching a filter state ({ q, group }): forgiving, English or Arabic words (iconpack.js matchIcons). */
export function filterIcons(list, state) {
  return matchIcons((list || []).filter(ic => !state.group || groupOf(ic) === state.group), state.q);
}
