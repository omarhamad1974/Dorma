/* ================= REAL NAMES (rules) =================
   Pages, sections, pop-ups, carousels, flows and saved sections can't be made with a name that says nothing ("New page",
   "test", "asdf"), so nothing gets lost in the lists.
   - nameIssue(name): why a name isn't good enough, or '' when it is.
   - uniqueName, addressFrom, sectionSuggest: a good name to start from.
   - unnamedParts(cfg, types): older parts without a real name, each with a suggestion (Site check and the note at Publish).
   - renamePart, setAddress: put a name or a page address right, with every link to it.
   Asked in askname.js, listed in namespanel.js. No DOM. */
import { eachAction } from './relink';
import { isTest } from './testpage';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v) => String(v == null ? '' : v).trim();
/** The name in either language. */
export const words = (v) => (isObj(v) ? str(v.en) || str(v.ar) : str(v));

/* Words that name nothing by themselves. A name made only of these says nothing; "New arrivals" and "Paper samples" are fine. */
const EMPTY = new Set(('new my the a an of with and page pages section sections pop up ups popup modal flow flows carousel carousels slide slides saved template block item copy untitled unnamed '
  + 'name title default test tests testing tst tdst temp tmp trial try sample example demo dummy placeholder something whatever blah foo bar baz xxx abc aaa lorem ipsum none null undefined na '
  + 'جديد جديدة صفحة الصفحة قسم القسم نافذة منبثقة اسم الاسم عنوان بدون بلا تجربة تجريبي تجريبية اختبار نموذج مثال نسخة شريحة سلايدر من').split(/\s+/));
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'ضصثقفغعهخحجد', 'شسيبلاتنمكط'];
const mash = (w) => /^(.)\1{2,}$/.test(w) || (w.length >= 4 && ROWS.some((r) => r.includes(w) || [...r].reverse().join('').includes(w))) || (w.length >= 3 && /^[a-z]+$/.test(w) && !/[aeiouy]/.test(w));

/** Why a name can't be used, in plain words, or '' when it is good. */
export function nameIssue(name) {
  const t = words(name); if (!t) return 'Give it a name first.';
  const raw = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean), parts = raw.map((w) => w.toLowerCase()).filter((w) => !/^\p{N}+$/u.test(w));
  if (!parts.length || parts.join('').length < 2) return 'Use a word that says what it is.';
  /* capitals are short forms people use (CMYK, HTML): only small letters count as keys pressed at random */
  const says = parts.filter((w) => !EMPTY.has(w.replace(/\p{N}+$/u, '')) && !(mash(w) && !raw.some((x) => x.toLowerCase() === w && x === x.toUpperCase() && /[A-Z]/.test(x))));
  return says.length ? '' : '“' + t + '” doesn’t say what it is. Try something like “Digital Printing: photos”.';
}
export const goodName = (name) => !nameIssue(name);

/** The name, or the name with a number when it is taken. */
export function uniqueName(base, taken = []) {
  const low = new Set(taken.map((x) => words(x).toLowerCase())); let t = str(base), n = 2; if (!low.has(t.toLowerCase())) return t;
  while (low.has((t + ' ' + n).toLowerCase())) n++; return t + ' ' + n;
}
const RESERVED = ['admin', 'settings', 'sidebar', 'customize', 'upgrade', 'downloads', 'dish', 'client', 'post', 'for', 'drop'];
/** A page address made from its English name ("Paper guide" → "paper-guide"), free on this site. '' when there are no English letters. */
export function addressFrom(title, taken = []) {
  const en = isObj(title) ? str(title.en) : str(title);
  let t = en.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+|-+$/g, '').slice(0, 27).replace(/-+$/, '');
  if (t.length < 2) return ''; if (RESERVED.includes(t)) t += '-page';
  let id = t, n = 2; while (taken.includes(id) || RESERVED.includes(id)) id = t + '-' + n++; return id;
}
/** Is this address one the studio made by itself ("page-3")? */
export const plainAddress = (id) => /^(page|new-page|untitled)(-\d+)?$/.test(String(id || ''));

const short = (t) => str(t).replace(/\s*\(.*$/, '').split(':')[0].trim();
/** "Print & Production: photo grid" for a new section on a page or pop-up. */
export function sectionSuggest(host, label, list = []) {
  const at = host ? words(host.title) || words(host.name) : '', kind = short(label) || 'section';
  return uniqueName(at && !isTest(host) && goodName(at) ? at + ': ' + kind.charAt(0).toLowerCase() + kind.slice(1) : kind, list.map((s) => (s && s.name) || ''));
}
/** What a section is called in the studio's lists, without falling back to its type: '' when it has nothing of its own. */
const ownSectionName = (s) => words(s.name) || words(s.title) || words(s.eyebrow) || (s.slides && s.slides[0] ? words(s.slides[0].title) : '');

/**
 * Older parts without a real name: [{ key, kind, now, where, suggest, go, address? }]. kind = the word for it.
 * types = SECTION_TYPES. The Test page is left out: a trial needs no name.
 */
export function unnamedParts(cfg, types = {}) {
  const out = [], C = cfg || {};
  const add = (kind, key, now, suggest, go, where = '', more = {}) => out.push({ key: kind + ':' + key, kind, id: key, now: words(now), suggest, go, where, ...more });
  const lookIn = (host, panel, what) => { const list = Array.isArray(host.sections) ? host.sections : [];
    list.forEach((s) => { if (!isObj(s) || s.type === 'block' || !types[s.type]) return; const t = words(s.name) ? words(s.name) : ownSectionName(s); if (goodName(t)) return;
      add('section', s.id, t, sectionSuggest(host, types[s.type].label, list), { panel, sel: host.id, section: s.id }, what + ' “' + (words(host.title) || words(host.name) || host.id) + '”', { type: short(types[s.type].label) }); }); };
  const firstWords = (list) => ((list || []).map((s) => isObj(s) && (words(s.title) || (s.slides && s.slides[0] && words(s.slides[0].title)))).find((t) => t && goodName(t)) || '').slice(0, 48);
  (C.pages || []).filter((p) => isObj(p) && !isTest(p)).forEach((p) => {
    if (!goodName(p.title)) add('page', p.id, p.title, firstWords(p.sections), { panel: 'pages', sel: p.id });
    else if (plainAddress(p.id)) { const to = addressFrom(p.title, (C.pages || []).map((x) => x && x.id)); if (to) add('address', p.id, p.id, to, { panel: 'pages', sel: p.id }, 'Page “' + words(p.title) + '”'); }
    lookIn(p, 'pages', 'Page');
  });
  (C.modals || []).filter(isObj).forEach((m) => { if (!goodName(words(m.name) || m.title)) add('pop-up', m.id, words(m.name) || m.title, goodName(m.title) ? words(m.title) : firstWords(m.sections), { panel: 'modals', sel: m.id }); lookIn(m, 'modals', 'Pop-up'); });
  (C.flows || []).filter(isObj).forEach((f) => { if (!goodName(f.name)) add('flow', f.id, f.name, (f.items || []).map((x) => isObj(x) && words(x.label)).filter((t) => t && !/^(first|second|third)$/i.test(t)).slice(0, 3).join(', ').slice(0, 48), { panel: 'flows', sel: f.id }); });
  (C.blocks || []).filter((b) => isObj(b) && isObj(b.section)).forEach((b) => { if (!goodName(b.name)) add('saved section', b.id, b.name, firstWords([b.section]), { panel: 'blockLib', sel: b.id }); });
  (C.adCarousels || []).filter(isObj).forEach((a) => { if (!goodName(a.name)) add('carousel', a.id, a.name, firstWords([a]), { panel: 'carouselLib', sel: a.id }); });
  return out;
}

/** Keeps a page title's other language when a new name is typed. Arabic letters go to the Arabic side. */
export function titleWith(old, name) {
  const t = str(name), ar = /[\u0600-\u06ff]/.test(t) && !/[a-z]/i.test(t);
  const now = isObj(old) ? { en: str(old.en), ar: str(old.ar) } : { en: str(old), ar: '' }; // a side that said nothing goes too
  if (nameIssue(now.en)) now.en = ''; if (nameIssue(now.ar)) now.ar = '';
  return ar ? { ...now, ar: t } : { ...now, en: t };
}
/** Gives one row of unnamedParts its name. Returns true when it was found and the name is good. */
export function renamePart(cfg, row, name) {
  const t = str(name);
  if (row.kind === 'address') { const p = (cfg.pages || []).find((x) => x && x.id === row.id); return !!p && setAddress(cfg, p, t); }
  if (nameIssue(t)) return false;
  const find = (k, id) => (cfg[k] || []).find((x) => x && x.id === id);
  if (row.kind === 'page') { const p = find('pages', row.id); if (!p) return false; p.title = titleWith(p.title, t); return true; }
  if (row.kind === 'section') { const host = find(row.go.panel, row.go.sel), s = host && (host.sections || []).find((x) => x && x.id === row.id); if (!s) return false; s.name = t; return true; }
  const x = find({ 'pop-up': 'modals', flow: 'flows', 'saved section': 'blocks', carousel: 'adCarousels' }[row.kind], row.id); if (!x) return false; x.name = t; return true;
}

/* Settings that hold a page's address outside a button. */
const PAGE_KEYS = new Set(['homePage', 'parent', 'page', 'linkPage', 'newsPage']);
/** Gives a page another address and moves every link to it along. Returns false when the address can't be used. */
export function setAddress(cfg, page, to) {
  const from = page.id, id = str(to); if (id === from) return true;
  if (!/^[a-z][a-z0-9-]{1,30}$/.test(id) || RESERVED.includes(id) || (cfg.pages || []).some((p) => p && p !== page && p.id === id)) return false;
  page.id = id; eachAction(cfg, (a) => { if (a.type === 'page' && a.target === from) a.target = id; });
  const seen = new Set(); const walk = (v) => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
    if (!Array.isArray(v)) PAGE_KEYS.forEach((k) => { if (v[k] === from) v[k] = id; }); Object.values(v).forEach(walk); };
  walk(cfg);
  const seo = cfg.site && cfg.site.seo && cfg.site.seo.pages; if (isObj(seo) && seo[from] !== undefined) { seo[id] = seo[from]; delete seo[from]; }
  return true;
}
