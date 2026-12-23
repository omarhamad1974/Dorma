/* ================= SITE: PROJECT BRIEF FORM + WHAT ARE YOU PLANNING? (brief.js) =================
   brief:   a step-by-step form (services → questions → contact → check and send) that sends to Clients and messages → Messages
            (submitEnquiry, kind 'brief'). Bots: hidden field + minimum time, as the other forms.
   planner: occasion tiles; tapping one shows its services and "Start a brief" (picks them in the brief form here, or
            opens the page that has one, through sessionStorage PICK_KEY). */
import './brief.css';
import { gsap } from 'gsap';
import { LANG, h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, iconSvg, hexOk, ARROW_SVG, reduce } from './core';
import { submitEnquiry } from './store';
import { briefServices, questionsFor, generalQuestions, missingOn, briefPayload, plannerServices, briefTarget, BRIEF_STEPS, PICK_EVENT, PICK_KEY } from './brief';

const P = (v) => plain(v == null ? '' : v);
const STEP_NAMES = { services: 'What you need', questions: 'A few questions', contact: 'Your details', check: 'Check and send' };

function head(sec) {
  const w = h('div', { class: 'txt bf-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) w.append(eb);
  if (P(sec.title)) w.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) w.append(richText('p', { class: 'lede' }, P(sec.text)));
  return w;
}
const serviceIcon = (cfg, s) => (s.icon ? h('span', { class: 'bf-ic', style: hexOk(s.color) ? '--ic:' + s.color : null, html: iconSvg(cfg, s.icon) || '' }) : null);

/* ---------- the brief form ---------- */
export function briefSection(cfg, sec, page) {
  const say = (s) => ({ ...s, label: P(s.label), text: P(s.text) });
  const services = briefServices(cfg, sec.services).map(say);
  const st = { step: 0, services: [], answers: {}, contact: {}, notes: '', asked: '', occasion: '', sent: false };
  // a pick from "What are you planning?" on another page
  try { const pick = JSON.parse(sessionStorage.getItem(PICK_KEY) || 'null'); if (pick && Array.isArray(pick.services)) { sessionStorage.removeItem(PICK_KEY); take(pick); } } catch { /* nothing picked */ }
  function take(pick) {
    /* a picked service the form doesn't list (it lists service groups unless told otherwise) joins the list, so no pick is lost */
    const more = pick.services.filter((id) => !services.some((s) => s.id === id)); if (more.length) services.unshift(...briefServices(cfg, more).map(say));
    st.services = pick.services.filter((id) => services.some((s) => s.id === id)); if (sec.pickOne) st.services = st.services.slice(0, 1);
    st.occasion = P(pick.occasion || ''); if (st.services.length && st.step === 0) st.step = 1;
    if (pick.notes) st.asked = st.notes = String(pick.notes).slice(0, 3000); // e.g. "Paper size: A4 (21 × 29.7 cm, portrait)" from the paper sizes guide
  }
  const t0 = Date.now();
  const trap = h('input', { name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' });
  const box = h('div', { class: 'bf', 'data-rv': '' });
  const status = h('p', { class: 'bf-status mono', role: 'status', 'aria-live': 'polite' });
  const allQs = () => [...questionsFor(cfg, sec, st.services).map((q) => ({ ...q, q: P(q.q), help: P(q.help), options: q.options.map(P) })), ...generalQuestions(sec, ui)];
  const steps = () => BRIEF_STEPS.filter((s) => s !== 'services' || services.length > 1 || !services.length);

  function draw(focus) {
    box.textContent = ''; status.textContent = '';
    if (st.sent) { box.append(h('div', { class: 'bf-done' }, h('h3', { class: 'h3', text: P(sec.thanks) || ui('Thank you. Your brief has reached us and we will get back to you soon.') })), h('button', { type: 'button', class: 'more', html: esc(ui('Send another brief')) + ARROW_SVG, onclick: () => { Object.assign(st, { step: 0, services: [], answers: {}, contact: {}, notes: '', asked: '', occasion: '', sent: false }); draw(true); } })); return; }
    if (services.length === 1 && !st.services.length) st.services = [services[0].id];
    const list = steps(), cur = list[Math.min(st.step, list.length - 1)];
    box.append(h('ol', { class: 'bf-steps', 'aria-label': ui('Steps') }, ...list.map((s, i) => h('li', { class: i === st.step ? 'on' : i < st.step ? 'done' : '', 'aria-current': i === st.step ? 'step' : null }, h('b', { text: String(i + 1) }), h('span', { text: ui(STEP_NAMES[s]) })))));
    const body = h('div', { class: 'bf-body' });
    if (cur === 'services') body.append(servicesStep());
    if (cur === 'questions') body.append(questionsStep());
    if (cur === 'contact') body.append(contactStep());
    if (cur === 'check') body.append(checkStep());
    box.append(body);
    const back = st.step > 0 ? h('button', { type: 'button', class: 'bf-back', text: ui('Back'), onclick: () => { st.step--; draw(true); } }) : null;
    const next = h('button', { type: 'button', class: 'more', html: esc(ui(cur === 'check' ? 'Send the brief' : 'Next')) + ARROW_SVG, onclick: () => go(cur) });
    box.append(h('div', { class: 'bf-go' }, back, next, status), h('label', { class: 'qf-trap', 'aria-hidden': 'true' }, 'Website', trap));
    if (focus) { const f = body.querySelector('input,textarea,button'); if (f) f.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
  }
  function go(cur) {
    if (cur === 'check') { void send(); return; }
    const miss = missingOn(cur, st, cur === 'questions' ? allQs() : []);
    if (miss.length) {
      status.textContent = cur === 'services' ? ui('Please pick at least one.') : cur === 'contact' ? (miss.includes('email') ? ui('Please check the email address.') : ui('Please add your name and an email or phone number.')) : ui('Please answer the questions marked *.');
      box.querySelectorAll('[data-q]').forEach((el) => el.classList.toggle('bf-miss', miss.includes(el.dataset.q)));
      return;
    }
    st.step++; draw(true);
  }
  function servicesStep() {
    const wrap = h('div', { class: 'bf-pick', role: 'group', 'aria-label': ui('What you need') });
    if (!services.length) wrap.append(h('p', { class: 'lede', text: ui('Tell us about your project.') }));
    services.forEach((s) => { const on = st.services.includes(s.id);
      const b = h('button', { type: 'button', class: 'bf-chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => {
        st.services = st.services.includes(s.id) ? st.services.filter((x) => x !== s.id) : sec.pickOne ? [s.id] : [...st.services, s.id]; draw(false); } }, serviceIcon(cfg, s), h('span', { text: s.label }));
      wrap.append(b); });
    /* the size or paper picked in the guide, shown from the first step (it sits in the notes on the next one) */
    const asked = st.asked && st.notes.includes(st.asked) ? st.asked : '';
    return h('div', {}, asked ? h('p', { class: 'bf-picked' }, h('b', { text: asked })) : null, st.occasion ? h('p', { class: 'bf-occ mono', text: ui('Planning') + ': ' + st.occasion }) : null, h('p', { class: 'bf-ask', text: P(sec.pickText) || ui(sec.pickOne ? 'Which service do you need?' : 'Which services do you need? Pick one or more.') }), wrap);
  }
  function questionsStep() {
    const qs = allQs(), wrap = h('div', { class: 'bf-qs' });
    if (st.services.length && services.length > 1) wrap.append(h('p', { class: 'bf-picked' }, ui('What you need') + ': ', h('b', { text: services.filter((s) => st.services.includes(s.id)).map((s) => s.label).join(LANG.cur === 'ar' ? '، ' : ', ') }),
      h('button', { type: 'button', class: 'bf-back', text: ui('Change'), onclick: () => { st.step = 0; draw(true); } })));
    qs.forEach((q) => {
      const id = 'bf-' + sec.id + '-' + q.id, v = st.answers[q.id];
      const lab = h('span', { class: 'bf-q', text: q.q + (q.required ? ' *' : '') });
      let input;
      if (q.kind === 'choice' || q.kind === 'many') {
        input = h('div', { class: 'bf-opts', role: q.kind === 'many' ? 'group' : 'radiogroup', 'aria-label': q.q }, ...q.options.map((o) => {
          const on = q.kind === 'many' ? Array.isArray(v) && v.includes(o) : v === o;
          return h('button', { type: 'button', class: 'bf-chip sm' + (on ? ' on' : ''), 'aria-pressed': String(on), text: o, onclick: () => {
            if (q.kind === 'many') { const a = Array.isArray(st.answers[q.id]) ? st.answers[q.id] : []; st.answers[q.id] = a.includes(o) ? a.filter((x) => x !== o) : [...a, o]; }
            else st.answers[q.id] = st.answers[q.id] === o ? '' : o;
            draw(false); } }); }));
        wrap.append(h('div', { class: 'bf-field', 'data-q': q.id }, lab, q.help ? h('small', { text: q.help }) : null, input));
        return;
      }
      input = q.kind === 'long' ? h('textarea', { id, rows: 3, maxlength: '1500' }) : h('input', { id, type: q.kind === 'number' ? 'number' : q.kind === 'date' ? 'date' : 'text', maxlength: '300' });
      input.value = v || ''; input.addEventListener('input', () => { st.answers[q.id] = input.value; });
      wrap.append(h('label', { class: 'bf-field' + (q.kind === 'long' ? ' wide' : ''), for: id, 'data-q': q.id }, lab, q.help ? h('small', { text: q.help }) : null, input));
    });
    const notes = h('textarea', { id: 'bf-' + sec.id + '-notes', rows: 4, maxlength: '3000' }); notes.value = st.notes; notes.addEventListener('input', () => { st.notes = notes.value; });
    wrap.append(h('label', { class: 'bf-field wide', for: notes.id }, h('span', { class: 'bf-q', text: ui('Anything else we should know?') }), notes));
    return wrap;
  }
  function contactStep() {
    const wrap = h('div', { class: 'bf-qs' });
    if (st.services.length && services.length > 1) wrap.append(h('p', { class: 'bf-picked' }, ui('What you need') + ': ', h('b', { text: services.filter((s) => st.services.includes(s.id)).map((s) => s.label).join(LANG.cur === 'ar' ? '، ' : ', ') }),
      h('button', { type: 'button', class: 'bf-back', text: ui('Change'), onclick: () => { st.step = 0; draw(true); } })));
    [['name', 'Your name', 'text', true], ['company', 'Company', 'text'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel']].forEach(([k, l, type, req]) => {
      const id = 'bf-' + sec.id + '-' + k, i = h('input', { id, type, maxlength: '200', autocomplete: k === 'name' ? 'name' : k === 'company' ? 'organization' : k === 'phone' ? 'tel' : 'email' });
      i.value = st.contact[k] || ''; i.addEventListener('input', () => { st.contact[k] = i.value; });
      wrap.append(h('label', { class: 'bf-field', for: id, 'data-q': k === 'email' || k === 'phone' ? 'reach' : k }, h('span', { class: 'bf-q', text: ui(l) + (req ? ' *' : '') }), i));
    });
    wrap.append(h('p', { class: 'bf-note', text: ui('An email or a phone number, so we can reach you.') }));
    return wrap;
  }
  function checkStep() {
    const p = briefPayload(st, services, allQs(), { words: ui });
    return h('div', { class: 'bf-check' }, h('pre', { class: 'bf-sum', text: [p.message, '', [p.name, p.company, p.email, p.phone].filter(Boolean).join(' · ')].join('\n').trim() }),
      P(sec.hint) ? h('p', { class: 'bf-note', text: P(sec.hint) }) : null);
  }
  let busy = false;
  async function send() {
    if (busy) return; busy = true; status.textContent = ui('Sending…');
    const p = briefPayload(st, services, allQs(), { words: ui, lang: cfg.__lang || '', page: location.hash.slice(1) || (page && page.id) || '', occasion: st.occasion });
    const r = await submitEnquiry({ ...p, website: trap.value, elapsed: Date.now() - t0 });
    busy = false;
    if (r.ok) { st.sent = true; draw(true); if (!reduce) gsap.fromTo(box, { autoAlpha: 0.4 }, { autoAlpha: 1, duration: 0.5 }); return; }
    status.textContent = r.code === 'busy' ? ui('Too many messages were sent just now. Please try again later, or email us.') : r.code === 'missing' || r.code === 'email' ? ui('Please add your name and an email or phone number.') : ui('Your brief could not be sent. Please try again, or email us.');
  }
  const onPick = (e) => { if (!box.isConnected) { removeEventListener(PICK_EVENT, onPick); return; } const d = e.detail || {}; if (d.section && d.section !== sec.id) return; take(d); draw(true); };
  addEventListener(PICK_EVENT, onPick); // leaves on its own once the page is gone
  draw(false);
  const w = h('div', { class: 'wrap bf-wrap' }, head(sec), box);
  return h('section', { class: 'sec brief-sec' }, w);
}

/* ---------- What are you planning? ---------- */
export function plannerSection(cfg, sec, page) {
  const items = (sec.items || []).filter((x) => x && !x.hidden);
  const target = briefTarget(cfg, page, sec);
  const grid = h('div', { class: 'pn-grid', role: 'list' });
  const panel = h('div', { class: 'pn-panel', 'aria-live': 'polite' });
  let open = -1;
  const show = (i) => {
    open = open === i ? -1 : i;
    grid.querySelectorAll('.pn-tile').forEach((t, j) => { t.classList.toggle('on', j === open); t.setAttribute('aria-expanded', String(j === open)); });
    panel.textContent = ''; if (open < 0) return;
    const it = items[open], svc = plannerServices(cfg, it);
    panel.append(h('h3', { class: 'h3', text: P(it.title) }), P(it.text) ? h('p', { class: 'lede', text: P(it.text) }) : null);
    if (svc.length) panel.append(h('div', { class: 'pn-svcs' }, ...svc.map((s) => {
      const inner = [serviceIcon(cfg, s), h('b', { text: P(s.label) }), P(s.text) ? h('small', { text: P(s.text) }) : null];
      return s.page ? h('a', { class: 'pn-svc', href: '#' + s.page }, ...inner) : h('div', { class: 'pn-svc' }, ...inner);
    })));
    if (target && sec.briefButton !== false) panel.append(h('button', { type: 'button', class: 'more', html: esc(P(it.button) || P(sec.briefLabel) || ui('Start a brief with these')) + ARROW_SVG, onclick: () => {
      const pick = { services: svc.map((s) => s.id), occasion: P(it.title) };
      if (target.here) { dispatchEvent(new CustomEvent(PICK_EVENT, { detail: pick })); const f = document.querySelector('.brief-sec'); if (f) f.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
      else { try { sessionStorage.setItem(PICK_KEY, JSON.stringify(pick)); } catch { /* the form opens empty */ } location.hash = '#' + target.page; }
    } }));
    if (!reduce) gsap.fromTo(panel.children, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, ease: 'power3.out' });
  };
  items.forEach((it, i) => grid.append(h('button', { type: 'button', class: 'pn-tile', role: 'listitem', 'aria-expanded': 'false', 'data-rv': '', onclick: () => show(i) },
    it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 600 }) : it.icon ? h('span', { class: 'pn-ic', html: iconSvg(cfg, it.icon) || '' }) : null,
    h('span', { class: 'pn-t', text: P(it.title) }))));
  const w = h('div', { class: 'wrap pn-wrap' }, head(sec), grid, panel);
  if (!items.length) w.append(h('p', { class: 'lede', text: ui('Ideas are on the way.') }));
  return h('section', { class: 'sec planner-sec' }, w);
}
