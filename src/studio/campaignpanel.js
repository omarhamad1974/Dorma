/* ================= STUDIO › SOCIAL › CAMPAIGN BUILDER =================
   One brief → a landing page, a news article, a post per network, swipe pictures and a video post, as drafts.
   The review list under it: Open each piece in its usual editor (Write with AI, Fill missing, Video templates…),
   Keep it, or Drop it. Model: campaign.js. Social plan entries live in Social.data.posts. */
import { h, plain, uid } from './core';
import { Store, Social, scheduleSocialSave } from './store';
import { Admin, card, fieldsFor, toast, touch, openPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { withSocial, openCalendarAt } from './socialpanel';
import { openVt, addVt, hasVt } from './vtpanel';
import { PLATFORMS, PLATFORM_NAME } from './social';
import { serviceChoices } from './servicesfill';
import { CAMPAIGN_GOALS, CAMPAIGN_PIECES, CAMPAIGN_CTAS, normalizeBrief, briefIssues, makeCampaign, keepPiece, dropPiece, dropCampaign, livePieces, campaignCounts, campaignVideo, briefEmpty } from './campaign';
import { openPlannedCarousel } from './carouselpanel';
import './campaign.css';
import { siteUrl } from './seo';
import { tagLink } from './campaigntags';

/* the brief being written: kept in the social plan, so it is still there after a reload or on another device */
const brief = () => { const S = Social.data; if (!S.brief || !S.brief._ok) { S.brief = normalizeBrief({ start: new Date().toISOString().slice(0, 10), ...(S.brief || {}) }); Object.defineProperty(S.brief, '_ok', { value: true, enumerable: false }); } return S.brief; };
const posts = () => (Social.data && Array.isArray(Social.data.posts) ? Social.data.posts : []);
const PIECE_NAME = Object.fromEntries(CAMPAIGN_PIECES);

function panelCampaigns(body) {
  withSocial(body, () => {
    const D = Store.draft;
    body.append(h('p', { class: 'adm-intro', text: 'Write one short brief and the studio makes a campaign from it: a landing page, a news article, a post for each network, swipe pictures and a video post. Every word comes from your brief and the service, nothing is invented. Everything starts as a draft: open each piece, improve it with the usual tools, then Keep it or Drop it.' }));
    body.append(briefCard(D, () => openPanel('campaigns')));
    (D.campaigns || []).slice().reverse().forEach((c) => body.append(reviewCard(D, c, () => openPanel('campaigns'))));
  });
}

function briefCard(D, redraw) {
  const b = brief(), kept = () => { scheduleSocialSave(); clear.hidden = briefEmpty(b); };
  const clear = h('button', { type: 'button', class: 'btn sm ghost', text: 'Clear the brief', hidden: briefEmpty(b), onclick: () => { Social.data.brief = null; scheduleSocialSave(); redraw(); } });
  const svc = serviceChoices(D).filter((x) => !x.off);
  const box = h('div', { class: 'cmp-brief' });
  const svcSel = h('select', { 'aria-label': 'Service' }, h('option', { value: '', text: 'Pick a service…' }),
    ...svc.map((x) => h('option', { value: x.c.id, selected: x.c.id === b.service ? true : null, text: '\u2003'.repeat(x.depth) + plain(x.c.label) })));
  svcSel.addEventListener('change', () => { b.service = svcSel.value; kept(); });
  const pieceBox = h('div', { class: 'cmp-ticks' }, CAMPAIGN_PIECES.map(([k, l]) => { const i = h('input', { type: 'checkbox', checked: b.pieces.includes(k) ? true : null });
    i.addEventListener('change', () => { b.pieces = i.checked ? [...new Set([...b.pieces, k])] : b.pieces.filter((x) => x !== k); kept(); }); return h('label', {}, i, h('span', { text: l })); }));
  const platBox = h('div', { class: 'cmp-ticks' }, PLATFORMS.map(([k, l]) => { const i = h('input', { type: 'checkbox', checked: b.platforms.includes(k) ? true : null });
    i.addEventListener('change', () => { b.platforms = i.checked ? [...new Set([...b.platforms, k])] : b.platforms.filter((x) => x !== k); kept(); }); return h('label', {}, i, h('span', { text: l })); }));
  const msg = h('p', { class: 'cmp-msg', role: 'status' });
  box.append(
    fieldsFor(b, [['name', 'text', 'Campaign name (only in the studio)', { placeholder: 'e.g. Spring signage' }]], kept),
    h('div', { class: 'field' }, h('label', { text: 'Service' }), svcSel, svc.length ? null : h('p', { class: 'hint', text: 'Add services first in Pages and content → Services and categories.' })),
    fieldsFor(b, [['goal', 'select', 'Goal', { options: CAMPAIGN_GOALS }], ['message', 'text', 'Main message (the headline)', { wide: true }], ['offer', 'area', 'Offer or what to do (a sentence, no made-up numbers)', { wide: true }],
      ['audience', 'text', 'Who it is for (shown under the button)', { wide: true }], ['start', 'date', 'Starts'], ['end', 'date', 'Ends (the article hides itself then)'], ['cta', 'select', 'The button', { options: CAMPAIGN_CTAS }]], kept),
    h('p', { class: 'deco-h', text: 'What to make' }), pieceBox, h('p', { class: 'deco-h', text: 'Networks' }), platBox, msg,
    h('div', { class: 'cmp-acts' }, h('button', { type: 'button', class: 'btn primary', text: 'Make the campaign', onclick: () => {
      const nb = normalizeBrief(b), miss = briefIssues(D, nb);
      if (miss.length) { msg.textContent = 'Still needed: ' + miss.join(', ') + '.'; return; }
      if (Admin.hist) Admin.hist.commit();
      const r = makeCampaign(D, nb, { uid, social: Social.data });
      if (!r.campaign) { msg.textContent = 'Still needed: ' + r.issues.join(', ') + '.'; return; }
      posts().push(...r.entries); Social.data.brief = null; scheduleSocialSave(); touch();
      toast('Campaign made: ' + r.campaign.pieces.length + ' drafts to review below.'); redraw();
    } }), clear));
  return card('New campaign', box);
}

function openPiece(D, camp, p) {
  if (p.kind === 'page') { Admin.sel.pages = p.ref; openPanel('pages'); return; }
  if (p.kind === 'article') { Admin.sel.blog = p.ref; openPanel('blog'); return; }
  if (p.kind === 'carousel') { const e = posts().find((x) => x.id === p.ref); if (e) openPlannedCarousel(e, (D.campaigns || []).find((c) => (c.pieces || []).some((x) => x.ref === p.ref))?.brief?.message); else openPanel('socialCarousel'); return; }
  if (p.kind === 'video') { // its own video: made from the campaign's service the first time, the same one after that
    if (!hasVt(p.video)) { p.video = addVt(campaignVideo(D, camp)); touch(); toast('A video about this campaign’s service. Change anything, then make it.'); }
    openVt(p.video); return;
  }
  openCalendarAt(p.ref);
}
function pieceWords(D, p) {
  if (p.kind === 'page') { const pg = (D.pages || []).find((x) => x.id === p.ref); return pg ? 'Page · ' + (plain(pg.title) || pg.id) + ' · #' + pg.id : 'Page'; }
  if (p.kind === 'article') { const po = (D.posts || []).find((x) => x.id === p.ref); return po ? 'News · ' + plain(po.title) + (po.published ? ' · published' : ' · not published') : 'News'; }
  const e = posts().find((x) => x.id === p.ref);
  return e ? PIECE_NAME[p.kind] + ' · ' + (PLATFORM_NAME[e.platform] || e.platform) + ' · ' + e.date : PIECE_NAME[p.kind];
}

function reviewCard(D, camp, redraw) {
  const n = campaignCounts(D, camp, posts());
  const list = h('div', { class: 'cmp-list' });
  livePieces(D, camp, posts()).forEach((p) => list.append(h('div', { class: 'cmp-row' + (p.status === 'kept' ? ' kept' : '') },
    h('span', { class: 'cmp-st', text: p.status === 'kept' ? 'Kept' : 'Draft' }), h('span', { class: 'cmp-w', text: pieceWords(D, p) }),
    h('span', { class: 'cmp-btns' },
      h('button', { type: 'button', class: 'btn sm', text: 'Open', onclick: () => openPiece(D, camp, p) }),
      p.status === 'kept' ? null : h('button', { type: 'button', class: 'btn sm', text: 'Keep', onclick: () => { keepPiece(camp, p.ref); touch(); redraw(); } }),
      h('button', { type: 'button', class: 'btn sm ghost', text: 'Drop', onclick: () => askConfirm({ msg: 'Drop this ' + PIECE_NAME[p.kind].replace(/^An? /, '').toLowerCase() + '? ' + pieceWords(D, p), yesLabel: 'Drop it',
        yes: () => { if (Admin.hist) Admin.hist.commit(); dropPiece(D, camp, p.ref, posts()); scheduleSocialSave(); touch(); redraw(); } }) })))));
  const b = camp.brief || {};
  return card(h('span', { class: 'grow' }, camp.name + ' · ' + n.kept + ' of ' + n.all + ' kept'),
    h('p', { class: 'hint', style: 'margin:0', text: [plain(b.message), b.start ? 'from ' + b.start : '', b.end ? 'to ' + b.end : ''].filter(Boolean).join(' · ') }),
    camp.tag ? h('div', { class: 'cmp-tag' }, h('span', { class: 'hint', text: 'Link to share (counts in Social → Campaign results): ' }), (() => { const pg = camp.pieces.find((p) => p.kind === 'page'); const url = tagLink(siteUrl(D), { page: pg ? pg.ref : '', tag: camp.tag, site: Store.siteId || '' });
      return h('button', { type: 'button', class: 'btn sm', text: 'Copy the #' + camp.tag + ' link', title: url, onclick: async () => { try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { toast(url); } } }); })()) : null,
    h('p', { class: 'hint', style: 'margin:0', text: 'Kept pages stay out of the menu and articles stay unpublished until you change that; social posts stay planned in the calendar.' }),
    list,
    h('div', { class: 'cmp-acts' },
      n.draft ? h('button', { type: 'button', class: 'btn sm', text: 'Keep all', onclick: () => { livePieces(D, camp, posts()).forEach((p) => keepPiece(camp, p.ref)); touch(); redraw(); } }) : null,
      h('button', { type: 'button', class: 'btn sm ghost', text: 'Drop the whole campaign', onclick: () => askConfirm({ msg: 'Drop "' + camp.name + '" and every piece still in it (' + n.all + ')?', yesLabel: 'Drop it',
        yes: () => { if (Admin.hist) Admin.hist.commit(); dropCampaign(D, camp.id, posts()); scheduleSocialSave(); touch(); redraw(); } }) })));
}

export { panelCampaigns };
