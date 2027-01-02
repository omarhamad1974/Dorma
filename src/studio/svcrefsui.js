/* ================= STUDIO › WRITING HELP › SERVICE REFERENCES =================
   The editor's writing references for each service (brief, links, editorial notes; rules in svcrefs.js):
   - bring them in from a Markdown file, matched to the services tree by name (unmatched ones wait to be linked),
     and download them again as the same kind of file;
   - edit each service's reference here or in Pages and content → Services and categories;
   - "Write every service": short name, short and longer description (and missing Arabic names), English and Arabic,
     from each service's own reference, checked in a list before anything changes, with Undo.
   Write with AI and Fill missing content add the reference of the service they are writing about (svcFor). */
import { h } from './core';
import { Store, callFunction, saveSnapshot } from './store';
import { askAi, isFatal, isStopped, pause, stopper } from './aicall';
import { card, toast, touch, openPanel } from './admin';
import { confirmed } from './confirmdlg';
import { serviceTextsLink } from './langpanel';
import { checkAi, aiEnabled, tuneBlock } from './ai';
import { STATUS_TEXT } from './aitext';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { labelOf, catChain } from './libcats';
import { parseRefs, matchEntries, applyImport, exportRefs, refsToUse, refPrompt, categoryOf, linkLoose, nameChanges, applyNames, namesToGlossary,
  serviceCats, foldersWithRef, refSettings, refCounts, refStatus, cleanRef, hasRef, hostOf, writePlan, serviceRequest, applyWritten, WRITE_PARTS, MAX_LINKS } from './svcrefs';
import { finder, finderCard } from './reffinderui';
import { knows } from './aiknow';
import { fileHere } from './anyfilepanel';
import './svcrefs.css';
import { lengthsLink } from './lengthspanel';

const GAP_MS = 8000; // the AI service allows 8 requests a minute per editor
const ar = (c) => (c && c.label && typeof c.label === 'object' ? c.label.ar || '' : '');
const nameOf = (c) => labelOf(c) || ar(c) || c.id;
const depth = (D, c) => Math.max(0, catChain(D, c.id).length - 1);
const indent = (D, c) => '  '.repeat(depth(D, c) * 2);
const pairText = (v) => (typeof v === 'string' ? { en: v, ar: '' } : v && typeof v === 'object' ? { en: v.en || '', ar: v.ar || '' } : { en: '', ar: '' });
const arabicSite = () => { const l = Store.draft && Store.draft.site && Store.draft.site.languages; return l === 'both' || l === 'ar'; };

/* ---------- used by Write with AI and Fill missing content ---------- */
/** The reference block and links for a request, or null. pick: a service id, "none", or "" (automatic). */
export function svcFor(D, { pick = '', obj = null, text = '' } = {}) {
  const ids = refsToUse(D, { pick, cat: categoryOf(D, obj), text });
  const r = refPrompt(D, ids);
  return r.text ? { ...r, ids } : null;
}
/** The "Service reference" line in the AI window: automatic (names the service found), one service, or none. */
export function svcRefRow(D, st, { obj = null, text = '' } = {}) {
  const withRef = [...serviceCats(D).filter(hasRef), ...foldersWithRef(D)];
  if (!withRef.length || !refSettings(D).on) return null;
  const auto = svcFor(D, { obj, text });
  const sel = h('select', { 'aria-label': 'Service reference' },
    h('option', { value: '', text: auto ? 'Automatic: ' + auto.names[0] : 'Automatic: none found' }),
    ...withRef.map((c) => h('option', { value: c.id, text: indent(D, c) + nameOf(c), selected: st.svc === c.id })),
    h('option', { value: 'none', text: 'Don\'t use one', selected: st.svc === 'none' }));
  sel.addEventListener('change', () => { st.svc = sel.value; });
  return h('label', { class: 'ai-f wide sr-pick', title: 'The writing brief, links and notes you keep for this service (Writing help → Service facts for AI). The AI follows them and reads up to 3 of the links.' },
    h('span', { text: 'Service reference' }), sel);
}

/* ---------- one service's reference (here and in Services and categories) ---------- */
export function refEditor(c, onChange = () => {}) {
  const D = Store.draft, box = h('div', { class: 'sr-ed' });
  const changed = () => { const r = cleanRef(c.ref); if (r) c.ref = { ...c.ref, links: r.links }; touch(); onChange(); };
  const get = () => (c.ref = c.ref && typeof c.ref === 'object' ? c.ref : { brief: '', links: [], notes: '' });
  const ta = (key, label, ph, rows = 3, dir = null) => {
    const t = h('textarea', { rows, placeholder: ph, dir, 'aria-label': label }); t.value = (c.ref && c.ref[key]) || '';
    t.addEventListener('input', () => { get()[key] = t.value; touch(); });
    t.addEventListener('change', () => { if (!cleanRef(c.ref)) delete c.ref; changed(); });
    return h('label', { class: 'field wide' }, h('span', { text: label }), t);
  };
  const draw = () => {
    box.textContent = '';
    box.append(
      ta('brief', 'Writing brief (what the AI should explain, an example to use)', 'e.g. Use a high-volume brochure run to explain plates, setup costs and repeatable colour.'),
      ta('briefAr', 'Writing brief in Arabic (optional)', '', 2, 'rtl'));
    const links = h('div', { class: 'sr-links' });
    const drawLinks = () => {
    links.replaceChildren(h('span', { class: 'sr-lbl', text: 'Reference links (the AI reads up to 3 per request; it never copies them or presents their claims as yours)' }));
      ((c.ref && c.ref.links) || []).forEach((l, i) => {
        const u = h('input', { type: 'url', value: l.url || '', placeholder: 'https://…', 'aria-label': 'Link' }), n = h('input', { type: 'text', value: l.label || '', placeholder: 'Name (optional)', 'aria-label': 'Link name' });
        u.addEventListener('change', () => { l.url = u.value.trim(); changed(); });
        n.addEventListener('change', () => { l.label = n.value.trim(); changed(); });
        links.append(h('div', { class: 'sr-link' }, u, n,
          l.url ? h('a', { class: 'btn sm', href: l.url, target: '_blank', rel: 'noopener', text: 'Open' }) : null,
          h('button', { type: 'button', class: 'btn sm danger', text: 'Remove', onclick: () => { c.ref.links.splice(i, 1); if (!cleanRef(c.ref)) delete c.ref; changed(); drawLinks(); } })));
      });
      if (((c.ref && c.ref.links) || []).length < MAX_LINKS) links.append(h('button', { type: 'button', class: 'btn sm', text: 'Add a link', onclick: () => { get().links = [...(c.ref.links || []), { url: '', label: '' }]; drawLinks(); } }));
    };
    drawLinks();
    box.append(links, finder(c, () => { if (!cleanRef(c.ref)) delete c.ref; changed(); drawLinks(); }), ta('notes', 'Editorial notes (for you and the AI only; never published)', 'e.g. Ask the workshop which binding methods are done in house before publishing.', 2));
    const off = h('input', { type: 'checkbox', checked: !!(c.ref && c.ref.off) || null });
    off.addEventListener('change', () => { get().off = off.checked || undefined; if (!off.checked) delete c.ref.off; changed(); });
    box.append(h('label', { class: 'toggle' }, off, h('span', { text: 'Don\'t use it for now' })));
  };
  draw();
  return box;
}

/* ---------- which services have one ---------- */
/** The badge of a service's reference: Missing reference, what is still missing, or Has a reference. */
export function refBadge(r) {
  if (r.state === 'none') return r.hidden ? h('span', { class: 'miss-badge', text: 'No reference' }) : h('span', { class: 'miss-badge st-missing', text: 'Missing reference' });
  if (r.state === 'part') return h('span', { class: 'miss-badge sr-part', text: r.brief ? 'No links' : 'No brief' });
  return h('span', { class: 'miss-badge st-ok', text: 'Has a reference' });
}
/** A line about it: what is written, or whose reference the AI uses meanwhile. */
export function refLine(D, r) {
  const up = r.from && (D.categories || []).find((c) => c && c.id === r.from);
  return [r.brief ? 'brief' : '', r.links ? r.links + ' link' + (r.links > 1 ? 's' : '') : '', r.notes ? 'notes' : '',
    r.unused ? 'not used now' : '', up ? 'the AI uses the reference of ' + nameOf(up) + ' for now' : '', r.hidden ? 'hidden for now' : ''].filter(Boolean).join(' · ');
}
const LIST = { filter: '', q: '' }; // what Each service shows (kept for this visit only)
function refList(D) {
  const count = h('p', { class: 'sr-count', role: 'status' }), chips = h('div', { class: 'lib-kinds', role: 'group', 'aria-label': 'Show' }), list = h('div', { class: 'st-list' });
  const search = h('input', { type: 'search', class: 'st-search', placeholder: 'Find a service', value: LIST.q, 'aria-label': 'Find a service' });
  const row = (c, r) => {
    const mark = h('span', { class: 'sr-mark' }), line = h('small', { class: 'sr-line' });
    const det = h('details', { class: 'st-svc' }, h('summary', {}, h('span', { class: 'st-name' }, h('b', { text: indent(D, c) + (c.ref && c.ref.num ? c.ref.num + ' ' : '') + nameOf(c) }), ar(c) ? ' · ' : null, ar(c) ? h('span', { dir: 'rtl', lang: 'ar', text: ar(c) }) : null, line), mark));
    const paint = (x) => { mark.replaceChildren(refBadge(x)); line.textContent = refLine(D, x); det.classList.toggle('has-gaps', x.state === 'none' && !x.hidden); };
    /* the row stays where it is while it is being written; the list follows the next time a choice above it is pressed */
    det.addEventListener('toggle', () => { if (det.open && det.childNodes.length < 2) det.append(refEditor(c, () => { paint(refStatus(D).find((x) => x.id === c.id)); head(); })); });
    paint(r); return det;
  };
  const head = () => {
    const n = refCounts(D);
    count.textContent = n.missing ? `${n.missing} of ${n.services} services have no reference yet. Open one to write its brief and add links.` : `Every service has a reference (${n.services}).`;
    chips.replaceChildren(...[['none', 'Missing reference', n.missing], ['part', 'No brief or no links', n.part], ['all', 'Every service', refStatus(D).length]].map(([v, l, k]) =>
      h('button', { type: 'button', class: 'chip' + (LIST.filter === v ? ' on' : ''), 'aria-pressed': LIST.filter === v ? 'true' : 'false', text: l + ' (' + k + ')', onclick: () => { LIST.filter = v; draw(); } })));
  };
  const draw = () => {
    head();
    const byId = new Map(serviceCats(D).map((c) => [c.id, c])), q = LIST.q.trim().toLowerCase();
    const rows = refStatus(D).filter((r) => (LIST.filter === 'all' || (r.state === LIST.filter && !r.hidden)) && (!q || (nameOf(byId.get(r.id)) + ' ' + ar(byId.get(r.id))).toLowerCase().includes(q)));
    list.replaceChildren(...(rows.length ? rows.map((r) => row(byId.get(r.id), r)) : [h('p', { class: 'hint', text: q ? 'No service matches.' : LIST.filter === 'none' ? 'No service is missing its reference.' : 'Nothing here.' })]));
  };
  if (!LIST.filter) LIST.filter = refCounts(D).missing ? 'none' : 'all';
  search.addEventListener('input', () => { LIST.q = search.value; draw(); });
  draw();
  return [count, h('div', { class: 'lib-filters lc-filters' }, chips, search), list];
}

/* ---------- the panel ---------- */
let lastUndo = null; // { what, undo }
export function panelSvcRefs(body) {
  const D = Store.draft;
  D.ai = D.ai || {};
  D.ai.svcRefs = { on: true, links: true, rules: '', title: '', intro: '', loose: [], ...(D.ai.svcRefs || {}) };
  const S = D.ai.svcRefs;
  const redraw = () => { body.textContent = ''; panelSvcRefs(body); };
  const n = refCounts(D);
  body.append(h('p', { class: 'adm-intro', text: 'A writing reference for each service: what to explain, links to read for terms and examples, and notes for you. Write with AI and Fill missing content use the reference of the service they are writing about, and "Write every service" fills the services\' names and descriptions from them. Keep it as a Markdown file: bring it in, edit it here, download it again.' }));
  if (lastUndo) body.append(h('div', { class: 'sr-undo' }, h('span', { text: lastUndo.what }), h('button', { type: 'button', class: 'btn sm', text: 'Undo', onclick: () => { lastUndo.undo(); lastUndo = null; touch(); toast('Put back as it was.'); redraw(); } })));

  /* every service's reference, the missing ones first */
  body.append(card('Each service', ...(serviceCats(D).length ? refList(D) : [h('p', { class: 'hint', text: 'There are no services yet. Make the services tree under Pages and content → Services and categories.' })])));

  if (serviceCats(D).length) body.append(finderCard(D, redraw));

  /* 1. the file */
  const fileCard = card('Your references file', h('p', { class: 'hint', text: `${n.withRef} of ${n.services} services have a reference` + (n.loose ? ` · ${n.loose} from the file not linked yet` : '') + '.' }));
  const pick = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true });
  pick.addEventListener('change', async () => { const f = pick.files && pick.files[0]; if (!f) return; preview(await f.text(), f.name); pick.value = ''; });
  const paste = h('textarea', { rows: 4, placeholder: 'Or paste the file here', 'aria-label': 'Paste the references file' });
  const pv = h('div', { class: 'sr-preview' });
  fileCard.append(h('div', { class: 'ai-row' },
    h('button', { type: 'button', class: 'btn primary', text: 'Bring in a file', onclick: () => pick.click() }),
    h('button', { type: 'button', class: 'btn', text: 'Download as a file', onclick: () => download(exportRefs(D), 'service-references.md') }), pick),
  paste, h('div', { class: 'ai-row' }, h('button', { type: 'button', class: 'btn sm', text: 'Read the pasted text', onclick: () => { if (paste.value.trim()) preview(paste.value, 'pasted text'); } })), pv);
  body.append(fileCard);

  function preview(md, from) {
    const p = parseRefs(md); pv.textContent = '';
    if (!p.entries.length) { pv.append(h('p', { class: 'ai-warn', text: 'No services found in ' + from + '. Each one needs a heading like "#### 1.1 Offset printing | طباعة الأوفست".' })); return; }
    const m = matchEntries(D, p.entries), cats = serviceCats(D);
    const list = h('div', { class: 'sr-match' });
    m.forEach((x) => {
      const sel = h('select', { 'aria-label': 'Service for ' + (x.entry.en || x.entry.ar) }, h('option', { value: '', text: 'Not linked: keep it to link later' }),
        ...cats.map((c) => h('option', { value: c.id, text: indent(D, c) + nameOf(c), selected: c.id === x.id })));
      sel.addEventListener('change', () => { x.id = sel.value; x.how = sel.value ? 'you' : ''; drawNames(); });
      list.append(h('div', { class: 'sr-mrow' + (x.id ? '' : ' none') }, h('span', { class: 'sr-num', text: x.entry.num || '' }),
        h('span', { class: 'sr-nm' }, h('b', { text: x.entry.en }), x.entry.ar ? h('span', { dir: 'rtl', text: ' ' + x.entry.ar }) : null), sel));
    });
    const useNames = h('input', { type: 'checkbox', checked: true }), toGloss = h('input', { type: 'checkbox', checked: true });
    const namesBox = h('div', { class: 'sr-names' });
    function drawNames() {
      const ch = nameChanges(D, m); namesBox.textContent = '';
      if (!ch.length) { namesBox.append(h('small', { class: 'hint', text: 'The names in the file are the same as the studio\'s.' })); return; }
      namesBox.append(h('small', { class: 'hint', text: ch.length + ' name' + (ch.length > 1 ? 's' : '') + ' will change:' }),
        h('ul', {}, ...ch.map((c) => h('li', {}, `${c.from.en || '—'} / `, h('span', { dir: 'rtl', text: c.from.ar || '—' }), ' → ', h('b', { text: c.to.en + ' / ' }), h('b', { dir: 'rtl', text: c.to.ar || '—' })))));
    }
    drawNames();
    const linked = () => m.filter((x) => x.id).length;
    pv.append(h('p', {}, h('b', { text: `${p.entries.length} entries in ${from}. ` }), `${linked()} matched a service by name; check the ones below and link any that are missing.`), list,
      h('label', { class: 'toggle' }, useNames, h('span', { text: 'Use the file\'s English and Arabic names for the services' })), namesBox,
      h('label', { class: 'toggle' }, toGloss, h('span', { text: 'Add the service names to Approved wording, so every AI text uses them' })),
      h('div', { class: 'ai-row' }, h('button', { type: 'button', class: 'btn primary', text: 'Bring it in', onclick: () => {
        const undos = [];
        const r = applyImport(D, p, m); undos.push(r.undo);
        if (useNames.checked) undos.push(applyNames(D, nameChanges(D, m)));
        let g = null; if (toGloss.checked) { g = namesToGlossary(D, m.filter((x) => x.id).map((x) => x.id)); undos.push(g.undo); }
        lastUndo = { what: `Brought in ${r.linked} references` + (r.loose ? `, ${r.loose} waiting to be linked` : '') + (g ? `, ${g.added + g.updated} names in Approved wording` : '') + '.', undo: () => undos.reverse().forEach((u) => u()) };
        touch(); toast(lastUndo.what); redraw();
      } }), h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: () => { pv.textContent = ''; } })));
  }

  fileHere('refs', fileCard, preview);

  /* 2. not linked yet */
  if (S.loose.length) {
    const box = card('From the file, not linked to a service yet');
    box.append(h('p', { class: 'hint', text: 'Pick the service each one is about. To add a service first, use Pages and content → Services and categories.' }));
    S.loose.forEach((l, i) => {
      const sel = h('select', { 'aria-label': 'Link ' + (l.en || l.ar) }, h('option', { value: '', text: 'Link to…' }), ...serviceCats(D).map((c) => h('option', { value: c.id, text: indent(D, c) + nameOf(c) + (hasRef(c) ? ' (has one: replace)' : '') })));
      sel.addEventListener('change', () => { if (sel.value && linkLoose(D, i, sel.value)) { touch(); toast('Linked.'); redraw(); } });
      box.append(h('div', { class: 'sr-mrow' }, h('span', { class: 'sr-num', text: l.num || '' }), h('span', { class: 'sr-nm' }, h('b', { text: l.en || '' }), l.ar ? h('span', { dir: 'rtl', text: ' ' + l.ar }) : null), sel,
        h('button', { type: 'button', class: 'btn sm danger', text: 'Remove', onclick: async () => { if (await confirmed({ msg: 'Remove "' + (l.en || l.ar) + '" from the waiting list?' })) { S.loose.splice(i, 1); touch(); redraw(); } } })));
    });
    body.append(box);
  }

  /* 3. house rules and switches */
  const on = h('input', { type: 'checkbox', checked: S.on !== false || null }), lk = h('input', { type: 'checkbox', checked: S.links !== false || null });
  on.addEventListener('change', () => { S.on = on.checked; touch(); });
  lk.addEventListener('change', () => { S.links = lk.checked; touch(); });
  const rules = h('textarea', { rows: 7, 'aria-label': 'House rules for service copy', placeholder: 'e.g. Write original copy. Never attribute a supplier\'s prices, certifications or turnaround times to us. Lead with a concrete customer need…' });
  rules.value = S.rules || ''; rules.addEventListener('input', () => { S.rules = rules.value; touch(); });
  body.append(card('House rules',
    h('label', { class: 'toggle' }, on, h('span', { text: 'Use the service references when the AI writes' })),
    h('label', { class: 'toggle' }, lk, h('span', { text: 'Let the AI read the reference links (up to 3 per request)' })),
    h('label', { class: 'field wide' }, h('span', { text: 'Rules for every service text (from "How to use this file")' }), rules)));

  /* 4. write every service */
  /* writing every service now lives in Missing texts → Services (21 Dec, Omar); writeCard is shown there */
  body.append(serviceTextsLink('Write every service', 'Writing every service\'s texts from these references is in Missing texts → Services: Write everything missing, or one service at a time.'));
}

export function download(text, name) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' })), download: name });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- "Write every service" ---------- */
/* cfg.ai.svcWrite: what Write every service writes, and how service texts are written (style, note, general). Older saves
   also hold brief/desc word ranges here: ailengths.js reads them until Lengths and style (cfg.ai.lengths) is changed. */
/* the services ticked in "Only the services I pick" (kept for this visit only) */
const PICKED = new Set();
const PREF = () => (Store.draft.ai.svcWrite = { parts: ['short', 'brief', 'desc', 'nameAr'], only: 'empty', which: 'ref', ...(Store.draft.ai.svcWrite || {}) });
function writeCard(redraw) {
  const D = Store.draft, P = PREF(), box = card('Write every service'), picked = PICKED;
  box.append(h('p', { class: 'adm-intro', text: 'One press writes each service\'s texts in English and Arabic from its own reference. Nothing changes until you check the list and press "Put the ticked ones in"; Undo puts everything back.' }));
  const parts = h('div', { class: 'sr-parts' });
  WRITE_PARTS.forEach(([k, label, hint]) => {
    const c = h('input', { type: 'checkbox', checked: P.parts.includes(k) || null });
    c.addEventListener('change', () => { P.parts = c.checked ? [...new Set([...P.parts, k])] : P.parts.filter((x) => x !== k); touch(); count(); });
    parts.append(h('label', { class: 'toggle fm-opt' }, c, h('span', {}, label, h('small', { text: hint }))));
  });
  const words = lengthsLink(['brief', 'desc']); // the word ranges live in Writing help → AI writer → Lengths and style
  const choose = (key, opts) => { const s = h('select', { 'aria-label': key }, ...opts.map(([v, t]) => h('option', { value: v, text: t, selected: P[key] === v }))); s.addEventListener('change', () => { P[key] = s.value; touch(); count(); }); return s; };
  const only = choose('only', [['empty', 'Only where a text is missing'], ['all', 'Write them all again']]);
  const which = choose('which', [['ref', 'Services with a reference'], ['all', 'Every service'], ['pick', 'Only the services I pick']]);
  const pickBox = h('div', { class: 'sr-pick' });
  const drawPick = () => {
    pickBox.hidden = P.which !== 'pick'; if (pickBox.hidden) return;
    const cats = serviceCats(D).filter((c) => !c.off), kidsOf = (id) => cats.filter((x) => x.parent === id);
    const below = (id) => kidsOf(id).flatMap((k) => [k.id, ...below(k.id)]);
    const q = h('input', { type: 'search', placeholder: 'Search services', 'aria-label': 'Search services' });
    const list = h('div', { class: 'sr-picklist' });
    const sum = h('small', { class: 'hint' });
    const paint = () => {
      const t = q.value.trim().toLowerCase();
      list.replaceChildren(...cats.filter((c) => !t || (nameOf(c) + ' ' + ar(c)).toLowerCase().includes(t)).map((c) => {
        const cb = h('input', { type: 'checkbox', checked: picked.has(c.id) || null });
        cb.addEventListener('change', () => { const ids = [c.id, ...below(c.id)]; ids.forEach((i) => (cb.checked ? picked.add(i) : picked.delete(i))); paint(); count(); });
        const n = below(c.id).length;
        return h('label', { class: 'toggle fm-opt' }, cb, h('span', {}, indent(D, c) + nameOf(c), n ? h('small', { text: ' ticking it also ticks its ' + n + ' below' }) : null));
      }));
      sum.textContent = picked.size + ' ticked';
    };
    q.addEventListener('input', paint);
    pickBox.replaceChildren(h('div', { class: 'ai-row' }, q, h('button', { type: 'button', class: 'btn sm', text: 'Tick all shown', onclick: () => { [...list.querySelectorAll('input')].forEach((i) => { if (!i.checked) i.click(); }); } }),
      h('button', { type: 'button', class: 'btn sm', text: 'Clear', onclick: () => { picked.clear(); paint(); count(); } })), sum, list);
    paint();
  };
  which.addEventListener('change', () => { if (P.which === 'pick') { P.only = 'all'; only.value = 'all'; } drawPick(); });
  const note = h('textarea', { rows: 2, placeholder: 'Optional note for every service, e.g. mention that design and production are under one roof.', 'aria-label': 'Note' });
  const st = { tune: { ...(D.ai.style || {}) }, presetId: '', refs: new Set(), extra: '', open: false };
  const general = h('input', { type: 'checkbox', checked: knows(D.ai, 'service') || null });
  const line = h('p', { class: 'hint' });
  const go = h('button', { type: 'button', class: 'btn primary', text: 'Write every service' });
  const plan = () => writePlan(D, { parts: P.parts, only: P.only, which: P.which, arabic: arabicSite(), ids: [...picked] });
  function count() { const p = plan(); line.textContent = p.length ? `${p.length} service${p.length > 1 ? 's' : ''} to write: ${p.length} AI request${p.length > 1 ? 's' : ''}, about ${Math.ceil(p.length * GAP_MS / 60000)} minute${p.length * GAP_MS > 60000 ? 's' : ''}.` : 'Nothing to write with these choices.'; go.disabled = !p.length; }
  count(); drawPick();
  const out = h('div', { class: 'sr-run' });
  go.addEventListener('click', () => run(plan(), out, { note: note.value, tune: st.tune, general: general.checked }, redraw));
  box.append(parts, words, h('div', { class: 'ai-row' }, only, which), pickBox, note, tuneBlock(st, arabicSite() ? ['en', 'ar'] : ['en'], () => {}, { refs: false }),
    h('label', { class: 'toggle' }, general, h('span', { text: 'Use general industry knowledge (facts about the company still only from your site and notes)' })), line, h('div', { class: 'ai-row' }, go), out);
  return box;
}

async function run(plan, out, opt, redraw) {
  const D = Store.draft, P = PREF();
  if (!aiEnabled()) { toast('AI writing is switched off under Writing help → AI writer.'); return; }
  const status = await checkAi();
  if (status && status.state && status.state !== 'ready') { out.textContent = ''; out.append(h('p', { class: 'ai-warn', text: STATUS_TEXT[status.state] || 'AI writing is not ready.' })); return; }
  const left = status && status.limit ? status.limit - (status.used || 0) : Infinity;
  if (plan.length > left) toast(`Today's AI allowance has ${left} requests left; the rest can be written tomorrow.`);
  out.textContent = '';
  const bar = h('div', { class: 'sr-bar' }, h('span', {})), msg = h('p', { class: 'hint' }), stop = h('button', { type: 'button', class: 'btn sm', text: 'Stop' });
  const S = stopper(), R = { get stop() { return S.stopped; } }, waitLine = h('p', { class: 'hint' });
  stop.addEventListener('click', () => { S.stop(); stop.disabled = true; msg.textContent = 'Stopped. Showing what was written…'; });
  out.append(bar, msg, waitLine, h('div', { class: 'ai-row' }, stop));
  const rows = [], fails = [], byId = new Map((D.categories || []).map((c) => [c && c.id, c]));
  for (let i = 0; i < plan.length && !R.stop; i++) {
    const c = byId.get(plan[i].id); if (!c) continue;
    msg.textContent = `Writing ${i + 1} of ${plan.length}: ${nameOf(c)}`; bar.firstChild.style.width = Math.round(i / plan.length * 100) + '%';
    const body = serviceRequest(D, c.id, plan[i].want, { note: opt.note, tune: opt.tune, general: opt.general, ai: D.ai,
      glossary: glossaryForRequest(D.glossary, nameOf(c) + '\n' + ar(c)) });
    const r = await askAi((b, signal) => callFunction('ai-write', b, { signal }), body, { signal: S.signal, onWait: (t) => { waitLine.textContent = t; } });
    waitLine.textContent = '';
    if (isStopped(r)) break;
    if (!r.ok) { fails.push(nameOf(c) + ': ' + (r.message || 'no answer')); if (isFatal(r)) break; continue; }
    const f = r.fields || {};
    plan[i].want.forEach((k) => {
      const v = f[k]; if (!v) return;
      const now = k === 'nameAr' ? { en: '', ar: ar(c) } : pairText(c[{ short: 'short', brief: 'text', desc: 'desc' }[k]]);
      rows.push({ id: c.id, part: k, en: k === 'nameAr' ? '' : v.en || '', ar: k === 'nameAr' ? v : v.ar || '', now, use: true, refs: r.refs || [], notes: r.notes || [] });
    });
    if (i < plan.length - 1) await pause(GAP_MS, S.signal);
  }
  bar.firstChild.style.width = '100%';
  review(rows, fails, out, redraw, opt.again);
}

/* again: the new texts take the place of the old ones, whatever Write every service is set to */
function review(rows, fails, out, redraw, again = false) {
  const D = Store.draft, two = arabicSite();
  out.textContent = '';
  if (fails.length) out.append(h('details', { class: 'ai-warn' }, h('summary', { text: `${fails.length} could not be written` }), h('ul', {}, ...fails.map((f) => h('li', { text: f })))));
  if (!rows.length) { out.append(h('p', { class: 'hint', text: 'Nothing came back to check.' })); return; }
  const LABEL = Object.fromEntries(WRITE_PARTS.map(([k, l]) => [k, l]));
  const list = h('div', { class: 'sr-review' });
  let last = '';
  rows.forEach((r) => {
    const c = (D.categories || []).find((x) => x && x.id === r.id);
    if (r.id !== last) { last = r.id; list.append(h('h3', { class: 'sr-rh', text: nameOf(c) })); }
    const use = h('input', { type: 'checkbox', checked: true }); use.addEventListener('change', () => { r.use = use.checked; });
    const ta = (l) => { const t = h('textarea', { rows: r.part === 'desc' ? 6 : r.part === 'brief' ? 3 : 1, dir: l === 'ar' ? 'rtl' : null, lang: l, 'aria-label': LABEL[r.part] + (l === 'ar' ? ' Arabic' : ' English') });
      t.value = r[l]; t.addEventListener('input', () => { r[l] = t.value; }); return h('div', { class: 'sr-col' }, t, r.now[l] ? h('small', { class: 'ai-now', dir: l === 'ar' ? 'rtl' : null, text: (l === 'ar' ? 'الآن: ' : 'Now: ') + r.now[l].slice(0, 200) }) : null); };
    list.append(h('div', { class: 'sr-rrow' }, h('label', { class: 'toggle' }, use, h('span', { text: LABEL[r.part] })),
      h('div', { class: 'sr-cols' + (r.part !== 'nameAr' && two ? ' two' : '') }, r.part === 'nameAr' ? ta('ar') : ta('en'), r.part !== 'nameAr' && two ? ta('ar') : null),
      r.refs.length || r.notes.length ? h('small', { class: 'hint', text: (r.refs.length ? 'Read: ' + r.refs.map((x) => hostOf(x.url)).join(', ') + '. ' : '') + (r.notes.length ? 'Couldn\'t read: ' + r.notes.join('; ') + '.' : '') }) : null));
  });
  const keep = h('button', { type: 'button', class: 'btn primary', text: 'Put the ticked ones in', onclick: async () => {
    keep.disabled = true;
    if (Store.mode === 'db') await saveSnapshot('Before Write every service', 'auto');
    const r = applyWritten(D, rows, { arabic: two, fillOnly: !again && PREF().only === 'empty' });
    lastUndo = { what: `Wrote ${r.n} text${r.n === 1 ? '' : 's'} for the services.`, undo: r.undo };
    touch(); toast(lastUndo.what + ' Check them in Services and categories.'); redraw();
  } });
  out.append(h('p', {}, h('b', { text: 'Check the new texts. ' }), 'Untick or edit any, then put them in. Missing facts show as [To be supplied].'), list,
    h('div', { class: 'ai-row' }, keep, h('button', { type: 'button', class: 'btn', text: 'Throw them away', onclick: () => { out.textContent = ''; } }),
      h('button', { type: 'button', class: 'btn', text: 'Open Services and categories', onclick: () => openPanel('categories') })));
}

/* used by Writing help → Missing texts → Services (svctextspanel.js) */
export { run as writeServices, PREF as svcPrefs, writeCard };
