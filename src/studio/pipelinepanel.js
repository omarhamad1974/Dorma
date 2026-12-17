/* ================= STUDIO › CLIENTS › SALES PIPELINE (ChatGPT brief S01) =================
   One board for every sale: columns New, Talking, Priced, Quoted, Won, Lost. "New from the site" lists the messages,
   wish lists, price requests and live presentations that are not on the board yet; Add puts them in. Each deal keeps
   the contact, the service, notes, the next step with a date, an optional value you type, and the campaign tag the
   visitor came with. Move a deal with ← → or by dragging its grip (tap the grip first on touch screens).
   Saves on its own like Clients (no Publish). Model: pipeline.js; rows: public.deals (0026_sales_pipeline.sql). */
import './pipeline.css';
import { h } from './core';
import { Store, Deals, loadDeals, saveDeal, scheduleDealSave, deleteDeal, listEnquiries, listWishlists, loadRfqs, loadProposals, Clients, loadClients } from './store';
import { card, toast, openPanel, fieldsFor, Admin } from './admin';
import { askConfirm } from './confirmdlg';
import { armedSortable } from './dragarm';
import { can } from './roles';
import { clientName } from './clients';
import { STAGES, STAGE_IDS, SOURCES, SOURCE_NAME, LOST_WHY, cleanDeal, waiting, moveDeal, nextStage, boardColumns, pipelineTotals, valueWords, dueSteps, daysInStage } from './pipeline';

const V = { q: '', source: '', campaign: '', stage: 'new', open: '', waitAll: false };
const editable = () => can(Store.perms, 'clients', 'edit');
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const today = () => new Date().toISOString().slice(0, 10);
/* studio notes: one plain box each (not English + Arabic), no Write with AI */
const ONE = { lang: 'en', noAi: true };
const STAGE_NAME = Object.fromEntries(STAGES.map((s) => [s[0], s[1]]));
const shortDate = (d) => { const t = Date.parse(d || ''); return isNaN(t) ? '' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
let SRC = { enquiries: [], wishlists: [], rfqs: [], proposals: [] };

export async function panelPipeline(body) {
  body.append(h('p', { class: 'adm-intro', text: 'Loading the sales pipeline…' }));
  const [deals, enq, wish, rfqs, props] = await Promise.all([loadDeals(true), listEnquiries().catch(() => ({ rows: [] })), listWishlists().catch(() => ({ rows: [] })),
    loadRfqs().catch(() => []), loadProposals().catch(() => []), loadClients().catch(() => [])]);
  if (!body.isConnected) return;
  SRC = { enquiries: enq.rows || [], wishlists: wish.rows || [], rfqs: rfqs || [], proposals: props || [] };
  Deals.rows = (deals || []).map((d) => ({ ...d, ...cleanDeal(d), id: d.id }));
  body.textContent = '';
  draw(body);
}

function redraw(body) { body.textContent = ''; draw(body); }

function draw(body) {
  const deals = Deals.rows || [];
  body.append(h('p', { class: 'adm-intro', text: 'Every sale on one board, from the first message to won or lost. Add what came in from the site, then move each deal along as you talk, price and quote. Nothing here shows on the site.' }));
  if (Deals.missing) body.append(h('p', { class: 'role-note', text: 'The sales pipeline table isn\'t in the database yet. It arrives with the next database update from GitHub; until then deals are kept in this browser only.' }));
  else if (Deals.where === 'local') body.append(h('p', { class: 'role-note', text: 'This studio saves in this browser only: deals made here stay in this browser.' }));
  if (!editable()) body.append(h('p', { class: 'role-note', text: 'Your role can look at the pipeline but not change it.' }));

  /* totals */
  const t = pipelineTotals(deals);
  body.append(h('div', { class: 'pl-sum' },
    h('span', {}, h('b', { text: String(t.open) }), ' open'),
    ...['quoted', 'won'].map((s) => h('span', {}, h('b', { text: String(t.by[s].count) }), ' ' + STAGE_NAME[s].toLowerCase(), valueWords(t.by[s].values) ? h('small', { text: ' · ' + valueWords(t.by[s].values) }) : null)),
    t.wonRate == null ? null : h('span', {}, h('b', { text: t.wonRate + '%' }), ' of closed deals won')));

  /* next steps that are due */
  const due = dueSteps(deals, today());
  if (due.length) body.append(card('Next steps due (' + due.length + ')', h('div', { class: 'pl-due' }, ...due.slice(0, 8).map((d) =>
    h('button', { type: 'button', class: 'pl-due-row', onclick: () => { V.open = d.id; V.stage = d.stage; redraw(body); } },
      h('span', { class: 'pl-date' + (d.data.nextDate < today() ? ' late' : ''), text: d.data.nextDate === today() ? 'Today' : shortDate(d.data.nextDate) }),
      h('span', { class: 'pl-w', text: (d.data.next || 'Next step') + ' · ' + d.title }))))));

  /* what came in and isn't on the board */
  const wait = waiting(deals, { ...SRC, clients: Clients.rows || [] });
  if (wait.length) {
    const shown = V.waitAll ? wait : wait.slice(0, 6);
    body.append(card('New from the site (' + wait.length + ')',
      h('p', { class: 'hint', style: 'margin:0 0 8px', text: 'Messages, wish lists, price requests and live presentations that are not on the board yet.' }),
      h('div', { class: 'pl-wait' }, ...shown.map((w) => h('div', { class: 'pl-wait-row' },
        h('span', { class: 'pl-chip', text: SOURCE_NAME[w.source] }), w.deal.campaign ? h('span', { class: 'pl-chip tag', text: '#' + w.deal.campaign }) : null,
        h('span', { class: 'pl-w', text: w.label }), h('small', { class: 'pl-when', text: shortDate(w.when) }),
        editable() ? h('button', { type: 'button', class: 'btn sm', text: 'Add', onclick: () => addDeals(body, [w]) }) : null))),
      h('div', { class: 'cmp-acts pl-acts' },
        wait.length > shown.length ? h('button', { type: 'button', class: 'btn sm ghost', text: 'Show all ' + wait.length, onclick: () => { V.waitAll = true; redraw(body); } }) : null,
        editable() ? h('button', { type: 'button', class: 'btn sm primary', text: 'Add all ' + wait.length, onclick: () => addDeals(body, wait) }) : null)));
  }

  /* tools */
  const q = h('input', { type: 'search', placeholder: 'Find a deal (name, company, notes, tag)', value: V.q, 'aria-label': 'Find a deal' });
  q.addEventListener('input', () => { V.q = q.value; drawBoard(); });
  const src = h('select', { 'aria-label': 'Where it came from' }, h('option', { value: '', text: 'From anywhere' }), ...SOURCES.map(([k, l]) => h('option', { value: k, text: l, selected: V.source === k ? true : null })));
  src.addEventListener('change', () => { V.source = src.value; drawBoard(); });
  const tags = [...new Set(deals.map((d) => d.campaign).filter(Boolean))].sort();
  const tg = tags.length ? h('select', { 'aria-label': 'Campaign' }, h('option', { value: '', text: 'Any campaign' }), ...tags.map((k) => h('option', { value: k, text: '#' + k, selected: V.campaign === k ? true : null }))) : null;
  if (tg) tg.addEventListener('change', () => { V.campaign = tg.value; drawBoard(); });
  body.append(h('div', { class: 'pl-tools' }, q, src, tg,
    editable() ? h('button', { type: 'button', class: 'btn sm primary', text: '＋ Add a deal', onclick: () => {
      const d = cleanDeal({ id: uuid(), title: 'New deal', source: 'hand', created_at: new Date().toISOString() });
      moveDeal(d, 'new', deals); deals.push(d); V.open = d.id; V.stage = 'new'; void saveDeal(d); redraw(body); } }) : null));

  /* phones: one stage at a time */
  const chips = h('div', { class: 'pl-stagepick', role: 'group', 'aria-label': 'Stage' });
  const boardBox = h('div', { class: 'pl-board-wrap' });
  body.append(chips, boardBox);

  function drawBoard() {
    const cols = boardColumns(deals, { q: V.q, source: V.source, campaign: V.campaign });
    chips.textContent = '';
    STAGES.forEach(([k, l]) => chips.append(h('button', { type: 'button', class: 'btn sm' + (V.stage === k ? ' on' : ''), 'aria-pressed': String(V.stage === k), text: l + ' ' + cols[k].length,
      onclick: () => { V.stage = k; drawBoard(); } })));
    boardBox.textContent = '';
    const board = h('div', { class: 'pl-board' });
    STAGES.forEach(([k, l, say]) => {
      const list = h('div', { class: 'pl-list', 'data-stage': k });
      cols[k].forEach((d) => list.append(dealCard(d)));
      if (!cols[k].length) list.append(h('p', { class: 'pl-empty', text: say }));
      board.append(h('section', { class: 'pl-col pl-' + k + (V.stage === k ? ' on' : '') },
        h('header', {}, h('b', { text: l }), h('small', { text: String(cols[k].length) + (valueWords(pipelineTotals(cols[k]).by[k].values) ? ' · ' + valueWords(pipelineTotals(cols[k]).by[k].values) : '') })), list));
      if (editable()) armedSortable(list, { group: 'deals', handle: '.pl-grip', draggable: '.pl-card', animation: 160, ghostClass: 'sortable-ghost', onEnd(e) {
        const d = deals.find((x) => x.id === e.item.dataset.id); const to = e.to.dataset.stage; if (!d || !to) return;
        if (to !== d.stage) moveDeal(d, to, deals);
        // order in the column = the order on screen
        [...e.to.querySelectorAll('.pl-card')].forEach((el, i) => { const x = deals.find((y) => y.id === el.dataset.id); if (x && x.pos !== i + 1) { x.pos = i + 1; scheduleDealSave(x); } });
        scheduleDealSave(d); drawBoard();
      } });
    });
    boardBox.append(board);
    const open = deals.find((d) => d.id === V.open);
    if (open) boardBox.prepend(editor(open, () => drawBoard(), () => redraw(body)));
  }

  function dealCard(d) {
    const c = d.data.contact || {}; const who = [c.name, c.company].filter(Boolean).join(' · ');
    const step = (dir) => { const s = nextStage(d.stage, dir); if (!s) return; moveDeal(d, s, deals); V.stage = s; scheduleDealSave(d); drawBoard(); };
    const late = d.data.nextDate && d.data.nextDate < today() && !['won', 'lost'].includes(d.stage);
    return h('article', { class: 'pl-card' + (V.open === d.id ? ' open' : ''), 'data-id': d.id },
      h('div', { class: 'pl-top' },
        editable() ? h('span', { class: 'pl-grip', title: 'Drag to another stage', 'aria-hidden': 'true', text: '⋮⋮' }) : null,
        h('button', { type: 'button', class: 'pl-title', text: d.title, onclick: () => { V.open = V.open === d.id ? '' : d.id; drawBoard(); } })),
      who ? h('p', { class: 'pl-who', text: who }) : null,
      h('div', { class: 'pl-chips' },
        h('span', { class: 'pl-chip', text: SOURCE_NAME[d.source] }),
        d.campaign ? h('span', { class: 'pl-chip tag', text: '#' + d.campaign }) : null,
        d.value != null ? h('span', { class: 'pl-chip val', text: (d.currency ? d.currency + ' ' : '') + Number(d.value).toLocaleString('en-US') }) : null,
        d.data.nextDate ? h('span', { class: 'pl-chip' + (late ? ' late' : ''), text: 'Next ' + shortDate(d.data.nextDate) }) : null,
        ['won', 'lost'].includes(d.stage) ? null : h('span', { class: 'pl-age', text: daysInStage(d) + ' d' })),
      editable() ? h('div', { class: 'pl-move' },
        nextStage(d.stage, -1) ? h('button', { type: 'button', class: 'btn xs ghost', 'aria-label': 'Back to ' + STAGE_NAME[nextStage(d.stage, -1)], title: 'Back to ' + STAGE_NAME[nextStage(d.stage, -1)], text: '←', onclick: () => step(-1) }) : null,
        nextStage(d.stage, 1) ? h('button', { type: 'button', class: 'btn xs ghost', 'aria-label': 'On to ' + STAGE_NAME[nextStage(d.stage, 1)], title: 'On to ' + STAGE_NAME[nextStage(d.stage, 1)], text: '→', onclick: () => step(1) }) : null) : null);
  }
  drawBoard();
}

function addDeals(body, list) {
  const deals = Deals.rows || [];
  list.forEach((w) => {
    const d = { ...w.deal, id: uuid(), created_at: new Date().toISOString() };
    if (!d.client_id && w.source === 'wishlist') d.client_id = null;
    moveDeal(d, d.stage, deals); deals.push(d); void saveDeal(d);
  });
  toast(list.length === 1 ? 'Added to the board.' : list.length + ' deals added to the board.');
  redraw(body);
}

/** The open deal's settings, above the board. */
function editor(d, drawBoard, redrawAll) {
  const ro = !editable();
  const save = () => { scheduleDealSave(d); };
  const c = d.data.contact;
  const stage = h('select', { 'aria-label': 'Stage', disabled: ro }, ...STAGES.map(([k, l]) => h('option', { value: k, text: l, selected: d.stage === k ? true : null })));
  stage.addEventListener('change', () => { moveDeal(d, stage.value, Deals.rows || []); V.stage = d.stage; save(); drawBoard(); });
  const cli = h('select', { 'aria-label': 'Client or lead', disabled: ro }, h('option', { value: '', text: 'Not linked' }),
    ...(Clients.rows || []).map((r) => h('option', { value: r.id, text: clientName(r) + (r.kind === 'lead' ? ' (lead)' : ''), selected: d.client_id === r.id ? true : null })));
  cli.addEventListener('change', () => { d.client_id = cli.value || null; save(); });
  const val = h('input', { type: 'number', min: '0', step: 'any', value: d.value ?? '', placeholder: 'Only if you know it', 'aria-label': 'Value', disabled: ro });
  val.addEventListener('input', () => { d.value = val.value === '' ? null : Math.max(0, Number(val.value) || 0); save(); });
  const cur = h('input', { type: 'text', value: d.currency, maxlength: '8', placeholder: 'AED', 'aria-label': 'Currency', style: 'max-width:90px', disabled: ro });
  cur.addEventListener('input', () => { d.currency = cur.value.trim().toUpperCase().slice(0, 8); save(); });
  const lost = d.stage === 'lost' ? (() => { const s = h('select', { 'aria-label': 'Why it was lost', disabled: ro }, ...LOST_WHY.map(([k, l]) => h('option', { value: k, text: l, selected: d.data.lostWhy === k ? true : null })));
    s.addEventListener('change', () => { d.data.lostWhy = s.value; save(); }); return h('div', { class: 'field' }, h('label', { text: 'Why it was lost' }), s); })() : null;
  const go = sourceLink(d);
  const box = h('div', { class: 'pl-ed' },
    h('div', { class: 'pl-ed-row' }, h('div', { class: 'field' }, h('label', { text: 'Stage' }), stage), h('div', { class: 'field' }, h('label', { text: 'Client or lead' }), cli),
      h('div', { class: 'field' }, h('label', { text: 'Value (optional)' }), h('div', { class: 'pl-val' }, val, cur)), lost),
    fieldsFor(d, [['title', 'text', 'Deal name (only in the studio)', { wide: true, ...ONE }]], () => { save(); }),
    fieldsFor(c, [['name', 'text', 'Contact person', ONE], ['company', 'text', 'Company', ONE], ['email', 'text', 'Email', ONE], ['phone', 'text', 'Phone', ONE]], () => save()),
    fieldsFor(d.data, [['service', 'text', 'What they need', { wide: true, ...ONE }], ['next', 'text', 'Next step', { placeholder: 'e.g. Send the quote', ...ONE }], ['nextDate', 'date', 'By'], ['notes', 'area', 'Notes', { wide: true, ...ONE }]], () => save()),
    h('p', { class: 'hint', style: 'margin:4px 0' }, 'Came from: ' + SOURCE_NAME[d.source], d.campaign ? ' · campaign #' + d.campaign : '', d.created_at ? ' · added ' + shortDate(d.created_at) : '',
      d.closed_at ? ' · ' + STAGE_NAME[d.stage].toLowerCase() + ' ' + shortDate(d.closed_at) : ''),
    h('div', { class: 'cmp-acts' },
      go ? h('button', { type: 'button', class: 'btn sm', text: go[0], onclick: go[1] }) : null,
      c.email ? h('a', { class: 'btn sm', href: 'mailto:' + c.email, text: 'Email' }) : null,
      c.phone ? h('a', { class: 'btn sm', href: 'tel:' + c.phone.replace(/[^+0-9]/g, ''), text: 'Call' }) : null,
      h('button', { type: 'button', class: 'btn sm ghost', text: 'Close', onclick: () => { V.open = ''; drawBoard(); } }),
      ro ? null : h('button', { type: 'button', class: 'btn sm ghost', text: 'Delete this deal', onclick: () => askConfirm({ msg: 'Delete the deal "' + d.title + '"? The message, wish list or presentation it came from stays.', yesLabel: 'Delete',
        yes: async () => { const ok = await deleteDeal(d); if (!ok) { toast('Couldn\'t delete it. Try again.'); return; } V.open = ''; redrawAll(); } }) })));
  if (ro) box.querySelectorAll('input,select,textarea').forEach((el) => { el.disabled = true; });
  return card(h('span', { class: 'grow' }, d.title), box);
}

/** "Open the message" and where it goes. */
function sourceLink(d) {
  if (d.source === 'enquiry') return ['Open the Inbox', () => openPanel('inbox')];
  if (d.source === 'wishlist') return ['Open the wish list', () => { Admin.sel.wishlists = d.source_id; openPanel('wishlists'); }];
  if (d.source === 'rfq') return ['Open the price request', () => { Admin.sel.rfq = d.source_id; openPanel('rfq'); }];
  if (d.source === 'proposal') return ['Open the presentation', () => { Admin.sel.proposal = d.source_id; openPanel('proposals'); }];
  if (d.client_id) return ['Open the client', () => { Admin.sel.client = d.client_id; openPanel('clients'); }];
  return null;
}

export { STAGE_IDS };
