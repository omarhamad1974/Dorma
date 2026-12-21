/* ================= SALES PIPELINE · MODEL (ChatGPT brief S01) =================
   One board for every sale: a deal moves New → Talking → Priced → Quoted → Won / Lost. A deal starts from a site
   message (Inbox), a wish list, a price request or a presentation, or by hand. Rows live in public.deals
   (0026_sales_pipeline.sql); deal.source + deal.source_id point at where it came from (one deal per source), and
   deal.campaign keeps the campaign tag the visitor arrived with (C09).
   A guided brief from the site (phase 2, enquiry kind 'brief') comes in like any other message.
   Pure: no DOM. Tested in tests/pipeline.test.ts. */

export const STAGES = [
  ['new', 'New', 'Just came in. Nobody has answered yet.'],
  ['talking', 'Talking', 'You are in touch and finding out what they need.'],
  ['priced', 'Priced', 'You have the costs or the price request is answered.'],
  ['quoted', 'Quoted', 'The client has your quote or presentation.'],
  ['won', 'Won', 'They said yes.'],
  ['lost', 'Lost', 'It did not happen this time.'],
];
export const STAGE_IDS = STAGES.map((s) => s[0]);
export const OPEN_STAGES = ['new', 'talking', 'priced', 'quoted'];
export const SOURCES = [['enquiry', 'Message'], ['wishlist', 'Wish list'], ['rfq', 'Price request'], ['proposal', 'Presentation'], ['hand', 'Added by hand']];
export const SOURCE_NAME = Object.fromEntries(SOURCES);
export const LOST_WHY = [['', 'Not said'], ['price', 'Price'], ['time', 'Timing'], ['other-supplier', 'Chose someone else'], ['no-answer', 'No answer'], ['cancelled', 'Project cancelled'], ['other', 'Other']];

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n = 200) => String(v ?? '').trim().slice(0, n);
const plain = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? '')).replace(/<[^>]*>/g, '').trim();
const tagOk = (t) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(String(t || ''));

/** A deal with every key, cleaned (what the studio keeps and saves). */
export function cleanDeal(d = {}) {
  const o = isObj(d) ? d : {};
  const data = isObj(o.data) ? o.data : {};
  const c = isObj(data.contact) ? data.contact : {};
  const value = o.value === '' || o.value == null || !Number.isFinite(Number(o.value)) || Number(o.value) < 0 ? null : Math.round(Number(o.value) * 100) / 100;
  return {
    id: str(o.id, 80), site: o.site ? str(o.site, 40) : null,
    stage: STAGE_IDS.includes(o.stage) ? o.stage : 'new',
    title: str(o.title) || 'New deal',
    client_id: o.client_id ? str(o.client_id, 80) : null,
    source: SOURCE_NAME[o.source] ? o.source : 'hand', source_id: str(o.source_id, 80),
    campaign: tagOk(o.campaign) ? o.campaign : null,
    value, currency: str(o.currency, 8).toUpperCase(),
    pos: Number.isFinite(Number(o.pos)) ? Number(o.pos) : 0,
    data: {
      contact: { name: str(c.name), email: str(c.email), phone: str(c.phone, 60), company: str(c.company) },
      service: str(data.service, 300), notes: str(data.notes, 5000),
      next: str(data.next, 300), nextDate: /^\d{4}-\d{2}-\d{2}$/.test(data.nextDate || '') ? data.nextDate : '',
      lostWhy: LOST_WHY.some((x) => x[0] === data.lostWhy) ? data.lostWhy : '',
      history: Array.isArray(data.history) ? data.history.filter(isObj).slice(-50) : [],
    },
    closed_at: o.closed_at || null, created_at: o.created_at || null, updated_at: o.updated_at || null,
  };
}

/* ---------- a deal from what came in ---------- */
const contactOf = (x) => ({ name: str(x.name), email: str(x.email), phone: str(x.phone, 60), company: str(x.company) });
/** From a site message (Inbox row). */
export function fromEnquiry(e) {
  const who = str(e.company) || str(e.name) || 'Someone';
  const what = str(e.service) || (e.kind === 'brief' ? 'Project brief' : e.kind === 'quote' ? 'Quote request' : e.kind === 'proposal' ? 'Reply to a presentation' : 'Message');
  return cleanDeal({ title: what + ' · ' + who, source: 'enquiry', source_id: e.id, campaign: e.campaign, site: e.site || null,
    data: { contact: contactOf(e), service: str(e.service, 300), notes: str(e.message, 5000) } });
}
/** From a wish list. */
export function fromWishlist(w) {
  const n = Array.isArray(w.items) ? w.items.length : 0;
  return cleanDeal({ title: 'Wish list (' + n + (n === 1 ? ' item' : ' items') + ') · ' + (str(w.company) || str(w.name) || 'Someone'),
    source: 'wishlist', source_id: w.id, campaign: w.campaign, client_id: w.client_id, site: w.site || null,
    data: { contact: contactOf(w), notes: str(w.note, 5000) } });
}
/** From a price request (studio). */
export function fromRfq(r, clientName = '') {
  const d = isObj(r.data) ? r.data : {};
  const c = isObj(d.client) ? d.client : {};
  const first = Array.isArray(d.items) && d.items[0] && isObj(d.items[0]) ? str(d.items[0].desc, 80) : '';
  return cleanDeal({ title: 'Price request' + (r.no ? ' #' + r.no : '') + ' · ' + (str(c.name) || str(c.name_ar) || str(clientName) || first || 'Untitled'),
    source: 'rfq', source_id: r.id, client_id: r.client_id, stage: r.status === 'answered' ? 'priced' : 'talking' });
}
/** From a presentation. */
export function fromProposal(p, clientName = '') {
  const d = isObj(p.data) ? p.data : {};
  const client = isObj(d.client) ? plain(d.client.name) : '';
  return cleanDeal({ title: 'Presentation · ' + (client || str(clientName) || plain(d.title) || p.slug || 'Untitled'),
    source: 'proposal', source_id: p.id, client_id: p.client_id, stage: 'quoted' });
}

/**
 * What came in that isn't on the board yet: [{ source, id, label, when, deal }] newest first.
 * src = { enquiries, wishlists, rfqs, proposals, clients }; archived messages, draft wish lists, draft price requests and
 * presentations that are off are left out.
 */
export function waiting(deals, src = {}) {
  const have = new Set((deals || []).filter((d) => d && d.source_id).map((d) => d.source + ':' + d.source_id));
  const clients = new Map((src.clients || []).map((c) => [c.id, c.name]));
  const out = [];
  const add = (source, id, when, deal) => { if (id && !have.has(source + ':' + id)) out.push({ source, id, when: when || '', label: deal.title, deal }); };
  (src.enquiries || []).forEach((e) => { if (e && e.status !== 'archived') add('enquiry', e.id, e.created_at, fromEnquiry(e)); });
  (src.wishlists || []).forEach((w) => { if (w && w.status !== 'draft' && w.status !== 'closed') add('wishlist', w.id, w.sent_at || w.created_at, fromWishlist(w)); });
  (src.rfqs || []).forEach((r) => { if (r && r.status !== 'draft' && r.status !== 'closed') add('rfq', r.id, r.sent_at || r.created_at, fromRfq(r, clients.get(r.client_id))); });
  (src.proposals || []).forEach((p) => { if (p && p.status === 'live') add('proposal', p.id, p.created_at, fromProposal(p, clients.get(p.client_id))); });
  return out.sort((a, b) => String(b.when).localeCompare(String(a.when)));
}

/** Moves a deal to a stage (at the end of that column), stamps Won/Lost and keeps a short history. Returns the deal. */
export function moveDeal(deal, stage, deals = [], now = new Date().toISOString()) {
  if (!STAGE_IDS.includes(stage) || !deal) return deal;
  if (deal.stage !== stage) {
    deal.data = isObj(deal.data) ? deal.data : {};
    deal.data.history = [...(Array.isArray(deal.data.history) ? deal.data.history : []), { from: deal.stage, to: stage, at: now }].slice(-50);
  }
  deal.stage = stage;
  deal.closed_at = stage === 'won' || stage === 'lost' ? deal.closed_at || now : null;
  deal.pos = Math.max(0, ...deals.filter((d) => d && d !== deal && d.stage === stage).map((d) => Number(d.pos) || 0)) + 1;
  return deal;
}
/** The stage before / after (for ← → buttons). */
export function nextStage(stage, dir) {
  const i = STAGE_IDS.indexOf(stage), j = i + (dir < 0 ? -1 : 1);
  return j >= 0 && j < STAGE_IDS.length ? STAGE_IDS[j] : null;
}

/** Deals that match a search word (title, contact, notes, service, tag). */
export function matchDeal(d, q) {
  const w = String(q || '').trim().toLowerCase(); if (!w) return true;
  const c = (d.data && d.data.contact) || {};
  return [d.title, c.name, c.email, c.phone, c.company, d.data && d.data.notes, d.data && d.data.service, d.campaign].some((x) => String(x || '').toLowerCase().includes(w));
}

/** Columns for the board: { stage: [deals in order] }. f = { q, source, campaign, client } */
export function boardColumns(deals, f = {}) {
  const cols = Object.fromEntries(STAGE_IDS.map((s) => [s, []]));
  (deals || []).forEach((d) => {
    if (!d || !cols[d.stage] || !matchDeal(d, f.q)) return;
    if (f.source && d.source !== f.source) return;
    if (f.campaign && d.campaign !== f.campaign) return;
    if (f.client && d.client_id !== f.client) return;
    cols[d.stage].push(d);
  });
  Object.values(cols).forEach((l) => l.sort((a, b) => (Number(a.pos) || 0) - (Number(b.pos) || 0) || String(b.created_at || '').localeCompare(String(a.created_at || ''))));
  return cols;
}

/**
 * Totals per stage: count and the values you typed, per currency (deals without a value only count).
 * Also won rate = won / (won + lost), null before anything closed.
 */
export function pipelineTotals(deals) {
  const by = Object.fromEntries(STAGE_IDS.map((s) => [s, { count: 0, values: {} }]));
  (deals || []).forEach((d) => {
    const t = d && by[d.stage]; if (!t) return;
    t.count++;
    if (d.value != null && Number.isFinite(Number(d.value))) { const cur = d.currency || ''; t.values[cur] = Math.round(((t.values[cur] || 0) + Number(d.value)) * 100) / 100; }
  });
  const closed = by.won.count + by.lost.count;
  return { by, open: OPEN_STAGES.reduce((n, s) => n + by[s].count, 0), wonRate: closed ? Math.round((by.won.count / closed) * 100) : null };
}
/** "AED 12,000 · USD 500" from a values map. */
export function valueWords(values) {
  return Object.entries(values || {}).map(([c, v]) => (c ? c + ' ' : '') + Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })).join(' · ');
}

/** Next steps that are due: open deals with a next-step date today or earlier, oldest first. */
export function dueSteps(deals, today = new Date().toISOString().slice(0, 10)) {
  return (deals || []).filter((d) => d && OPEN_STAGES.includes(d.stage) && d.data && d.data.nextDate && d.data.nextDate <= today)
    .sort((a, b) => a.data.nextDate.localeCompare(b.data.nextDate));
}
/** How many days a deal has waited in its stage (from its last move, else when it was made). */
export function daysInStage(d, now = Date.now()) {
  const h = d && d.data && Array.isArray(d.data.history) ? d.data.history : [];
  const at = h.length ? h[h.length - 1].at : d && d.created_at;
  const t = Date.parse(at || ''); return Number.isFinite(t) ? Math.max(0, Math.floor((now - t) / 864e5)) : 0;
}
