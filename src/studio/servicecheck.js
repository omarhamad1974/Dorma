/* ================= SERVICE TEXTS CHECK (pure, no DOM) =================
   Pages and content → Service texts: one list of every service in the services tree with, for each of its texts,
   whether it is written in English and in Arabic, and whether the site shows it anywhere.
   The texts of a service (all on its tree entry, cfg.categories):
     name (c.label), short name (c.short), short description (c.text, the line on its cards),
     longer description (c.desc), AI brief (c.ref.brief / briefAr, Writing help → Service facts for AI, never shown),
     sentences (c.lines, the sentence bank for tree carousels and videos).
   "Shown" is read from the site as visitors get it: the tree Services sections and carousels filled in, their automatic
   pop-ups added, and services that are Hidden for now taken out (servicesfill applyServicesTree, serviceoff applyServicesOff),
   so it agrees with the live site. Hidden sections are skipped. Tested in tests/servicecheck.test.ts. */
import { catDepth, isServiceCat, shownCategories } from './libcats';
import { applyServicesTree, picsOf } from './servicesfill';
import { applyServicesOff, offCategories } from './serviceoff';
import { ownLines, bankOf } from './sentencebank';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const plain = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim();
/** { en, ar } of any text box (a plain string counts as English). */
export function pairOf(v) {
  if (isObj(v)) return { en: plain(v.en), ar: plain(v.ar) };
  return { en: plain(typeof v === 'string' ? v : ''), ar: '' };
}
const hasAny = (v) => { const p = pairOf(v); return !!(p.en || p.ar); };

/** The texts checked, in the order they show. core: expected for every service; ai: never on the site. */
export const CHECK_FIELDS = [
  { key: 'name', label: 'Name', short: 'Name', core: true, hint: 'Its name on cards, slides, pop-ups and menus.' },
  { key: 'short', label: 'Short name', short: 'Short', core: false, hint: 'Optional. Shows only on cards of Services sections that have "Use short names" on.' },
  { key: 'text', label: 'Short description', short: 'Short desc.', core: true, hint: 'The line on its cards and group headings, and on tree carousel slides when it has no sentences.' },
  { key: 'desc', label: 'Longer description', short: 'Long desc.', core: true, hint: 'Shows in its automatic pop-up and in "Opens right here" panels (the short description shows there when this is empty).' },
  { key: 'brief', label: 'AI brief', short: 'AI brief', core: false, ai: true, hint: 'From Writing help → Service facts for AI. Never shown to visitors: the AI writes the texts above from it.' },
  { key: 'lines', label: 'Sentences', short: 'Sentences', core: false, hint: 'Optional. Short sentences for carousels that follow the tree and for video templates. A service with none borrows its group\'s.' },
];

/** What a service has written for one text: { en, ar, n? } (n = number of sentences). */
export function fieldText(c, key) {
  if (key === 'name') return pairOf(c.label || c.id);
  if (key === 'brief') { const r = isObj(c.ref) ? c.ref : {}; return { en: plain(r.brief), ar: plain(r.briefAr) }; }
  if (key === 'lines') {
    const l = ownLines(c), n = l.length;
    return { en: n && l.every((x) => pairOf(x.text).en) ? n + '' : '', ar: n && l.every((x) => pairOf(x.text).ar) ? n + '' : '', n };
  }
  return pairOf(c[key]);
}

/** 'full' | 'noAr' | 'noEn' | 'empty' for a text, given whether the site needs Arabic (and English). */
export function fieldState(t, { arabic = true, english = true } = {}) {
  const en = !!t.en, ar = !!t.ar;
  if ((!english || en) && (!arabic || ar)) return en || ar ? 'full' : 'empty';
  if (!en && !ar) return 'empty';
  return english && !en ? 'noEn' : 'noAr';
}

/* ---------- where each service shows ---------- */
const where = (host, sec) => {
  const t = host.kind === 'popup' ? (host.auto ? 'its pop-up' : 'Pop-up: ' + host.name) : 'Page: ' + host.name;
  const s = sec ? plain(pairOf(sec.title).en || pairOf(sec.eyebrow).en) : '';
  return s ? t + ' › ' + s : t;
};
const nameOfHost = (x) => plain(pairOf(x.title).en || pairOf(x.name).en || x.name || x.id) || x.id;

/**
 * Every place the site shows each service, read from the site as visitors get it.
 * Returns Map(catId → [{ kind: 'card'|'group'|'chip'|'slide'|'popup'|'page', where, host: { kind:'page'|'popup', id, auto }, sec, uses: [field keys] }]).
 */
export function servicePlaces(cfg) {
  const out = new Map();
  if (!isObj(cfg)) return out;
  const cats = new Map((cfg.categories || []).filter((c) => c && c.id).map((c) => [c.id, c]));
  const add = (id, p) => { if (!cats.has(id)) return; if (!out.has(id)) out.set(id, []); out.get(id).push(p); };
  const site = applyServicesOff(applyServicesTree(cfg));
  const off = offCategories(cfg);
  const has = (id, k) => hasAny((cats.get(id) || {})[k]);
  const sections = (list, host) => (Array.isArray(list) ? list : []).forEach((s) => {
    if (!isObj(s) || s.hidden) return;
    if (s.type === 'services' && Array.isArray(s.groups)) {
      const showText = s.showText !== false;
      s.groups.forEach((g) => {
        if (!isObj(g)) return;
        if (g._cat && (g.title || g.text)) add(g._cat, { kind: 'group', where: where(host, s), host, sec: s.id, uses: ['name', ...(showText ? ['text'] : [])] });
        (g.items || []).forEach((it) => {
          if (!isObj(it) || !it._cat) return;
          const id = it._cat, uses = [s.shortNames && has(id, 'short') ? 'short' : 'name'];
          if (showText) uses.push('text');
          if (it.line != null) uses.push(has(id, 'desc') ? 'desc' : 'text');
          add(id, { kind: 'card', where: where(host, s), host, sec: s.id, uses: [...new Set(uses)] });
          (it.kids || []).forEach((k) => { if (k && k._cat) add(k._cat, { kind: 'chip', where: where(host, s), host, sec: s.id, uses: ['name'] }); });
        });
      });
    }
    if (s.type === 'heroCarousel' && Array.isArray(s.slides)) s.slides.forEach((sl) => {
      if (!isObj(sl) || !sl._cat) return;
      const from = ['bank', 'short', 'none'].includes(s.lineFrom) ? s.lineFrom : 'bank';
      const uses = ['name'];
      if (from === 'bank' && bankOf(cfg, sl._cat).length) uses.push('lines');
      else if (from !== 'none') uses.push('text');
      add(sl._cat, { kind: 'slide', where: where(host, s), host, sec: s.id, uses });
    });
  });
  (site.pages || []).forEach((p) => { if (isObj(p)) sections(p.sections, { kind: 'page', id: p.id, name: nameOfHost(p) }); });
  (site.modals || []).forEach((m) => {
    if (!isObj(m)) return;
    const auto = /^_svc-/.test(m.id || '');
    const host = { kind: 'popup', id: m.id, name: nameOfHost(m), auto };
    if (auto) { const id = m.id.slice(5); add(id, { kind: 'popup', where: 'its pop-up', host, sec: '', uses: ['name', has(id, 'desc') ? 'desc' : 'text'] }); }
    sections(m.sections, host);
  });
  const pages = new Set((site.pages || []).map((p) => p && p.id));
  cats.forEach((c) => { if (c.page && pages.has(c.page) && !off.has(c.id)) { const p = (site.pages || []).find((x) => x && x.id === c.page);
    add(c.id, { kind: 'page', where: 'its own page: ' + nameOfHost(p), host: { kind: 'page', id: c.page, name: nameOfHost(p) }, sec: '', uses: ['name'] }); } });
  return out;
}

/**
 * The whole check: one row per service in tree order.
 * Row: { id, depth, en, ar, off, pics, places: [...], fields: { key: { en, ar, n?, state, shown: [where…] } },
 *        missingEn: [keys], missingAr: [keys], onSite }.
 * missingEn / missingAr list only the core texts (name, short and longer description), plus a short name the site uses.
 * opts: { arabic (the site has Arabic; default from cfg.site.languages) }
 */
export function serviceCheck(cfg, opts = {}) {
  const langs = (cfg && cfg.site && cfg.site.languages) || 'both';
  const arabic = opts.arabic != null ? !!opts.arabic : langs === 'both' || langs === 'ar';
  const english = langs !== 'ar';
  const places = servicePlaces(cfg), off = offCategories(cfg);
  return shownCategories(cfg, '', { all: true }).filter((c) => c && c.id && isServiceCat(cfg, c.id)).map((c) => {
    const pl = places.get(c.id) || [];
    const fields = {}, missingEn = [], missingAr = [];
    CHECK_FIELDS.forEach((f) => {
      const t = fieldText(c, f.key);
      const shown = [...new Set(pl.filter((p) => p.uses.includes(f.key)).map((p) => p.where))];
      const state = fieldState(t, { arabic: f.key === 'brief' ? false : arabic, english });
      fields[f.key] = { ...t, state, shown };
      const needed = f.core || (f.key === 'short' && pl.some((p) => p.uses.includes('short')));
      if (needed && english && !t.en) missingEn.push(f.key);
      if (needed && arabic && !t.ar) missingAr.push(f.key);
    });
    const nm = pairOf(c.label || c.id);
    return { id: c.id, depth: catDepth(cfg, c.id), en: nm.en || c.id, ar: nm.ar, off: off.has(c.id), pics: picsOf(cfg, c, 99).length,
      places: pl, fields, missingEn, missingAr, onSite: pl.length > 0 };
  });
}

/** Counts for the summary: { all, complete, missingEn, missingAr, notOnSite, off, noBrief }. */
export function checkCounts(rows) {
  const n = { all: rows.length, complete: 0, missingEn: 0, missingAr: 0, notOnSite: 0, off: 0, noBrief: 0 };
  rows.forEach((r) => {
    if (r.off) { n.off++; return; }
    if (!r.missingEn.length && !r.missingAr.length) n.complete++;
    if (r.missingEn.length) n.missingEn++;
    if (r.missingAr.length) n.missingAr++;
    if (!r.onSite) n.notOnSite++;
    if (!r.fields.brief.en && !r.fields.brief.ar) n.noBrief++;
  });
  return n;
}

export const CHECK_FILTERS = [
  ['all', 'Every service'], ['gaps', 'Something missing'], ['missingEn', 'English missing'], ['missingAr', 'Arabic missing'],
  ['notOnSite', 'Not on the site'], ['noBrief', 'No AI brief'], ['complete', 'Complete'], ['off', 'Hidden for now'],
];
/** Does a row pass a filter? Services hidden for now only show under "Every service" and "Hidden for now". */
export function passes(r, filter) {
  if (filter === 'off') return r.off;
  if (filter === 'all' || !filter) return true;
  if (r.off) return false;
  if (filter === 'gaps') return !!(r.missingEn.length || r.missingAr.length);
  if (filter === 'missingEn') return !!r.missingEn.length;
  if (filter === 'missingAr') return !!r.missingAr.length;
  if (filter === 'notOnSite') return !r.onSite;
  if (filter === 'noBrief') return !r.fields.brief.en && !r.fields.brief.ar;
  if (filter === 'complete') return !r.missingEn.length && !r.missingAr.length;
  return true;
}

/** Why a written text shows nowhere, in plain words (or '' when it shows, or isn't written). */
export function notShownWhy(r, key) {
  const f = r.fields[key];
  if (!f || f.shown.length || !(f.en || f.ar) || key === 'brief') return '';
  if (r.off) return 'The service is hidden for now.';
  if (!r.onSite) return 'The service isn\'t on the site yet: use Make from this, or add a Services section that follows the tree.';
  return {
    name: 'Its name shows wherever the service does.',
    short: 'Switch on "Use short names" in a Services section that shows it.',
    text: 'Its cards have "Show the text" off, or a longer description shows instead.',
    desc: 'Shows in its pop-up or an "Opens right here" panel; nothing opens the service that way now.',
    lines: 'Only carousels that follow the tree (taking words from the sentence bank) and video templates use them.',
  }[key] || '';
}

/**
 * What "Fill the gaps" would do for these rows: { write: [{ id, want }], translate: [{ id, key }] }.
 * write: English is missing (written with the AI from the service's reference, English and Arabic; want uses the
 *        Write every service parts: 'short' | 'brief' (short description) | 'desc' | 'nameAr').
 * translate: English is there, only Arabic is missing (translated, the English stays as it is).
 */
const WRITE_PART = { short: 'short', text: 'brief', desc: 'desc' };
export function gapPlan(rows) {
  const write = [], translate = [];
  rows.filter((r) => !r.off).forEach((r) => {
    const want = r.missingEn.filter((k) => WRITE_PART[k]).map((k) => WRITE_PART[k]);
    if (want.length) write.push({ id: r.id, want });
    r.missingAr.forEach((k) => {
      if (k === 'name' || (!r.missingEn.includes(k) && WRITE_PART[k])) translate.push({ id: r.id, key: k === 'name' ? 'label' : k });
    });
  });
  return { write, translate };
}

/** The check as a table (CSV, UTF-8, opens in Excel or Google Sheets): one row per service, English and Arabic of every text. */
export function checkCsv(cfg, rows) {
  const byId = new Map((cfg.categories || []).filter((c) => c && c.id).map((c) => [c.id, c]));
  const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const head = ['Level', 'Service', 'Service (Arabic)', 'Hidden for now', 'On the site', 'Where it shows', 'Missing English', 'Missing Arabic'];
  CHECK_FIELDS.filter((f) => f.key !== 'name').forEach((f) => { head.push(f.label + ' (EN)', f.label + ' (AR)'); });
  const LV = ['Company', 'Service group', 'Service', 'Type'];
  const lab = (k) => (CHECK_FIELDS.find((f) => f.key === k) || {}).label || k;
  const lines = [head.map(q).join(',')];
  rows.forEach((r) => {
    const c = byId.get(r.id) || {};
    const row = [LV[Math.min(3, r.depth)], '  '.repeat(r.depth) + r.en, r.ar, r.off ? 'yes' : '', r.onSite ? 'yes' : 'no',
      [...new Set(r.places.map((p) => p.where))].join('; '), r.missingEn.map(lab).join(', '), r.missingAr.map(lab).join(', ')];
    CHECK_FIELDS.filter((f) => f.key !== 'name').forEach((f) => {
      if (f.key === 'lines') { const l = ownLines(c); row.push(l.map((x) => pairOf(x.text).en).filter(Boolean).join(' | '), l.map((x) => pairOf(x.text).ar).filter(Boolean).join(' | ')); return; }
      const t = f.key === 'brief' ? fieldText(c, 'brief') : pairOf(c[f.key]); row.push(t.en, t.ar);
    });
    lines.push(row.map(q).join(','));
  });
  return '﻿' + lines.join('\r\n');
}
