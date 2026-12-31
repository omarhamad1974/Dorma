/* ================= CAMPAIGN BUILDER (model) =================
   Social → Campaign builder. One brief (a service from the tree, the goal, who it is for, the message and offer in
   English and Arabic, dates, the button) makes a set of drafts with the tools the studio already has:
     page      a landing page about the service (servicesfill.js pageFromCategory) with the message on top and a
               call-to-action band, out of the menu
     article   a news post with the message and the service's long description, not published
     posts     one planned post per network on the start date, captions from the site's own words (social.js buildCaption)
     carousel  a planned post of swipe pictures two days later, slides from the page's services
     video     a planned video post four days later (made in Social → Video templates)
   Nothing is invented: every word comes from the brief or the service record. Each piece is a draft on a review list:
   Keep it or Drop it. The campaign (cfg.campaigns) remembers its pieces, so every page, post and social entry carries
   the campaign id.
   Pure: no DOM. Tested in tests/campaign.test.ts. */
import { pageFromCategory } from './servicesfill';
import { applyQuick, formPlaces } from './ctaquick';
import { newEntry, buildCaption, PLATFORMS, SOCIAL_DEFAULTS } from './social';
import { cleanTag } from './campaigntags';
import { newProject, fillSlides } from './videotemplates';

export const CAMPAIGN_GOALS = [['enquiries', 'More enquiries'], ['launch', 'Launch a service'], ['season', 'An event or a season'], ['known', 'Be known for this service']];
export const CAMPAIGN_PIECES = [['page', 'A landing page'], ['article', 'A news article'], ['posts', 'A post for each network'], ['carousel', 'Swipe pictures'], ['video', 'A short video post']];
export const CAMPAIGN_CTAS = [['form', 'Quote form'], ['whatsapp', 'WhatsApp'], ['call', 'Call'], ['page', 'The service page']];
export const PIECE_DAYS = { posts: 0, carousel: 2, video: 4 };

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const tx = (v) => (isObj(v) ? { en: String(v.en || ''), ar: String(v.ar || '') } : { en: String(v || ''), ar: '' });
const has = (t) => !!(t && (t.en || t.ar));
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const plain = (v) => (isObj(v) ? v.en || v.ar || '' : String(v || '')).replace(/<[^>]*>/g, '').trim();
const isoDay = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDay(d); };
const dayOk = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** A campaign tag for links (?c=…) that no other campaign uses: the name as a tag, then -2, -3… (campaigntags.js). */
export function freeTag(cfg, name) {
  const used = new Set((cfg.campaigns || []).map((c) => c && c.tag).filter(Boolean));
  const base = cleanTag(name).slice(0, 36) || 'campaign';
  let t = base, n = 2; while (used.has(t)) t = base + '-' + n++;
  return t;
}

/** A brief with every key, cleaned. */
export function normalizeBrief(b = {}) {
  const o = isObj(b) ? b : {};
  return {
    name: String(o.name || '').trim(), service: String(o.service || ''), goal: CAMPAIGN_GOALS.some((g) => g[0] === o.goal) ? o.goal : 'enquiries',
    audience: tx(o.audience), message: tx(o.message), offer: tx(o.offer),
    start: dayOk(o.start) ? o.start : '', end: dayOk(o.end) ? o.end : '',
    cta: CAMPAIGN_CTAS.some((c) => c[0] === o.cta) ? o.cta : 'form',
    pieces: Array.isArray(o.pieces) ? o.pieces.filter((p) => CAMPAIGN_PIECES.some((x) => x[0] === p)) : CAMPAIGN_PIECES.map((p) => p[0]),
    platforms: Array.isArray(o.platforms) ? o.platforms.filter((p) => PLATFORMS.some((x) => x[0] === p)) : PLATFORMS.map((p) => p[0]),
  };
}

/** What still has to be filled in before the campaign can be made (plain words). */
export function briefIssues(cfg, b) {
  const out = [];
  if (!b.name) out.push('a name for the campaign');
  if (!b.service || !(cfg.categories || []).some((c) => c && c.id === b.service)) out.push('the service it is about');
  if (!has(b.message)) out.push('the main message');
  if (!b.pieces.length) out.push('at least one thing to make');
  if (b.end && b.start && b.end < b.start) out.push('an end date after the start date');
  return out;
}

/** The button action for the brief's call to action. */
export function ctaAction(cfg, b, pageId) {
  const a = { type: 'none', target: '' };
  if (b.cta === 'page') { const c = (cfg.categories || []).find((x) => x && x.id === b.service); return { type: 'page', target: (c && c.page) || pageId || '' }; }
  if (b.cta === 'form') { const place = formPlaces(cfg)[0]; if (place) return applyQuick(a, 'form', place); return { type: 'modal', target: 'md-quote' }; }
  return applyQuick(a, b.cta);
}
const CTA_WORDS = { form: { en: 'Request a quote', ar: 'اطلب عرض سعر' }, whatsapp: { en: 'Chat on WhatsApp', ar: 'تواصل عبر واتساب' }, call: { en: 'Call us', ar: 'اتصل بنا' }, page: { en: 'See the service', ar: 'عرض الخدمة' } };

/** The words of a campaign for captions and slides, in the social.js source shape. */
export function campaignSource(cfg, b, camp) {
  const c = (cfg.categories || []).find((x) => x && x.id === b.service) || {};
  const kids = (cfg.categories || []).filter((x) => x && x.parent === c.id && !x.off);
  return {
    key: 'campaign:' + (camp ? camp.id : ''), type: 'campaign', group: 'Campaigns', topic: 'services', label: b.name,
    title: has(b.message) ? clone(b.message) : tx(c.label),
    summary: has(b.offer) ? clone(b.offer) : tx(c.text),
    points: kids.slice(0, 6).map((k) => tx(k.label)),
    slides: kids.slice(0, 8).map((k) => ({ title: tx(k.label), text: tx(k.text) })),
    image: c.cover || '', link: camp && camp.page ? camp.page : c.page || '', cats: [c.id].filter(Boolean), draft: false,
  };
}

/**
 * Makes the drafts. Changes cfg (adds the page, the post and the campaign) and returns
 * { campaign, entries } where entries are the social plan entries to add (Social.data.entries).
 * @param {{ uid: (p: string) => string, today?: string, social?: object }} o  social = Social.data (for captions)
 */
export function makeCampaign(cfg, brief, { uid, today = isoDay(new Date()), social = null } = {}) {
  const b = normalizeBrief(brief);
  const issues = briefIssues(cfg, b);
  if (issues.length) return { campaign: null, entries: [], issues };
  const c = cfg.categories.find((x) => x.id === b.service);
  const id = uid('cmp');
  const camp = { id, name: b.name, tag: freeTag(cfg, b.name || id), brief: clone(b), made: today, pieces: [] };
  const want = new Set(b.pieces);
  /* the landing page */
  if (want.has('page')) {
    const pg = pageFromCategory(cfg, c, uid, {});
    pg.id = 'go-' + pg.id; let n = 2; const base = pg.id; while ((cfg.pages || []).some((p) => p && p.id === pg.id)) pg.id = base + '-' + n++;
    pg.title = has(b.message) ? clone(b.message) : pg.title; pg.nav = false; pg.campaign = id;
    const banner = pg.sections[0]; if (banner) { banner.title = has(b.message) ? clone(b.message) : banner.title; if (has(b.offer)) banner.lede = clone(b.offer); }
    const label = CTA_WORDS[b.cta];
    pg.sections.splice(1, 0, { id: uid('s'), type: 'cta', title: has(b.offer) ? clone(b.offer) : clone(b.message), text: has(b.audience) ? clone(b.audience) : '', button: { label: clone(label), action: ctaAction(cfg, b, pg.id) }, size: 'l', style: 'site', align: 'start', in: 'rise', loop: 'none', delay: 0 });
    (cfg.pages = cfg.pages || []).push(pg);
    camp.page = pg.id; camp.pieces.push({ kind: 'page', ref: pg.id, status: 'draft' });
  }
  /* the news article */
  if (want.has('article')) {
    let n = 1; const posts = (cfg.posts = cfg.posts || []); while (posts.some((p) => p && p.slug === 'campaign-' + n)) n++;
    const words = (t) => [t.en, t.ar];
    const desc = tx(c.desc || c.text);
    const body = { en: [b.offer.en, desc.en].filter(Boolean).join('\n\n'), ar: [b.offer.ar, desc.ar].filter(Boolean).join('\n\n') };
    const post = { id: uid('p'), slug: 'campaign-' + n, kind: 'news', title: clone(b.message), date: b.start || today, category: '', tags: [b.name], author: plain(cfg.site && cfg.site.brand),
      cover: c.cover || '', excerpt: has(b.offer) ? clone(b.offer) : tx(c.text), body: body.ar ? body : body.en, published: false, publishAt: b.start && b.start > today ? b.start : '', hideAt: b.end || '', campaign: id };
    void words;
    posts.push(post);
    camp.pieces.push({ kind: 'article', ref: post.id, status: 'draft' });
  }
  /* social plan entries */
  const entries = [];
  const S = social && isObj(social.platforms) ? social : SOCIAL_DEFAULTS;
  const src = campaignSource(cfg, b, camp);
  const start = b.start || today;
  const cap = (plat, lang) => { try { return buildCaption(cfg, S, src, plat, lang).text; } catch { return lang === 'en' ? src.title.en : src.title.ar; } };
  const entry = (kind, plat, format, slides) => {
    const e = newEntry({ date: addDays(start, PIECE_DAYS[kind]), platform: plat, source: src.key, label: b.name + ' · ' + (kind === 'carousel' ? 'swipe pictures' : kind), topic: 'services', status: 'planned', en: cap(plat, 'en'), ar: cap(plat, 'ar'), image: src.image, format, slides });
    e.campaign = id; entries.push(e); return e;
  };
  if (want.has('posts')) b.platforms.forEach((p) => { const e = entry('posts', p, ''); camp.pieces.push({ kind: 'posts', ref: e.id, status: 'draft' }); });
  if (want.has('carousel') && b.platforms.length) {
    const p = b.platforms.includes('instagram') ? 'instagram' : b.platforms[0];
    const e = entry('carousel', p, 'square', src.slides.length ? src.slides.map((s) => ({ title: s.title, text: s.text })) : null);
    camp.pieces.push({ kind: 'carousel', ref: e.id, status: 'draft' });
  }
  if (want.has('video') && b.platforms.length) {
    const p = b.platforms.includes('instagram') ? 'instagram' : b.platforms[0];
    const e = entry('video', p, 'story'); e.note = 'Video: make it in Social → Video templates from ' + plain(c.label) + '.';
    camp.pieces.push({ kind: 'video', ref: e.id, status: 'draft' });
  }
  (cfg.campaigns = cfg.campaigns || []).push(camp);
  return { campaign: camp, entries, issues: [] };
}

/** The video of a campaign as a video in Social → Video templates: about its service, with the campaign's name. */
export function campaignVideo(cfg, camp) {
  const b = normalizeBrief(camp && camp.brief), p = newProject(cfg, { name: (camp && camp.name) || b.name });
  if ((cfg.categories || []).some((c) => c && c.id === b.service)) { p.scope = 'one'; p.one = b.service; fillSlides(cfg, p); }
  return p;
}
/** True when nothing has been written in the brief yet. */
export const briefEmpty = (b) => { const x = normalizeBrief(b); return !x.name && !x.service && !x.end && ![x.message, x.offer, x.audience].some(has); };

/** Keep one piece (it stays as made: the page out of the menu, the post unpublished, the social entry planned). */
export function keepPiece(camp, ref) { const p = camp && camp.pieces.find((x) => x.ref === ref); if (p) p.status = 'kept'; return !!p; }

/** Drop one piece: the page, post or social entry goes. Social entries are removed from the list passed in. */
export function dropPiece(cfg, camp, ref, entries = []) {
  const p = camp && camp.pieces.find((x) => x.ref === ref); if (!p) return false;
  if (p.kind === 'page') { cfg.pages = (cfg.pages || []).filter((x) => x.id !== ref); if (camp.page === ref) camp.page = ''; }
  else if (p.kind === 'article') cfg.posts = (cfg.posts || []).filter((x) => x.id !== ref);
  else { const i = entries.findIndex((e) => e && e.id === ref); if (i >= 0) entries.splice(i, 1); }
  camp.pieces = camp.pieces.filter((x) => x !== p);
  return true;
}
/** Drop the whole campaign and every piece still there. */
export function dropCampaign(cfg, id, entries = []) {
  const camp = (cfg.campaigns || []).find((x) => x.id === id); if (!camp) return false;
  [...camp.pieces].forEach((p) => dropPiece(cfg, camp, p.ref, entries));
  cfg.campaigns = cfg.campaigns.filter((x) => x.id !== id);
  return true;
}
/** Pieces that are still there (a piece deleted elsewhere is left out), with their status. */
export function livePieces(cfg, camp, entries = []) {
  return (camp && camp.pieces || []).filter((p) => p.kind === 'page' ? (cfg.pages || []).some((x) => x.id === p.ref)
    : p.kind === 'article' ? (cfg.posts || []).some((x) => x.id === p.ref) : entries.some((e) => e && e.id === p.ref));
}
/** "3 of 7 kept" style counts. */
export function campaignCounts(cfg, camp, entries = []) {
  const live = livePieces(cfg, camp, entries);
  return { all: live.length, kept: live.filter((p) => p.status === 'kept').length, draft: live.filter((p) => p.status !== 'kept').length };
}
