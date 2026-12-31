/* ================= SITE: PRINT ORDER FORMS (printforms.js) =================
   sec.look '3d' = the choices beside a 3D object that shows them (printbuilder.js); else tick boxes.
   Product cards → one form with tick boxes for that product → contact details → Clients and messages → Messages (kind 'brief').
   Several products can go in one request. The estimate comes from the database (printQuote), never from the page. */
import './brief.css';
import './printforms.css';
import { gsap } from 'gsap';
import { LANG, h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, iconSvg, ARROW_SVG, reduce } from './core';
import { submitEnquiry, printQuote } from './store';
import { missingOn } from './brief';
import { ASK, OWN, answered, shownProducts, tapOption, missingOnJob, jobLines, jobQty, printPayload } from './printforms';
import { LINK_KEY, blockedWhy, jobLink, jobProblems, mmWords, ownRange, ownSize, readJobs } from './printrules';
import { ownSizeBox } from './printsize';
import { fmtMoney } from './shop';
import { canPrint3d } from './printstage';
import { printBuilder } from './printbuilder';
import { kindOf, lookOf } from './printvisual';
import { thingArt } from './printicons';

const P = (v) => plain(v == null ? '' : v);
const DESIGN = ['Yes, it is ready', 'No, please design it for me'];
let seq = 0, code = null, shownOnce = false;
/** The choices in the address (?print=…), taken out of it once and kept while the page is open. */
function linkCode() {
  if (code != null || window['__DORMA_PRERENDER__']) return code || '';
  const u = new URL(location.href); code = u.searchParams.get(LINK_KEY) || ''; if (code) { u.searchParams.delete(LINK_KEY); try { history.replaceState(history.state, '', u.href); } catch { /* the address keeps it */ } } return code;
}

export function printFormsSection(cfg, sec, page) {
  const products = shownProducts(cfg, sec.product || ''), print = (cfg.shop || {}).print || {}, cur = P((cfg.shop || {}).currency).trim();
  const money = (n) => (cur ? cur + ' ' : '') + fmtMoney(n);
  const find = (id) => products.find((p) => p.id === id), uid = 'pf' + (++seq);
  const blank = (p) => ({ product: p.id, qty: null, other: '', picks: {}, price: undefined });
  const st = { jobs: [], job: products.length === 1 ? blank(products[0]) : null, contact: {}, date: '', design: '', notes: '', sent: false };
  const ar = LANG.cur === 'ar', wrong = (p, job) => jobProblems(p, job, ui, ar), openOn = (p, job) => [...new Set([...missingOnJob(p, job), ...wrong(p, job).map((x) => x.id)])];
  const back = sec.share ? readJobs(products, linkCode(), ui('mm')) : []; // choices saved or shared earlier
  const restored = back.length > 0; if (restored) { st.job = back.pop(); st.jobs = back.filter((j) => !openOn(find(j.product), j).length); }
  const t0 = Date.now(), trap = h('input', { name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' });
  const box = h('div', { class: 'pf', 'data-rv': '' }), status = h('p', { class: 'bf-status mono', role: 'status', 'aria-live': 'polite' });
  let missed = [], no3d = false, builder = null; // builder: the 3D form of the open product, kept while the rest is drawn again
  const in3d = (p, job) => sec.look === '3d' && !job.plain && !!kindOf(p) && canPrint3d();
  const closeBuilder = () => { if (builder) { builder.b.stop(); builder = null; } };
  /** The 3D form of this job, made once. */
  function visual(p, job) {
    if (builder && builder.job === job) { builder.b.refresh(); return builder.b.el; } closeBuilder();
    builder = { job, b: printBuilder(cfg, sec, p, job, { missed: () => missed, plain: (failed) => { closeBuilder(); job.plain = true; no3d = no3d || !!failed; draw(); }, changed: (wait) => { missed = missed.filter((m) => openOn(p, job).includes(m)); status.textContent = ''; reprice(job, wait); },
      done: () => { missed = openOn(p, job); if (missed.length) { builder.b.missing(missed); return; } const d = box.querySelector('.pf-you'); if (d) { d.tabIndex = -1; d.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); d.focus({ preventScroll: true }); } } }) }; return builder.b.el;
  }

  const chip = (on, text, tap, key) => h('button', { type: 'button', class: 'bf-chip sm pf-tick' + (on ? ' on' : ''), 'aria-pressed': String(on), 'data-k': key, onclick: tap }, h('i', { 'aria-hidden': 'true' }), h('span', { text }));
  const field = (id, label, required, help, input, wide) => h('div', { class: 'bf-field' + (wide ? ' wide' : '') + (missed.includes(id) ? ' bf-miss' : ''), 'data-q': id, role: 'group', 'aria-label': label }, h('span', { class: 'bf-q', text: label + (required ? ' *' : '') }), help ? h('small', { text: help }) : null, input);
  /** Redraws, keeping the keyboard on the chip that was tapped. */
  const again = (key) => { draw(); if (key) { const b = box.querySelector('[data-k="' + CSS.escape(key) + '"]'); if (b) b.focus({ preventScroll: true }); } };
  const top = () => { box.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); const f = box.querySelector('h3'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } };

  /* ---------- the estimate ---------- */
  function reprice(job, wait = 250) {
    const p = find(job.product), mine = (job.ask = (job.ask || 0) + 1); clearTimeout(job.timer);
    if (!p.instant) { job.price = null; return; }
    if (openOn(p, job).length) { job.price = undefined; drawPrice(); return; }
    job.price = 'wait'; drawPrice();
    job.timer = setTimeout(async () => { const n = await printQuote({ product: job.product, qty: String(job.other || '').trim() ? null : job.qty, picks: job.picks }, p); if (mine !== job.ask) return; job.price = n; drawPrice(); }, wait);
  }
  const priceBox = h('div', { class: 'pf-price', 'aria-live': 'polite' });
  function drawPrice() {
    const all = [...st.jobs, ...(st.job ? [st.job] : [])], priced = all.filter((j) => typeof j.price === 'number'), instant = all.some((j) => find(j.product).instant);
    priceBox.textContent = ''; priceBox.hidden = !instant; if (!instant) return;
    const now = st.job && find(st.job.product).instant ? st.job.price : null;
    if (st.job && find(st.job.product).instant) priceBox.append(now === 'wait' ? h('p', { class: 'pf-soft', text: ui('Working out the price…') }) : now === undefined ? h('p', { class: 'pf-soft', text: ui('Tick your choices to see a price.') })
      : now === null ? h('p', { class: 'pf-sum' }, h('b', { text: ui("We'll send you a price") })) : h('p', { class: 'pf-sum' }, h('span', { text: ui('Estimated price') }), h('b', { dir: 'ltr', text: money(now) })));
    if (st.jobs.length && priced.length) {
      priceBox.append(h('p', { class: 'pf-sum pf-total' }, h('span', { text: ui('Estimated total') }), h('b', { dir: 'ltr', text: money(priced.reduce((n, j) => n + j.price, 0)) })));
      if (priced.length < all.length) priceBox.append(h('small', { text: ui('Some products still need a price from us.') }));
    }
    if (priced.length) priceBox.append(h('small', { text: P(print.note) || ui('We will confirm the final price when we reply.') }));
    if (priced.length && st.design === ui(DESIGN[1])) priceBox.append(h('small', { text: ui('Design is priced separately.') }));
  }

  /* ---------- screens ---------- */
  function cards() {
    return h('div', {}, h('h3', { class: 'bf-ask', text: P(sec.pickText) || ui('What would you like to print?') }),
      h('div', { class: 'pf-cards' }, ...products.map((p) => h('button', { type: 'button', class: 'pf-card', onclick: () => { st.job = blank(p); missed = []; draw(); top(); } },
        sec.showPics !== false && p.media ? mediaBox(cfg, p.media, { ratio: 4 / 3, res: 600 }) : sec.look === '3d' && sec.showPics !== false && kindOf(p) ? h('span', { class: 'pf-thing', html: thingArt(kindOf(p)) }) : p.icon ? h('span', { class: 'pn-ic', html: iconSvg(cfg, p.icon) || '' }) : null,
        h('b', { text: P(p.title) }), P(p.text) ? h('small', { text: P(p.text) }) : null))));
  }
  /** A first size of their own: the one shown now, inside the range. */
  function startOwn(p, job, g, range) { const L = lookOf(p, job), put = (x) => Math.max(range[0], Math.min(range[1], x)); (job.own = job.own || {})[g.id] = job.own[g.id] || mmWords({ w: put(L.w), h: put(L.h) }, ui('mm')); }
  /** Save or share: a link that opens these choices again. It holds the choices only, never the visitor's details. */
  function shareBox() {
    if (!sec.share) return null; const all = () => [...st.jobs, ...(st.job ? [st.job] : [])], say = h('span', { class: 'bf-status mono', role: 'status' }), box2 = h('div', { class: 'pf-share' });
    box2.append(h('button', { type: 'button', class: 'bf-back', text: ui('Save or share these choices'), onclick: async () => {
      const jobs = all().filter((j) => j.qty || String(j.other).trim() || Object.values(j.picks).some(answered)); if (!jobs.length) { say.textContent = ui('Choose something first.'); return; }
      const root = new URL(document.baseURI); root.search = location.search; ['dpreview', 'fresh', LINK_KEY].forEach((k) => root.searchParams.delete(k)); const url = jobLink(root.href, (page && page.id) || '', jobs);
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: P(find(jobs[jobs.length - 1].product).title), url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); say.textContent = ui('Link copied. Keep it, or send it to someone.'); } catch { const i = h('input', { type: 'text', readonly: '', dir: 'ltr', 'aria-label': ui('Link to these choices') }); i.value = url; const old = box2.querySelector('input'); if (old) old.remove(); box2.append(i); i.select(); say.textContent = ui('Copy this link.'); } } }), say); return box2;
  }
  function form(p, job) {
    const wrap = h('div', { class: 'bf-qs' });
    if (job.plain && !no3d) wrap.append(h('button', { type: 'button', class: 'bf-back pf-to3d', text: ui('Choose it in 3D'), onclick: () => { job.plain = false; draw(); } }));
    const live = [], after = () => live.forEach((f) => f()); // what other answers change: reasons and problems, without drawing the form again
    const trouble = (g) => { const box2 = h('div', { class: 'pf-prob', role: 'status' }), show = () => { const x = wrong(p, job).find((y) => y.id === g.id); box2.textContent = ''; box2.hidden = !x; if (!x) return;
      box2.append(h('p', { text: x.text }), ...x.use.map((n) => h('button', { type: 'button', class: 'bf-chip sm', text: ui('Use') + ' ' + n, onclick: () => { job.picks[g.id] = String(n); reprice(job); again(''); } }))); }; live.push(show); show(); return box2; };
    p.groups.forEach((g) => {
      const v = job.picks[g.id], name = P(g.label), set = (x) => { job.picks[g.id] = x; missed = missed.filter((m) => m !== g.id); };
      const cover = g.count === 'in' ? ui('Count the cover too: it is 4 pages.') : g.count === 'out' ? ui('Count the inside pages only, without the cover.') : '', helpText = [P(g.help), cover].filter(Boolean).join(' ');
      if (g.kind === 'number' || g.kind === 'text') {
        const i = h('input', { type: g.kind === 'number' ? 'number' : 'text', min: g.kind === 'number' ? '1' : null, max: g.kind === 'number' ? '9999' : null, step: g.kind === 'number' ? '1' : null, inputmode: g.kind === 'number' ? 'numeric' : null, maxlength: '200', 'aria-label': name });
        i.value = v || ''; i.addEventListener('input', () => { set(i.value); reprice(job, 500); after(); }); wrap.append(field(g.id, name, g.required, helpText, h('div', {}, i, trouble(g)))); return;
      }
      const range = ownRange(p, g), mineOn = !!range && Array.isArray(v) && v.includes(OWN);
      const opts = [...g.options.map((o) => [o.id, P(o.label)]), ...(range ? [[OWN, ui('Your own size')]] : []), ...(sec.advise !== false ? [[ASK, ui('Not sure, advise me')]] : [])];
      wrap.append(field(g.id, name, g.required, helpText || (g.kind === 'many' ? ui('You can pick more than one') : ''), h('div', {}, h('div', { class: 'bf-opts' }, ...opts.map(([id, label]) => { const key = g.id + ':' + id, o = g.options.find((x) => x.id === id);
        const b = chip(Array.isArray(v) && v.includes(id), label, () => { if (b.getAttribute('aria-disabled')) return; if (id === OWN && !mineOn) startOwn(p, job, g, range); set(tapOption(g.kind, job.picks[g.id], id)); reprice(job); again(key); }, key);
        if (o) { const why = h('small', { class: 'pf-why' }), mark = () => { const t = blockedWhy(p, job, g, o, ui, ar), off = !!t && !(job.picks[g.id] || []).includes(id); why.textContent = t; why.hidden = !t; b.classList.toggle('off', off); if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }; b.append(why); live.push(mark); mark(); }
        return b; })), mineOn ? ownSizeBox(range, ownSize(range, (job.own || {})[g.id]) || { w: range[0], h: range[0] }, (t) => { job.own[g.id] = t; reprice(job, 500); }, { flat: true }) : null, trouble(g))));
    });
    const other = h('input', { type: 'text', inputmode: 'numeric', maxlength: '40', placeholder: ui('Other quantity'), 'aria-label': ui('Other quantity'), class: 'pf-other' });
    other.value = job.other; other.addEventListener('input', () => { job.other = other.value; if (job.other.trim()) { job.qty = null; box.querySelectorAll('[data-k^="_qty:"]').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); } reprice(job, 500); });
    wrap.append(field('_qty', ui('How many do you need?'), true, '', h('div', { class: 'bf-opts' }, ...p.qtys.map((q) => chip(job.qty === q, q.toLocaleString('en-US'), () => { job.qty = job.qty === q ? null : q; job.other = ''; missed = missed.filter((m) => m !== '_qty'); reprice(job); again('_qty:' + q); }, '_qty:' + q)), p.otherQty !== false || !p.qtys.length ? other : null)));
    return wrap;
  }
  function basket() {
    if (!st.jobs.length) return null;
    return h('div', { class: 'pf-basket' }, h('h4', { text: ui('Your request') }), ...st.jobs.map((j, i) => { const p = find(j.product);
      return h('div', { class: 'pf-line' }, h('div', {}, h('b', { text: P(p.title) + ' · ' + jobQty(j) }), h('small', { text: jobLines(p, j, ui).map((x) => x.a).join(' · ') })),
        typeof j.price === 'number' ? h('span', { class: 'pf-amt', dir: 'ltr', text: money(j.price) }) : null,
        h('button', { type: 'button', class: 'bf-back', text: ui('Edit'), 'aria-label': ui('Edit') + ' ' + P(p.title), onclick: () => { if (st.job && !keep()) return; const at = st.jobs.indexOf(j); st.jobs.splice(at, 1); st.job = j; missed = []; reprice(j); draw(); top(); } }),
        h('button', { type: 'button', class: 'bf-back', text: ui('Remove'), 'aria-label': ui('Remove') + ' ' + P(p.title), onclick: () => { st.jobs.splice(i, 1); draw(); } })); }));
  }
  /** Puts the open form in the request. false = something is still missing. An untouched form is just closed. */
  function keep(move = true) {
    const j = st.job; if (!j) return true;
    if (move && st.jobs.length && !j.qty && !String(j.other).trim() && !Object.values(j.picks).some((v) => (Array.isArray(v) ? v.length : v))) { st.job = null; return true; }
    missed = openOn(find(j.product), j); const ask = missingOnJob(find(j.product), j).length ? ui('Please answer the questions marked *.') : (wrong(find(j.product), j)[0] || {}).text || '';
    if (missed.length && builder && builder.job === j) { builder.b.missing(missed); status.textContent = ask; builder.b.el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); return false; }
    if (missed.length) { draw(); status.textContent = ask; const f = box.querySelector('.bf-miss'); if (f) f.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return false; }
    if (move) { st.jobs.push(j); st.job = null; } return true;
  }
  function details() {
    const wrap = h('div', { class: 'bf-qs pf-details' });
    if (sec.askDesign !== false) wrap.append(field('design', ui('Is your design ready?'), false, '', h('div', { class: 'bf-opts' }, ...DESIGN.map((d, i) => chip(st.design === ui(d), ui(d), () => { st.design = st.design === ui(d) ? '' : ui(d); again('design:' + i); }, 'design:' + i)))));
    const inp = (id, label, type, get, set, req, auto) => { const i = h('input', { id: uid + id, type, maxlength: '200', autocomplete: auto || 'off' }); i.value = get() || ''; i.addEventListener('input', () => set(i.value));
      return h('label', { class: 'bf-field' + (missed.includes(id) ? ' bf-miss' : ''), for: uid + id, 'data-q': id }, h('span', { class: 'bf-q', text: ui(label) + (req ? ' *' : '') }), i); };
    if (sec.askDate !== false) wrap.append(inp('date', 'When do you need it?', 'date', () => st.date, (v) => { st.date = v; }));
    [['name', 'Your name', 'text', true, 'name'], ['company', 'Company', 'text', false, 'organization'], ['phone', 'Phone', 'tel', false, 'tel'], ['email', 'Email', 'email', false, 'email']].forEach(([k, l, t, r, a]) => wrap.append(inp(k, l, t, () => st.contact[k], (v) => { st.contact[k] = v; }, r, a)));
    wrap.append(h('p', { class: 'bf-note', text: ui('An email or a phone number, so we can reach you.') }));
    if (sec.askNotes !== false) { const n = h('textarea', { id: uid + 'notes', rows: 3, maxlength: '2000' }); n.value = st.notes; n.addEventListener('input', () => { st.notes = n.value; });
      wrap.append(h('label', { class: 'bf-field wide', for: uid + 'notes' }, h('span', { class: 'bf-q', text: ui('Anything else we should know?') }), n)); }
    return wrap;
  }
  function draw() {
    box.textContent = ''; status.textContent = ''; if (!st.job || (builder && builder.job !== st.job)) closeBuilder(); box.classList.toggle('pf-3d', !!st.job && in3d(find(st.job.product), st.job));
    if (!products.length) { box.append(h('p', { class: 'lede', text: ui('Print products are on the way.') })); return; }
    if (st.sent) { box.append(h('div', { class: 'bf-done' }, h('h3', { class: 'h3', text: P(sec.thanks) || ui('Thank you. Your print request has reached us and we will get back to you soon.') }),
      h('button', { type: 'button', class: 'more', html: esc(ui('Send another request')) + ARROW_SVG, onclick: () => { Object.assign(st, { jobs: [], job: products.length === 1 ? blank(products[0]) : null, date: '', design: '', notes: '', sent: false }); draw(); top(); } }))); return; }
    const p = st.job && find(st.job.product), b = basket(); if (b) box.append(b);
    if (p) {
      box.append(h('div', { class: 'pf-head' }, p.icon && !p.media ? h('span', { class: 'pn-ic', html: iconSvg(cfg, p.icon) || '' }) : null, h('div', {}, h('h3', { class: 'h3', text: P(p.title) }), P(p.text) ? h('p', { class: 'lede', text: P(p.text) }) : null),
        products.length > 1 ? h('button', { type: 'button', class: 'bf-back', text: ui('Choose another product'), onclick: () => { st.job = null; missed = []; draw(); top(); } }) : null), in3d(p, st.job) ? visual(p, st.job) : form(p, st.job));
    } else box.append(cards());
    if (!p && !st.jobs.length) return;
    drawPrice(); box.append(priceBox);
    if (p && sec.several !== false) box.append(h('button', { type: 'button', class: 'bf-back pf-more', text: '+ ' + ui('Add another product'), onclick: () => { if (keep()) { if (products.length === 1) st.job = blank(products[0]); draw(); top(); } } }));
    const save = shareBox(); if (save) box.append(save);
    box.append(h('h3', { class: 'h3 pf-you', text: ui('Your details') }), details());
    if (P(sec.hint)) box.append(h('p', { class: 'bf-note', text: P(sec.hint) }));
    box.append(h('div', { class: 'bf-go' }, h('button', { type: 'button', class: 'more', html: esc(ui('Send the request')) + ARROW_SVG, onclick: () => void send() }), status), h('label', { class: 'qf-trap', 'aria-hidden': 'true' }, 'Website', trap));
  }
  let busy = false;
  async function send() {
    if (busy) return;
    if (!keep(false)) return;
    const miss = missingOn('contact', st);
    if (miss.length) { missed = miss.flatMap((m) => (m === 'reach' ? ['phone', 'email'] : [m])); draw(); status.textContent = miss.includes('email') ? ui('Please check the email address.') : ui('Please add your name and an email or phone number.'); const f = box.querySelector('.bf-miss input'); if (f) f.focus(); return; }
    missed = []; busy = true; status.textContent = ui('Sending…');
    const r = await submitEnquiry({ ...printPayload(cfg, [...st.jobs, ...(st.job ? [st.job] : [])], st, { words: ui, lang: cfg.__lang || LANG.cur || '', page: location.hash.slice(1) || (page && page.id) || '' }), website: trap.value, elapsed: Date.now() - t0 });
    busy = false;
    if (r.ok) { st.sent = true; st.job = null; draw(); top(); if (!reduce) gsap.fromTo(box, { autoAlpha: 0.4 }, { autoAlpha: 1, duration: 0.5 }); return; }
    draw(); status.textContent = r.code === 'busy' ? ui('Too many messages were sent just now. Please try again later, or email us.') : r.code === 'missing' || r.code === 'email' ? ui('Please add your name and an email or phone number.') : ui('Your request could not be sent. Please try again, or email us.');
  }
  draw(); if (restored) [...st.jobs, st.job].forEach((j) => reprice(j, 0));
  if (restored && !shownOnce) setTimeout(() => { if (!shownOnce && box.isConnected) { shownOnce = true; box.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); } }, 1500);
  const head = h('div', { class: 'txt bf-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  return h('section', { class: 'sec print-sec' }, h('div', { class: 'wrap bf-wrap' }, head, box));
}
