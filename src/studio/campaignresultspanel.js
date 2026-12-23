/* ================= STUDIO › SOCIAL › CAMPAIGN RESULTS (ChatGPT brief C09) =================
   1. Make a tagged link: a page of the site + a tag (from a campaign or typed) + where you share it → a link with ?c=<tag>.
   2. Results: for the chosen days, per tag: visits through tagged links, messages and wish lists sent after such a visit,
      deals on the Sales pipeline with that tag, and how many were won. Real counts only, counted by the site itself
      (no paid analytics, no cookies, nothing personal). Model: campaigntags.js; data: campaign_results() in 0026. */
import './pipeline.css';
import { h, plain } from './core';
import { Store, campaignResults } from './store';
import { card, toast } from './admin';
import { siteUrl } from './seo';
import { cleanTag, tagLink, NETWORKS, resultRows, rangeDays } from './campaigntags';

const V = { days: 30, group: false, page: 'home', tag: '', network: '' };
const RANGES = [[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [365, 'Last year']];

export async function panelCampaignResults(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'See which campaigns bring people to the site and which of them get in touch. Share a tagged link (made below) in a post, an email, a WhatsApp message or a printed QR code: the site counts each visit through it, and a message or wish list sent afterwards remembers the tag. Only counts are kept: no cookies, nothing personal.' }));
  body.append(linkMaker(D));
  const res = h('div', {}, h('p', { class: 'hint', text: 'Loading results…' }));
  body.append(card('Results', res));
  await drawResults(res, D);
}

function linkMaker(D) {
  const base = siteUrl(D);
  const out = h('code', {});
  const pages = (D.pages || []).filter((p) => p && p.id && !/-previous$/.test(p.id));
  const tags = [...new Set((D.campaigns || []).map((c) => c && c.tag).filter(Boolean))];
  const pg = h('select', { 'aria-label': 'Page' }, ...pages.map((p) => h('option', { value: p.id, text: (plain(p.title) || p.id) + (p.nav === false ? ' (not in the menu)' : ''), selected: V.page === p.id ? true : null })));
  const tg = h('input', { type: 'text', value: V.tag, placeholder: 'e.g. spring-signs', list: 'crTags', 'aria-label': 'Tag', maxlength: '40' });
  const dl = h('datalist', { id: 'crTags' }, ...tags.map((t) => h('option', { value: t })));
  const nw = h('select', { 'aria-label': 'Shared on' }, ...NETWORKS.map(([k, l]) => h('option', { value: k, text: l, selected: V.network === k ? true : null })));
  const msg = h('p', { class: 'hint', style: 'margin:0' });
  const update = () => {
    V.page = pg.value; V.tag = cleanTag(tg.value); V.network = nw.value;
    out.textContent = V.tag ? tagLink(base, { page: V.page, tag: V.tag, network: V.network, site: Store.siteId || '' }) : 'Type a tag to make the link.';
    msg.textContent = V.tag && tg.value.trim() && V.tag !== tg.value.trim() ? 'The tag is written as ' + V.tag + ' (small letters, numbers and dashes).' : '';
  };
  [pg, nw].forEach((el) => el.addEventListener('change', update)); tg.addEventListener('input', update);
  update();
  return card('Make a tagged link',
    h('div', { class: 'pl-ed-row' }, h('div', { class: 'field' }, h('label', { text: 'Page' }), pg), h('div', { class: 'field' }, h('label', { text: 'Tag (campaign)' }), tg, dl), h('div', { class: 'field' }, h('label', { text: 'Shared on' }), nw)),
    msg,
    h('div', { class: 'cr-link' }, out, h('button', { type: 'button', class: 'btn sm primary', text: 'Copy the link', onclick: async () => {
      if (!V.tag) { toast('Type a tag first.'); return; }
      try { await navigator.clipboard.writeText(out.textContent); toast('Link copied.'); } catch { toast('Select the link and copy it.'); }
    } })),
    h('p', { class: 'hint', style: 'margin:6px 0 0', text: 'Choosing where you share it adds a short ending (-li, -fb, -ig, -wa, -em, -qr) so each place counts on its own. "Add up each campaign\'s places" below puts them together again.' }));
}

async function drawResults(box, D) {
  const { from, to } = rangeDays(V.days);
  const r = await campaignResults(from, to);
  if (!box.isConnected) return;
  box.textContent = '';
  const pick = h('div', { class: 'pr-view', role: 'group', 'aria-label': 'Days' }, ...RANGES.map(([d, l]) => h('button', { type: 'button', class: 'btn sm' + (V.days === d ? ' on' : ''), 'aria-pressed': String(V.days === d), text: l,
    onclick: () => { V.days = d; void drawResults(box, D); } })));
  const grp = h('label', { class: 'toggle' }, (() => { const i = h('input', { type: 'checkbox' }); i.checked = V.group; i.addEventListener('change', () => { V.group = i.checked; void drawResults(box, D); }); return i; })(), 'Add up each campaign\'s places');
  box.append(h('div', { class: 'pl-tools' }, pick, grp));
  if (r.missing) { box.append(h('p', { class: 'role-note', text: 'Campaign counting isn\'t in the database yet. It arrives with the next database update from GitHub.' })); return; }
  if (r.error) { box.append(h('p', { class: 'role-note', text: r.error })); return; }
  if (r.where === 'local') box.append(h('p', { class: 'role-note', text: 'This studio saves in this browser only: these are the visits and messages from this browser\'s preview.' }));
  const { rows, total } = resultRows(r.rows, D.campaigns || [], { group: V.group });
  if (!rows.length) { box.append(h('p', { class: 'hint', text: 'Nothing counted ' + (V.days === 365 ? 'this year' : 'in these days') + ' yet. Share a tagged link and visits show here.' })); return; }
  const num = (n) => Number(n || 0).toLocaleString('en-US');
  const tr = (o, tag = 'td') => h('tr', {}, h(tag, {}, o.tag ? h('b', { text: '#' + o.tag }) : o.name, o.tag && o.name ? h('small', { text: ' · ' + o.name }) : null),
    ...['visits', 'messages', 'wishlists', 'deals', 'won'].map((k) => h(tag, { text: num(o[k]) })), h(tag, { text: o.rate == null ? '–' : o.rate + '%' }));
  box.append(h('div', { class: 'cr-wrap' }, h('table', { class: 'cr-table' },
    h('thead', {}, h('tr', {}, ...['Tag', 'Visits', 'Messages', 'Wish lists', 'Deals', 'Won', 'Got in touch'].map((t) => h('th', { text: t })))),
    h('tbody', {}, ...rows.map((o) => tr(o))), h('tfoot', {}, tr(total)))));
  box.append(h('p', { class: 'hint', style: 'margin:8px 0 0', text: 'Visits count once per browser session and tag. "Got in touch" = messages and wish lists for every 100 visits. Deals are the ones on Clients and messages → Sales pipeline that carry the tag.' }));
}
