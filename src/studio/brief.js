/* ================= PROJECT BRIEF + WHAT ARE YOU PLANNING? (ChatGPT brief V02, V01) =================
   V02 Project brief form (section type `brief`): a step-by-step form. 1 the services (from the services tree),
   2 questions (the section's own: for every brief or only when a service is picked), plus quantity, deadline, budget
   and place when switched on, 3 contact details, 4 check and send. It reaches Clients and messages → Messages as a message of kind
   'brief' (submit_enquiry, 0027_project_briefs.sql) with the answers both as text and as `brief` JSON, and from there
   the Sales pipeline. No file uploads (Omar's choice: storage is the free 1 GB).
   V01 What are you planning? (section type `planner`): tiles for occasions (an exhibition, a new shop, gifts…), each
   listing services from the tree; "Start a brief" opens the brief form with those services picked.
   Pure: no DOM. Texts reach these helpers already in the visitor's language. Tested in tests/brief.test.ts. */
import { catChain, isServiceCat, catDepth, shownCategories } from './libcats';

export const QUESTION_KINDS = [['text', 'Short answer'], ['long', 'Longer answer'], ['choice', 'Pick one'], ['many', 'Pick several'], ['number', 'Number'], ['date', 'Date']];
export const BRIEF_STEPS = ['services', 'questions', 'contact', 'check'];
export const PICK_EVENT = 'dorma:brief';
export const PICK_KEY = 'dorma.briefPick';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n = 2000) => String(v ?? '').trim().slice(0, n);
const offSet = (cfg) => {
  const byParent = new Map(); (cfg.categories || []).forEach((c) => { if (c && c.parent) byParent.set(c.parent, [...(byParent.get(c.parent) || []), c.id]); });
  const out = new Set(); const walk = (id) => { if (out.has(id)) return; out.add(id); (byParent.get(id) || []).forEach(walk); };
  (cfg.categories || []).forEach((c) => { if (c && c.off) walk(c.id); });
  return out;
};

/**
 * The services a visitor can pick: the section's own list (sec.services, tree order), else every service group
 * (the second level of the tree, or the first when the tree has one level). Hidden services are left out.
 * → [{ id, label, text, icon, color, page }]
 */
export function briefServices(cfg, ids) {
  const off = offSet(cfg);
  const all = shownCategories(cfg, '', { all: true }).filter((c) => c && c.id && isServiceCat(cfg, c.id) && !off.has(c.id));
  const want = Array.isArray(ids) ? ids.filter(Boolean) : [];
  let list;
  if (want.length) list = all.filter((c) => want.includes(c.id));
  else { const d1 = all.filter((c) => catDepth(cfg, c.id) === 1); list = d1.length ? d1 : all.filter((c) => catDepth(cfg, c.id) === 0); }
  const pages = new Set((cfg.pages || []).map((p) => p && p.id));
  return list.map((c) => ({ id: c.id, label: c.short && typeof c.short === 'string' ? c.short : c.label || c.id, text: typeof c.text === 'string' ? c.text : '', icon: c.icon || '', color: c.color || '', page: c.page && pages.has(c.page) ? c.page : '' }));
}

/** The questions to ask for the picked services: those for every brief, and those for a picked service or anything above it. */
export function questionsFor(cfg, sec, picked = []) {
  const up = new Set(); (picked || []).forEach((id) => { up.add(id); (catChain(cfg, id) || []).forEach((c) => up.add(typeof c === 'string' ? c : c && c.id)); });
  return (Array.isArray(sec.questions) ? sec.questions : []).filter((q) => isObj(q) && !q.hidden && str(q.q) && (!q.for || up.has(q.for)))
    .map((q, i) => ({ id: q.id || 'q' + i, q: str(q.q, 300), kind: QUESTION_KINDS.some((k) => k[0] === q.kind) ? q.kind : 'text', options: (Array.isArray(q.options) ? q.options : []).map((o) => str(o, 120)).filter(Boolean), required: !!q.required, help: str(q.help, 300) }));
}
/** The general questions the section switched on (quantity, deadline, budget with its own ranges, place). */
export function generalQuestions(sec, words) {
  const W = words || ((s) => s);
  const out = [];
  if (sec.askQty) out.push({ id: '_qty', q: W('Quantity'), kind: 'text', options: [], required: false, help: '' });
  if (sec.askDeadline) out.push({ id: '_deadline', q: W('When do you need it?'), kind: 'date', options: [], required: false, help: '' });
  const budgets = (Array.isArray(sec.budgets) ? sec.budgets : []).map((b) => str(b, 80)).filter(Boolean);
  if (sec.askBudget && budgets.length) out.push({ id: '_budget', q: W('Budget'), kind: 'choice', options: budgets, required: false, help: '' });
  if (sec.askPlace) out.push({ id: '_place', q: W('Where is it for? (city or venue)'), kind: 'text', options: [], required: false, help: '' });
  return out;
}

/** What is still missing on a step: ['services'] / question ids / ['name', 'reach']. */
export function missingOn(step, state, qs = []) {
  if (step === 'services') return state.services && state.services.length ? [] : ['services'];
  if (step === 'questions') return qs.filter((q) => q.required && !answered(state.answers && state.answers[q.id])).map((q) => q.id);
  if (step === 'contact') {
    const c = state.contact || {}, m = [];
    if (!str(c.name)) m.push('name');
    if (!str(c.email) && !str(c.phone)) m.push('reach');
    if (str(c.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(c.email))) m.push('email');
    return m;
  }
  return [];
}
const answered = (a) => (Array.isArray(a) ? a.length > 0 : str(a) !== '');
const answerText = (a) => (Array.isArray(a) ? a.map((x) => str(x, 120)).filter(Boolean).join(', ') : str(a));

/**
 * What goes to the Inbox: the enquiry fields, the readable message and the `brief` JSON.
 * services = briefServices(…) (names in the visitor's language), qs = every question shown.
 */
export function briefPayload(state, services, qs, { words, lang = '', page = '', occasion = '' } = {}) {
  const W = words || ((s) => s);
  const picked = (services || []).filter((s) => (state.services || []).includes(s.id));
  const names = picked.map((s) => s.label);
  const answers = (qs || []).filter((q) => answered(state.answers && state.answers[q.id])).map((q) => ({ id: q.id, q: q.q, a: answerText(state.answers[q.id]) }));
  const c = state.contact || {};
  const lines = [];
  if (occasion) lines.push(W('Planning') + ': ' + occasion);
  if (names.length) lines.push(W('Services') + ': ' + names.join(', '));
  answers.forEach((x) => lines.push(x.q + ': ' + x.a));
  if (str(state.notes)) lines.push('', str(state.notes, 3000));
  const get = (id) => (answers.find((x) => x.id === id) || {}).a || '';
  return {
    kind: 'brief', name: str(c.name, 200), email: str(c.email, 200), phone: str(c.phone, 60), company: str(c.company, 200),
    service: names.join(', ').slice(0, 300), quantity: get('_qty').slice(0, 100), deadline: get('_deadline').slice(0, 40),
    message: lines.join('\n').slice(0, 5000), lang, page,
    brief: { v: 1, services: picked.map((s) => ({ id: s.id, name: s.label })), answers, occasion: str(occasion, 200), notes: str(state.notes, 3000) },
  };
}

/* ---------- What are you planning? ---------- */
/** An occasion's services, ready to show: [{ id, label, text, icon, color, page }] (hidden ones left out). */
export function plannerServices(cfg, item) {
  const ids = Array.isArray(item && item.services) ? item.services : [];
  if (!ids.length) return [];
  const list = briefServices(cfg, ids);
  return ids.map((id) => list.find((s) => s.id === id)).filter(Boolean);
}
/** Where "Start a brief" goes: this page when it has a brief form, else the chosen page, else the first page with one. */
export function briefTarget(cfg, page, sec) {
  const hasBrief = (p) => !!(p && Array.isArray(p.sections) && p.sections.some((s) => s && s.type === 'brief' && !s.hidden));
  if (hasBrief(page)) return { here: true, page: page.id };
  const chosen = (cfg.pages || []).find((p) => p && p.id === sec.briefPage);
  if (chosen) return { here: false, page: chosen.id };
  const any = (cfg.pages || []).find(hasBrief);
  return any ? { here: false, page: any.id } : null;
}
