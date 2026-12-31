/* ================= PORTFOLIO PDF · WHAT IT IS FOR (pure) =================
   A purpose picks which pages a PDF starts with; the template, language, client, words and photos stay as they are.
   startPdf() makes a new one, withPurpose() / withTrade() change one that exists (on a copy), changesOf() says in words what
   would change before anything does. copyFor() = a copy for another client, without what belonged to the first one.
   gapsOf() = what still has to be filled in, for the list beside the pages. Tested in tests/portfoliopurpose.test.ts. */
import { normalizePortfolio, newProfile, chosenServices, servicePool, pagesOf, unitsOf } from './portfolio';
import { tradeById, tradeNeeds } from './portfoliotrades';
import { childCategories } from './libcats';
import { isWhite, WHITE, companyWords, findCompany, leaks, photoMark } from './portfoliowhite';

const clone = (x) => JSON.parse(JSON.stringify(x));
const has = (v) => !!(v && typeof v === 'object' ? String(v.en || '').trim() || String(v.ar || '').trim() : String(v || '').trim());
const T = () => ({ en: '', ar: '' });
export const PURPOSES = [
  { id: 'intro', label: 'Quick introduction', say: 'Up to six pages for WhatsApp: cover, what you do, your best work, contact.' },
  { id: 'works', label: 'Selected works', say: 'Photos first: only the services that have photos of your work.' },
  { id: 'service', label: 'One service', say: 'One service, everything under it, and its photos.' },
  { id: 'presentation', label: 'Sales presentation', say: 'What the client asked for, what you suggest, how it goes from there.' },
  { id: 'full', label: 'Full portfolio', say: 'About you, contents and every main service.' },
  { id: 'profile', label: 'Company profile', say: 'What you do, your machines and how you work.' },
];
/** The purpose of a PDF; ones made before purposes existed are a full portfolio or a company profile. */
export const purposeOf = (p) => (PURPOSES.some((x) => x.id === p.purpose) ? p.purpose : p.kind === 'profile' ? 'profile' : 'full');
export const MOST_PAGES = 6; // Quick introduction

/** Services in the PDF with their number of photos, most first. */
const withPhotos = (cfg, p) => { const ids = chosenServices(cfg, p).map((c) => c.id);
  return ids.map((id, i) => ({ id, i, n: p.own['svc:' + id] && p.own['svc:' + id].media ? p.own['svc:' + id].media.length : servicePool(cfg, p, id, ids).length })).sort((a, b) => b.n - a.n || a.i - b.i); };
const svcHide = (list, keep) => list.filter((x) => !keep.includes(x.id)).map((x) => 'svc:' + x.id);
/** A copy of the PDF with the pages of a purpose. service = the one of "One service". */
export function withPurpose(cfg, was, id, { service = '' } = {}) {
  const p = normalizePortfolio(clone(was)), trade = !!tradeById(cfg, p.trade), list = () => withPhotos(cfg, p), extra = [...p.extra, ...p.cases];
  if (was.purpose === 'service' && id !== 'service') p.services = null; // back from one service to the main ones
  p.purpose = id; p.order = [];
  p.kind = id === 'profile' ? 'profile' : 'portfolio';
  const set = (parts, hide, more = {}) => Object.assign(p, { parts: trade && !parts.includes('trade') && id !== 'service' ? ['trade', ...parts] : parts, hide }, more);
  if (id === 'profile') { const d = newProfile(cfg, p.style); set(d.parts, [], { density: 'calm', perService: '3', services: p.services || d.services }); }
  else if (id === 'intro') { p.perService = '3'; const all = list(), best = all.filter((x) => x.n).slice(0, 3).map((x) => x.id);
    set(trade ? ['trade'] : ['company'], ['about', 'contents', 'clients', ...extra, ...svcHide(all, best)], { density: 'calm', clients: false }); }
  else if (id === 'works') { const all = list(), some = all.filter((x) => x.n).map((x) => x.id); set([], ['about', 'contents', ...(some.length ? svcHide(all, some) : [])], { density: 'calm', perService: '10', numbers: false }); }
  else if (id === 'service') { const one = service || (list()[0] || {}).id; const fam = one ? [one, ...childCategories(cfg, one).map((c) => c.id)] : [];
    set([], ['about', 'contents', ...extra], { services: fam, density: 'normal', perService: '10', clients: false }); }
  else if (id === 'presentation') set(['asked', 'workflow'], ['contents'], { density: 'calm', perService: '3' });
  else set([], [], { density: 'normal', perService: '6' });
  return p;
}
/** A copy made for a kind of business: its services, and the page of its needs. '' = none. */
export function withTrade(cfg, was, id) {
  const p = normalizePortfolio(clone(was)), t = tradeById(cfg, id);
  p.trade = t ? id : ''; p.parts = p.parts.filter((x) => x !== 'trade'); if (!t) return p;
  const ids = [...new Set(tradeNeeds(cfg, t).flatMap((n) => n.services.map((c) => c.id)))];
  if (ids.length) p.services = ids;
  p.parts.unshift('trade');
  return ['intro', 'works', 'presentation'].includes(p.purpose) ? withPurpose(cfg, p, p.purpose) : p;
}
/** A new PDF: purpose, kind of business, one service. */
export function startPdf(cfg, { purpose = 'full', trade = '', service = '', style = '', lang = 'en' } = {}) {
  const base = normalizePortfolio(purpose === 'profile' ? newProfile(cfg, style === 'agency' ? 'agency' : 'inks') : { style: style || 'cover' }); base.lang = lang;
  if (purpose === 'profile') base.purpose = 'profile';
  const t = purpose !== 'service' && trade ? withTrade(cfg, base, trade) : base;
  return purpose === 'profile' ? t : withPurpose(cfg, t, purpose, { service });
}
/** The parts and the number of pages before and after: { add: [names], gone: [names], from, to }. name(u) = a part in words. */
export function changesOf(cfg, before, after, client, name) {
  const on = (p) => new Map(unitsOf(cfg, p).filter((u) => !u.hidden).map((u) => [u.id, name(u, p)])), a = on(before), b = on(after);
  return { add: [...b].filter(([k]) => !a.has(k)).map((x) => x[1]), gone: [...a].filter(([k]) => !b.has(k)).map((x) => x[1]), from: pagesOf(cfg, before, client).length, to: pagesOf(cfg, after, client).length };
}

/* ---------- a copy for another client ---------- */
/** keep = { words, photos, pages, person }. Always left behind: the cover's words, what the client asked for, white label, and any text that names the first client. */
export function copyFor(raw, client, keep = {}) {
  const p = normalizePortfolio(clone(raw)), names = [client && client.name && client.name.en, client && client.name && client.name.ar].map((n) => String(n || '').trim()).filter((n) => n.length > 1);
  const k = { words: names.map((n) => n.toLowerCase()), nums: [] }, theirs = (v) => !!v && names.length > 0 && !!(findCompany(v.en, k) || findCompany(v.ar, k));
  p.name = ''; p.white = WHITE(); p.brand = theirs(p.brand) ? T() : p.brand;
  if (!keep.pages) { [...p.extra, ...p.cases].forEach((u) => { delete p.own[u]; }); p.extra = []; p.cases = []; }
  if (!keep.person) p.contact = { person: T(), phone: '', whatsapp: '', email: '', web: '' };
  if (theirs(p.contact.person)) p.contact.person = T();
  delete p.own.asked;
  Object.entries(p.own).forEach(([id, o]) => {
    const mine = p.extra.includes(id) || p.cases.includes(id), words = (keep.words || mine) && id !== 'cover';
    ['title', 'text'].forEach((x) => { if (!words || theirs(o[x])) o[x] = T(); });
    Object.keys(o.captions).forEach((m) => { if (!words || theirs(o.captions[m])) delete o.captions[m]; });
    if (o.items && (!words && !['printing', 'finishing'].includes(id) || o.items.some((i) => theirs(i.what) || theirs(i.title) || theirs(i.text)))) {
      if (words || ['printing', 'finishing'].includes(id)) o.items.forEach((i) => ['what', 'title', 'text'].forEach((x) => { if (theirs(i[x])) i[x] = T(); })); else delete o.items; }
    if (!keep.photos && !mine && !['printing', 'finishing'].includes(id)) delete o.media;
    if (!has(o.title) && !has(o.text) && !o.media && !o.items && !Object.keys(o.captions).length) delete p.own[id];
  });
  p.hide = p.hide.filter((x) => p.own[x] || !/^(x|case-)/.test(x));
  return p;
}

/* ---------- what is still open ---------- */
/** [{ page, text, stop }] ; stop = ask before saving. cfg = the site's own settings, placed = its photos (portfoliodoc.js), title = the file name. */
export function gapsOf(cfg, p, pages, placed, client, title = '') {
  const out = [], add = (text, page = 1, stop = false) => out.push({ text, page, stop }), last = pages.length || 1, asked = unitsOf(cfg, p).find((u) => u.id === 'asked');
  if (asked && !asked.hidden && !pages.some((x) => x.unit === 'asked')) add('“What you asked for” is empty, so it is left out. Write it under Pages.');
  if (p.parts.includes('trade') && !tradeById(cfg, p.trade)) add('The page for a kind of business is on, but none is picked, so it is left out.');
  const each = p.lang === 'both' ? pages.length / 2 : pages.length;
  if (p.purpose === 'intro' && each > MOST_PAGES) add('A quick introduction reads best with ' + MOST_PAGES + ' pages or fewer. This one has ' + each + '.');
  if (!isWhite(p)) return out;
  const w = p.white;
  if (!w.plain && !has(w.name)) add('White label: type the partner’s name, or tick “No name at all”.', 1, true);
  if (!pages.some((x) => x.kind === 'contact')) add('White label: no contact details yet, so there is no contact page.', last);
  const names = [client && client.name && client.name.en, client && client.name && client.name.ar, title].filter(Boolean);
  leaks(cfg, pages, names).forEach((x) => add('Page ' + x.page + ' still names your company (“' + x.word + '”). Change that text.', x.page, true));
  const caps = companyWords(cfg); placed.filter((q) => q.cap && findCompany(q.cap, caps)).forEach((q) => add('Page ' + q.page + ': a photo caption names your company.', q.page, true));
  const mark = photoMark(placed); if (mark && w.checked !== mark) add('White label: look at every photo for your sign, logo or vehicle, then tick “I checked the photos”.', 1, true);
  return out;
}
