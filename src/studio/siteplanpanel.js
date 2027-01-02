/* ================= DESIGN › DA VINCI › A WHOLE WEBSITE › START FROM A PLAN =================
   The plan of siteplan.js as a form in folding parts, and the same plan as a file: save it (.md or .json), fill it in outside,
   bring it back or paste it. What is typed is kept in this browser until the plan is cleared. The form is drawn from PARTS, so a
   question added there shows up here and in both files. */
import './siteplanpanel.css';
import { h } from './core';
import { SysLib, loadSystem } from './store';
import { toast } from './admin';
import { askConfirm } from './confirmdlg';
import { download } from './svcrefsui';
import { offers } from './fromsystem';
import { PARTS, answered, blankPlan, blankRecord, cleanPlan, joinPlans, planCheck, planEmpty, planFile, planJson, readPlan } from './siteplan';

const KEY = 'dorma.siteplan', P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
let plan = null, was = null, open = new Set(['company']), paste = false, got = null, timer = 0;
const LS = { get: () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }, set: (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* storage full or blocked */ } } };
/** Whole records, also the empty ones just added. */
const load = () => { if (!plan) { const s = LS.get(); plan = s ? cleanPlan(s) : blankPlan(); } return plan; };
const save = () => { clearTimeout(timer); timer = 0; LS.set(planEmpty(plan) ? null : cleanPlan(plan)); };
/** Is a plan waiting in this browser? */
export const keptPlan = () => !planEmpty(load());
const names = () => (SysLib.src ? offers(SysLib.src, {}).filter((o) => o.service && o.depth).map((o) => P(o.label)) : []);
const fileName = (ext) => 'website-plan' + (P(plan.company.name) ? '-' + P(plan.company.name).toLowerCase().replace(/[^a-z0-9\u0621-\u064a]+/g, '-').replace(/^-|-$/g, '') : '') + '.' + ext;
const many = (n, one, more = one + 's') => n + ' ' + (n === 1 ? one : more);

/** A plan file chosen somewhere else (Import from a file): shown like one brought in here. */
export const givePlan = (text, from) => { load(); got = { from, ...readPlan(text) }; };

/** ui = the field helpers of sitemakerpanel.js; go(plan) shows the three home pages. */
export function planStep({ ui, cancel, go, busy, error }) {
  load(); const box = h('div', { class: 'stm-body spl' });
  const btn = (text, onclick, cls = 'btn sm', o = {}) => h('button', { type: 'button', class: cls, text, onclick, disabled: busy ? true : null, ...o });
  const check = h('div', { class: 'spl-check', role: 'status' }), next = btn(busy || 'Show three home pages', () => { save(); go(cleanPlan(plan)); }, 'btn primary'), counts = new Map();
  const count = (p) => { const n = answered(plan, p.id); return p.one ? (n ? many(n, p.one.toLowerCase(), p.one === 'Branch' ? 'branches' : p.one.toLowerCase() + 's') : 'None') : n ? n + ' of ' + p.fields.length : 'Empty'; };
  const look = () => { const c = planCheck(plan, SysLib.src), list = (t, L, cls) => (L.length ? h('div', { class: cls }, h('b', { text: t }), h('ul', {}, ...L.map((x) => h('li', { dir: 'auto', text: x })))) : null);
    check.replaceChildren(...[list('First', c.must, 'is-must'), list('Found in Dorma X', c.good, ''), planEmpty(plan) ? null : list('You can go on without these', c.later, '')].filter(Boolean)); next.disabled = !!busy || c.must.length > 0; counts.forEach((el, p) => { el.textContent = count(p); }); };
  const changed = () => { clearTimeout(timer); timer = setTimeout(() => { save(); look(); }, 350); };
  const serviceNames = (now) => [...new Set([...plan.services.map((s) => P(s.name)), now].filter(Boolean))];

  const control = (part, rec, [k, label, kind, hint, options]) => {
    const set = (v) => { rec[k] = v; changed(); };
    if (/^both/.test(kind)) { const langs = plan.look.languages, one = (l, name) => ui.text(label + (langs && langs !== 'both' ? '' : ' (' + name + ')'), rec[k][l], (v) => { rec[k] = { ...rec[k], [l]: v }; changed(); }, { area: kind === 'bothlong', dir: l === 'ar' ? 'rtl' : 'ltr', max: kind === 'bothlong' ? 30000 : 2000, hint: l === (langs === 'ar' ? 'ar' : 'en') ? hint : '' });
      return h('div', { class: 'stm-two' }, langs === 'ar' ? null : one('en', 'English'), langs === 'en' ? null : one('ar', 'Arabic')); }
    if (kind === 'list') return ui.text(label, rec[k].join('\n'), (v) => set(v.split('\n').map((x) => x.trim()).filter(Boolean)), { area: true, max: 8000, hint });
    if (kind === 'colours') return ui.field(label, h('div', { class: 'stm-cs' }, ...['Main colour', 'Second colour', 'Third colour'].map((l, i) => ui.colour(l, rec[k][i], (v, end) => { const L = [...rec[k]]; L[i] = v; while (L.length && !L[L.length - 1]) L.pop(); for (let j = 0; j < L.length; j++) L[j] = L[j] || '#0072bc'; rec[k] = L; changed(); if (end) draw(); }, i === rec[k].length - 1 && i > 0))));
    if (kind === 'some') return h('div', { class: 'field stm-f' }, h('b', { text: label }), ui.chips(label, options, (v) => rec[k].includes(v), (v) => { set(rec[k].includes(v) ? rec[k].filter((x) => x !== v) : [...rec[k], v].slice(-3)); draw(); }), h('p', { class: 'hint', text: hint }));
    if (kind === 'one') { const list = options.some(([v]) => !v) ? options : [['', k === 'level' ? 'A little' : options[0][1]], ...options.filter(([v]) => v !== (k === 'level' ? 'some' : options[0][0]))]; // the first choice is what an empty answer means
      const means = list[0][0] || (k === 'level' ? 'some' : options[0][0]); return ui.select(label, rec[k] === means ? '' : rec[k], list, (v) => { set(v); if (k === 'languages') draw(); }, hint); }
    if (k === 'service' && plan.services.length) { const known = serviceNames(''), hit = known.find((n) => n.toLowerCase() === rec[k].toLowerCase()) || rec[k]; return ui.select(label, hit, [['', 'None'], ...serviceNames(hit).map((n) => [n, n])], set); }
    if (k === 'from' && SysLib.src) { const L = names(), hit = L.find((n) => n.toLowerCase() === rec[k].toLowerCase()) || rec[k]; return ui.select(label, hit, [['', 'The one with the same name, if there is one'], ['none', 'None: keep it apart'], ...(hit && hit !== 'none' && !L.includes(hit) ? [[hit, hit]] : []), ...L.map((n) => [n, n])], set); }
    return ui.text(label, rec[k], set, { area: kind === 'long', max: kind === 'long' ? 4000 : 600, hint, dir: ['phone', 'whatsapp', 'email', 'map'].includes(k) ? 'ltr' : 'auto' });
  };
  const record = (part, rec, i) => { const key = part.id + i, title = () => P(rec[part.fields[0][0]]) || part.one + ' ' + (i + 1), name = h('span', { dir: 'auto', text: title() });
    const d = h('details', { class: 'spl-rec' }, h('summary', {}, name), h('div', { class: 'spl-in' }, ...part.fields.map((f) => control(part, rec, f)), h('div', { class: 'row' }, btn('Remove this ' + part.one.toLowerCase(), () => { const drop = () => { plan[part.id].splice(i, 1); open = new Set([...open].filter((x) => !x.startsWith(part.id) || x === part.id)); save(); draw(); }; if (Object.values(rec).some((v) => (Array.isArray(v) ? v.length : P(v)))) askConfirm({ msg: 'Remove “' + title() + '” from the plan?', yes: drop }); else drop(); }, 'btn sm ghost'))));
    d.open = open.has(key); d.addEventListener('toggle', () => { if (d.open) open.add(key); else open.delete(key); }); d.addEventListener('input', () => { name.textContent = title(); }); return d; };
  const partBox = (part) => { const num = h('small', { class: 'spl-n', text: count(part) }); counts.set(part, num);
    const d = h('details', { class: 'spl-part' }, h('summary', {}, h('b', { text: part.title }), num), h('div', { class: 'spl-in' }, h('p', { class: 'hint', text: part.hint }),
      ...(part.one ? [...plan[part.id].map((r, i) => record(part, r, i)), h('div', { class: 'row' }, btn('Add ' + (/^[aeiou]/i.test(part.one) ? 'an ' : 'a ') + part.one.toLowerCase(), () => { plan[part.id].push(blankRecord(part.id)); open.add(part.id + (plan[part.id].length - 1)); draw(part.id); }))] : part.fields.map((f) => control(part, plan[part.id], f)))));
    d.dataset.part = part.id; d.open = open.has(part.id); d.addEventListener('toggle', () => { if (d.open) open.add(part.id); else open.delete(part.id); }); return d; };

  /* ---------- the file ---------- */
  const use = (v, text) => { was = cleanPlan(plan); plan = v; got = null; paste = false; open = new Set(); save(); toast(text); draw(); };
  const read = (text, from) => { got = { from, ...readPlan(text) }; draw(); };
  const fileBox = () => {
    const pick = h('input', { type: 'file', accept: '.md,.markdown,.txt,.json,text/markdown,text/plain,application/json', hidden: true, 'aria-label': 'Website plan file' }); pick.addEventListener('change', async () => { const f = pick.files && pick.files[0]; pick.value = ''; if (f) read(await f.text(), f.name); });
    const area = h('textarea', { rows: 5, dir: 'auto', 'aria-label': 'The filled plan', placeholder: 'Paste the whole plan here' }), blank = planEmpty(plan);
    const out = (ext) => { void loadSystem().finally(() => { download(ext === 'md' ? planFile(plan, { names: names() }) : planJson(plan, { names: names() }), fileName(ext)); }); };
    return h('div', { class: 'spl-file' }, h('p', { class: 'stm-note', text: 'Fill in the parts below, or do it outside: save the template, give it to ChatGPT or Claude with what you know about the company, then bring the answer back. Both kinds of file hold the same questions.' }),
      h('div', { class: 'row' }, btn((blank ? 'Save the blank template' : 'Save this plan') + ' (.md)', () => out('md')), btn((blank ? 'Save the blank template' : 'Save this plan') + ' (.json)', () => out('json')), btn('Bring in a file', () => pick.click()), btn(paste ? 'Close the box' : 'Paste it instead', () => { paste = !paste; draw(); }, 'btn sm', { 'aria-expanded': String(paste) }), pick),
      paste ? h('div', { class: 'stm-f' }, area, h('div', { class: 'row' }, btn('Read it', () => { if (area.value.trim()) read(area.value, 'The pasted text'); else toast('Paste the plan first.'); }))) : null,
      got && !got.ok ? h('p', { class: 'stm-err', role: 'alert', text: got.from + ': ' + got.error }) : null,
      got && got.ok ? h('div', { class: 'spl-got' }, h('b', { dir: 'auto', text: got.from + (got.sheet ? ' is a company fact sheet:' : ' has:') }), h('ul', {}, ...PARTS.filter((p) => answered(got.plan, p.id)).map((p) => h('li', { text: p.title + ': ' + (p.one ? answered(got.plan, p.id) : many(answered(got.plan, p.id), 'answer')) }))),
        got.unknown.length ? h('p', { class: 'hint', text: 'Not part of a plan, so left out: ' + got.unknown.join(', ') + '.' }) : null,
        h('div', { class: 'row' }, btn(blank ? 'Use it' : 'Add it to this plan', () => use(joinPlans(plan, got.plan), 'The plan is filled in. Look it over below.'), 'btn sm primary'), blank ? null : btn('Use only this file', () => use(got.plan, 'The plan is replaced.')), btn('Cancel', () => { got = null; draw(); })), blank ? null : h('p', { class: 'hint', text: 'Adding: what the file says replaces that answer, and its services, projects and other lists replace yours. What it leaves empty stays.' })) : null,
      was ? h('div', { class: 'row' }, btn('Undo the last change from a file', () => { plan = was; was = null; save(); draw(); }, 'btn sm ghost')) : null); };

  function draw(focus = '') {
    counts.clear(); box.replaceChildren(fileBox(), h('div', { class: 'spl-parts' }, ...PARTS.map(partBox)), check, ...[error ? h('p', { class: 'stm-err', role: 'alert', text: error }) : null].filter(Boolean),
      h('div', { class: 'row stm-go' }, next, btn('Close', () => { save(); cancel(); }, 'btn'), planEmpty(plan) ? null : btn('Clear the plan', () => askConfirm({ msg: 'Clear every answer of this plan? Save it as a file first if you may need it again.', yesLabel: 'Clear', yes: () => { plan = blankPlan(); was = null; got = null; save(); draw(); } }), 'btn ghost')), h('p', { class: 'hint', text: 'Your answers are kept in this browser.' }));
    look(); if (focus) { const all = box.querySelectorAll('[data-part="' + focus + '"] .spl-rec'), f = all.length && all[all.length - 1].querySelector('input,textarea'); if (f) f.focus(); }
  }
  draw(); if (!SysLib.at) void loadSystem().then(() => { if (!box.contains(document.activeElement)) draw(); else look(); });
  return box;
}
