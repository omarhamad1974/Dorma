/* ================= MAIN TEMPLATES (rules) =================
   The seven complete starts at the top of New page: Home, Service page, Service pop-up, About, Contact and quote, Offer or
   campaign, Project story. Each is a list of parts in order. A part is either a JOB ('@open', '@services'…), which becomes
   the part of the chosen look that does it (stylekit.js; '' = the site's own look), or a ready section (blocks.js) that
   looks right in every look. The parts take their words and pictures from the service chosen (followservice.js), as any
   section does, and go on following it. For the whole company, and for parts whose words are nobody's but the editor's (`own`:
   mission and values, the facts of a project), only the pictures are filled (givePictures).
   - siteLook(cfg): the look a new page starts in, the one of the home page.
   - buildMain(cfg, id, …): makes it and puts it in the settings given (a copy for the previews, the draft for real).
   Nothing is invented: facts only the company can give stay as [To be supplied…] or are left out. Pure: no DOM.
   Tested in tests/maintemplates.test.ts. */
import { KIT_TEMPLATES } from './openings';
import { STYLES } from './stylekit';
import { applyPageTheme } from './pagethemes';
import { followPage, onePicture } from './followservice';
import { isTest } from './testpage';

const T2 = (en, ar) => ({ en, ar });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const words = (v) => !!String(isObj(v) ? v.en || v.ar || '' : v || '').trim();
const copy = (v) => JSON.parse(JSON.stringify(v));

/** The part that does each job, look by look ('' = the site's own ordinary sections, in their modern design). */
const OWN = { open: '@hero:frame', intro: '@hero:split', services: 'services-cards', work: 'gallery-latest', cards: 'cards-overlay', detail: 'service-features', contact: 'contact' };
const PART = {
  press: { open: 'press-hero', services: 'press-fan', work: 'press-sheets', cards: 'press-cards', intro: 'press-intro', detail: 'press-follow', contact: 'press-contact' },
  street: { open: 'street-gate', services: 'street-list', work: 'street-road', cards: 'street-full', intro: 'street-hero', detail: 'street-panels', contact: 'street-contact' },
  table: { open: 'table-ask', services: 'table-doors', work: 'table-desk', cards: 'table-talk', intro: 'table-hero', detail: 'table-stack', contact: 'table-contact' },
};
/** The ready section (or '@hero:<design>') for a job in a look. */
export const jobPart = (job, look = '') => (!look ? OWN[job] : (PART[look] || {})[job] || look + '-' + job);

/**
 * needs: what the choice of a service means here ('service' = must have one, 'any' = may, 'no' = the page isn't about one).
 * say = one line under the name; name and ar = the suggested name; words = the opening's words, for pages not about one service;
 * own = parts that keep their ready words.
 */
export const MAIN_TEMPLATES = [
  { id: 'home', label: 'Home', kind: 'page', needs: 'any', name: 'Home', ar: 'الرئيسية', say: 'A big opening, your services, your work, how you work, news and contact.',
    parts: ['@open', 'about-statement', '@services', '@work', 'steps', 'news-cards', '@contact'] },
  { id: 'service', label: 'Service page', kind: 'page', needs: 'service', name: '', say: 'One service: what it is, what is in it, photos, steps, questions and a way to ask.',
    parts: ['@intro', 'service-detail', '@detail', 'gallery-latest', 'steps-print', 'faq-print', 'related-auto', '@contact'] },
  { id: 'popup', label: 'Service pop-up', kind: 'popup', needs: 'service', name: '', say: 'One service at a glance, over any page: picture, photos, steps, quote button.',
    parts: ['service-detail', 'gallery-latest', 'steps-print', 'cta-quote'] },
  { id: 'about', label: 'About', kind: 'page', needs: 'any', name: 'About us', ar: 'من نحن', say: 'Who you are, mission and values, your work, client logos and contact.',
    words: { eyebrow: T2('About us', 'من نحن'), title: T2('Who we are', 'من نحن'), text: T2('[One line about the company]', '[سطر واحد عن الشركة]') },
    own: ['@cards', 'giant-numbers'], parts: ['@intro', 'about-statement', '@cards', 'giant-numbers', '@work', 'logo-wall', '@contact'] },
  { id: 'contact', label: 'Contact and quote', kind: 'page', needs: 'no', name: 'Contact and quote', ar: 'تواصل معنا واطلب عرض سعر', say: 'Three quick ways to reach you, the project form, your branches and common questions.',
    words: { eyebrow: T2('Contact', 'تواصل معنا'), title: T2('Tell us what you need', 'أخبرنا بما تحتاجه'), text: T2('Send a request, chat on WhatsApp or call us.', 'أرسل طلبك أو راسلنا على واتساب أو اتصل بنا.') },
    parts: ['@intro', 'cta-three', 'brief-campaign', 'branches-cards', 'faq'] },
  { id: 'offer', label: 'Offer or campaign', kind: 'page', needs: 'any', name: 'Offer', ar: 'عرض', say: 'One offer: the headline, what is in it, how to get it and a WhatsApp button.',
    words: { eyebrow: T2('Limited offer', 'عرض محدود'), title: T2('[Your offer in a few words]', '[عرضك في كلمات قليلة]'), text: T2('[What people get, and until when]', '[ما يحصل عليه العميل وحتى متى]') },
    parts: ['@intro', 'cards-overlay', 'steps', 'gallery-latest', 'cta-whatsapp-offer'] },
  { id: 'project', label: 'Project story', kind: 'page', needs: 'any', name: 'Project story', ar: 'قصة مشروع', say: 'One job: the facts, the challenge, how it went, photos and the client’s words.',
    words: { eyebrow: T2('Project', 'مشروع'), title: T2('[Project name]', '[اسم المشروع]'), text: T2('[One line about the project]', '[سطر واحد عن المشروع]') },
    own: ['case-overview', 'case-story', 'steps-agency', 'case-gallery', 'case-quote', 'cta-similar'], parts: ['@intro', 'case-overview', 'case-story', 'steps-agency', 'case-gallery', 'case-quote', 'cta-similar'] },
];
export const mainById = (id) => [...MAIN_TEMPLATES, ...KIT_TEMPLATES].find((t) => t.id === id) || null;

/** The look a new page starts in: the home page's site style, or '' for the ordinary sections. */
export function siteLook(cfg) {
  const pages = ((cfg && cfg.pages) || []).filter((p) => p && !isTest(p) && !p.spot), home = pages.find((p) => p.id === (cfg.site || {}).homePage) || pages[0] || {};
  return STYLES.some((s) => s.id === home.pageTheme) ? home.pageTheme : '';
}
/** Three looks to compare: the site's first, then the next ones in turn. */
export function looksFor(cfg, round = 0) {
  const own = siteLook(cfg), all = ['', ...STYLES.map((s) => s.id)].filter((x) => x !== own), n = all.length;
  return [own, all[(round * 2) % n], all[(round * 2 + 1) % n]];
}
export const lookName = (id) => { const s = STYLES.find((x) => x.id === id); return s ? s.label : 'Ordinary sections, modern design'; };

/** The ready sections of a template in a look. Branches only when the site has some. */
export function mainParts(cfg, id, look = '') {
  const t = mainById(id); if (!t) return [];
  const branches = ((cfg && cfg.branches) || []).some((b) => b && !b.hidden);
  return t.parts.filter((p) => p !== 'branches-cards' || branches).map((p) => (p[0] === '@' ? { job: p.slice(1), tid: jobPart(p.slice(1), look) } : { job: '', tid: p }));
}

/** Pictures only: every empty place takes one of the service's pictures, each picture once. The words stay. */
const ONE_PIC = new Set(['hero', 'imageText', 'bigType']), CARD_PICS = new Set(['cards']);
export function givePictures(cfg, sections, cat) {
  const used = [], next = () => { const id = onePicture(cfg, cat, used).id; if (id) used.push(id); return id; };
  sections.forEach((s) => {
    if (s.type === 'gallery') { s.source = 'library'; if (!(s.categories || []).length) s.categories = [cat]; return; }
    if (ONE_PIC.has(s.type) && !s.media) s.media = next();
    if (CARD_PICS.has(s.type)) (s.items || []).forEach((it) => { if (it && !it.media && !it.icon) it.media = next(); });
  });
}
/**
 * Makes the page or pop-up in cfg. H = { uid, make(tid) → a fresh section, hero() → the ordinary hero }.
 * @param {any} cfg @param {string} id
 * @param {{ look?: string, cat?: string, pics?: string, title: any, address: string }} o cat = the service it is about; pics = only its pictures (the whole company); title = { en, ar }; address = a free page or pop-up id
 */
export function buildMain(cfg, id, o, H) {
  const t = mainById(id); if (!t) return null;
  const c = ((cfg && cfg.categories) || []).find((x) => x && x.id === o.cat && t.needs !== 'no') || null, look = t.kind === 'popup' ? '' : o.look || '', title = isObj(o.title) ? copy(o.title) : T2(String(o.title || ''), '');
  const mine = []; // parts that keep their ready words
  /* in a site style that part lists the services inside this one: with none inside it would list the whole company */
  const inside = !!c && cfg.categories.some((x) => x && x.parent === c.id && !x.off);
  const sections = mainParts(cfg, id, look).filter((p) => !(look && c && p.job === 'detail' && !inside)).map(({ job, tid }) => {
    const s = tid.startsWith('@hero') ? { ...H.hero(), fresh: tid.split(':')[1], ...(job === 'open' ? { height: 'full' } : {}) } : H.make(tid); if (!s) return null;
    if (job === 'intro' && t.words) { const w = copy(t.words); s.eyebrow = w.eyebrow; s.title = w.title; if ('lede' in s) s.lede = w.text; else s.text = w.text; }
    if ((t.own || []).includes(job ? '@' + job : tid)) mine.push(s);
    if (job === 'contact') s.anchor = s.anchor || 'contact';
    return s;
  }).filter(Boolean);
  /* the service gives the words and pictures; on pages with words of their own it gives only pictures to the opening */
  const keep = t.words && sections[0] ? { eyebrow: sections[0].eyebrow, title: sections[0].title, ...('lede' in sections[0] ? { lede: sections[0].lede } : { text: sections[0].text }) } : null;
  const follows = (host, list) => { // photos keep their own heading, so the service's name isn't said again and again
    const heads = list.filter((s) => s.type === 'gallery').map((s) => [s, { eyebrow: s.eyebrow, title: s.title, text: s.text }]);
    followPage(cfg, host, c.id, { only: list }); heads.forEach(([s, w]) => Object.assign(s, w));
  };
  if (t.kind === 'popup') {
    sections[0].anchor = 'start';
    const m = { id: o.address, name: title.en || title.ar, type: 5, kicker: '', title, text: '', media: [], caption: [], flowId: '', more: { label: '', action: { type: 'none', target: '' } }, sections, made: { from: id } };
    if (c) { m.category = c.id; follows(m, sections); }
    (cfg.modals = cfg.modals || []).push(m); return m;
  }
  const page = { id: o.address, title, nav: false, layout: 'cinematic', sections, made: { from: id } };
  const follow = c ? sections.filter((s) => !mine.includes(s)) : [], pics = c ? c.id : o.pics || '';
  if (c) { page.category = c.id; follows(page, follow); follow.forEach((s) => { if (s.type === 'about' && words(c.text)) s.text = copy(c.text); }); } // a giant sentence wants the short text
  if (pics) givePictures(cfg, sections.filter((s) => !follow.includes(s)), pics);
  if (keep) Object.assign(sections[0], keep);
  if (look) applyPageTheme(page, look);
  (cfg.pages = cfg.pages || []).push(page); return page;
}
/** The title in both languages for the name typed: the service's own, or the template's, when it was left as suggested. */
export function titleFor(cfg, id, cat, name) {
  const t = mainById(id) || {}, c = ((cfg && cfg.categories) || []).find((x) => x && x.id === cat), l = c && c.label;
  if (isObj(l) && (l.en === name || l.ar === name)) return copy(l);
  if (t.name === name) return T2(t.name, t.ar || '');
  return /[\u0600-\u06ff]/.test(name) && !/[a-z]/i.test(name) ? T2('', name) : T2(name, '');
}
/** What is still to write on it: the [brackets] left. */
export const leftToWrite = (part) => (JSON.stringify(part || {}).match(/\[[A-Z][^\]"]{4,}\]/g) || []).length;
