/* ================= READY PAGES: standard pages made once, dressed by any style =================
   A recipe is a short list of parts. A part is either a style JOB ('@intro' = the page opening, '@contact' = the
   contact end), which becomes the part of the chosen style that does that job (stylekit.js JOBS / MATCHES), or an
   ordinary section template (blocks.js TEMPLATES), which looks right in every style. "The site's own look" ('') uses
   the ordinary hero and contact form instead.
   Nothing is invented: people, logos, quotes and files start as clearly marked empty places, and the pages start out
   of the menu. Pure: no DOM, so tests/readypages.test.ts can check every recipe in every style. */

const T2 = (en, ar) => ({ en, ar });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** The page groups shown in "Ready pages". */
export const READY_GROUPS = [['basics', 'Company basics'], ['trust', 'Trust pages'], ['content', 'Content pages']];

/**
 * @typedef {{ id: string, group: string, label: string, ar: string, say: string, fill?: string, intro: { eyebrow: any, title: any, text: any }, parts: (string | { t: string, set?: any })[] }} Recipe
 * fill = what the editor must add before the page is worth publishing (shown after the page is made).
 */
/** @type {Recipe[]} */
export const READY_PAGES = [
  { id: 'faq', group: 'basics', label: 'Questions and answers', ar: 'الأسئلة الشائعة', say: 'Questions in two columns with search, then a way to ask.',
    fill: 'Write the real questions and answers.',
    intro: { eyebrow: T2('Help', 'مساعدة'), title: T2('Questions and answers', 'الأسئلة الشائعة'), text: T2('The things clients ask us most. Not here? Ask us.', 'أكثر ما يسألنا عنه العملاء. لم تجد سؤالك؟ اسألنا.') },
    parts: ['@intro', 'faq-2col', '@contact'] },
  { id: 'thanks', group: 'basics', label: 'Thank you', ar: 'شكراً لك', say: 'Shown after a form: what happens next, WhatsApp, more to see.',
    intro: { eyebrow: T2('Thank you', 'شكراً لك'), title: T2('We have your message', 'وصلتنا رسالتك'), text: T2('Here is what happens next.', 'وهذا ما سيحدث بعد ذلك.') },
    parts: ['@intro', 'steps', 'cta-whatsapp', 'related-auto'] },
  { id: 'notfound', group: 'basics', label: 'Page not found', ar: 'الصفحة غير موجودة', say: 'A friendly page for a link that does not exist, with the main ways forward.',
    intro: { eyebrow: T2('404', '404'), title: T2('We could not find that page', 'لم نجد هذه الصفحة'), text: T2('The link may be old or mistyped. Here is where you can go.', 'ربما الرابط قديم أو به خطأ. هذه الأماكن التي يمكنك الذهاب إليها.') },
    parts: ['@intro', 'related-auto', 'cta-whatsapp'] },
  { id: 'team', group: 'trust', label: 'Team', ar: 'الفريق', say: 'The people behind the work: photo, name and role.',
    fill: 'Add the real people: photo, name and role. Only people who agree.',
    intro: { eyebrow: T2('Our team', 'فريقنا'), title: T2('The people behind the work', 'الأشخاص وراء العمل'), text: T2('[To be supplied by Dorma]', '[تُضاف من قِبل دورما]') },
    parts: ['@intro', 'team', '@contact'] },
  { id: 'clients', group: 'trust', label: 'Clients and partners', ar: 'العملاء والشركاء', say: 'A wall of logos. It fills itself from a Library category.',
    fill: 'Add only the logos you have permission to show, or give the wall a Library category.',
    intro: { eyebrow: T2('Trusted by', 'يثقون بنا'), title: T2('Our clients and partners', 'عملاؤنا وشركاؤنا'), text: T2('[To be supplied by Dorma]', '[تُضاف من قِبل دورما]') },
    parts: ['@intro', 'logo-wall', '@contact'] },
  { id: 'testimonials', group: 'trust', label: 'Testimonials', ar: 'آراء العملاء', say: 'What clients say, in their own words, with their name and company.',
    fill: 'Paste real words from real clients, with their permission.',
    intro: { eyebrow: T2('Testimonials', 'آراء العملاء'), title: T2('What our clients say', 'ماذا يقول عملاؤنا'), text: T2('[To be supplied by Dorma]', '[تُضاف من قِبل دورما]') },
    parts: ['@intro', 'quotes', '@contact'] },
  { id: 'work', group: 'content', label: 'Our work', ar: 'أعمالنا', say: 'Your photos with filters, from the Library.',
    intro: { eyebrow: T2('Our work', 'أعمالنا'), title: T2('Selected work', 'أعمال مختارة'), text: T2('A look at what we have made.', 'نظرة على ما صنعناه.') },
    parts: ['@intro', 'gallery-filter', '@contact'] },
  { id: 'how', group: 'content', label: 'How we work', ar: 'كيف نعمل', say: 'Numbered steps and what we need from the client.',
    fill: 'Check each step and add times only if you can keep them.',
    intro: { eyebrow: T2('Process', 'طريقة العمل'), title: T2('How we work', 'كيف نعمل'), text: T2('From your first message to the finished job.', 'من رسالتك الأولى إلى العمل النهائي.') },
    parts: ['@intro', 'steps-cards', { t: 'cards-3', set: { eyebrow: T2('For you to prepare', 'عليك تجهيزه'), title: T2('What we need from you', 'ما نحتاجه منك') } }, '@contact'] },
  { id: 'downloads', group: 'content', label: 'Downloads and catalogues', ar: 'التحميلات والكتالوجات', say: 'Cards for the catalogues and guides people can download.',
    fill: 'Upload each PDF to the Library, then give its card a button that opens it.',
    intro: { eyebrow: T2('Downloads', 'التحميلات'), title: T2('Catalogues and guides', 'الكتالوجات والأدلة'), text: T2('Take them with you.', 'خذها معك.') },
    parts: ['@intro', { t: 'cards-3', set: { eyebrow: T2('PDF', 'PDF'), title: T2('Catalogues and guides', 'الكتالوجات والأدلة') } }, '@contact'] },
];
export const readyById = (id) => READY_PAGES.find((r) => r.id === id) || null;

/** The part of each style that does each job. '' = the site's own look (ordinary hero and contact form). */
export const JOB_PART = {
  '': { intro: '@hero', contact: 'contact' },
  press: { intro: 'press-intro', contact: 'press-contact' },
  street: { intro: 'street-hero', contact: 'street-contact' },
  table: { intro: 'table-hero', contact: 'table-contact' },
  screen: { intro: 'screen-intro', contact: 'screen-contact' },
  show: { intro: 'show-intro', contact: 'show-contact' },
  wall: { intro: 'wall-intro', contact: 'wall-contact' },
  cover: { intro: 'cover-intro', contact: 'cover-contact' },
};
export const READY_STYLES = Object.keys(JOB_PART).filter(Boolean);

/** The template ids of a recipe in a style, in order ('@hero' stands for the ordinary hero). */
export function readyParts(recipeId, styleId = '') {
  const r = readyById(recipeId), jobs = JOB_PART[styleId || ''];
  if (!r || !jobs) return [];
  return r.parts.map((p) => {
    const raw = typeof p === 'string' ? p : p.t;
    const tid = raw[0] === '@' && raw !== '@hero' ? jobs[raw.slice(1)] : raw;
    return typeof p === 'string' ? tid : { t: tid, set: p.set };
  });
}

/** What a part with its own words changes: only the opening words and a few title fields, never a link or a picture. */
const SETTABLE = ['eyebrow', 'title', 'text', 'lede'];
const applyWords = (sec, words) => { Object.entries(words || {}).forEach(([k, v]) => { if (SETTABLE.includes(k) && v !== undefined) sec[k] = isObj(v) ? { ...v } : v; }); return sec; };

/**
 * Makes the page and puts it in cfg.pages. Returns it, or null for an unknown recipe.
 * H = { make(tid) → a fresh section, hero(words) → the ordinary hero, pageId(cfg, title) → a free address }.
 * The page starts out of the menu (like every new page) and remembers where it came from in page.ready.
 * @param {any} cfg @param {string} recipeId @param {string} styleId
 * @param {{ make: (tid: string) => any, hero: (words: any) => any, pageId: (cfg: any, title: any) => string }} H
 */
export function buildReadyPage(cfg, recipeId, styleId, H) {
  const r = readyById(recipeId); if (!r || (styleId && !JOB_PART[styleId])) return null;
  const page = { id: H.pageId(cfg, T2(r.label, r.ar)), title: T2(r.label, r.ar), nav: false, layout: 'cinematic', sections: [], ready: { id: r.id, ...(styleId ? { style: styleId } : {}) } };
  readyParts(r.id, styleId).forEach((p) => {
    const tid = typeof p === 'string' ? p : p.t, set = typeof p === 'string' ? null : p.set;
    if (tid === '@hero') { page.sections.push(H.hero({ eyebrow: r.intro.eyebrow, title: r.intro.title, lede: r.intro.text })); return; }
    const s = H.make(tid); if (!s) return;
    if (tid === JOB_PART[styleId || ''].intro) applyWords(s, r.intro);
    if (set) applyWords(s, set);
    page.sections.push(s);
  });
  (cfg.pages = cfg.pages || []).push(page);
  return page;
}

/** The words a recipe leaves for the editor to fill, or '' when the page is ready to use as it is. */
export const readyToFill = (page) => { const r = isObj(page) && isObj(page.ready) ? readyById(page.ready.id) : null; return r && r.fill ? r.fill : ''; };
