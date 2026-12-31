/* ================= DEBUG MODE (pure) =================
   One switch (Pages and content → Site basics, and the ⋯ menu) that shows an editor, on the site itself, where each part
   comes from and what to fix: the name labels, the carousels' picture labels, and for every section a card with its
   content source, its pictures, the look settings somebody changed, and the Health check's findings.
   Kept in this browser only (localStorage), never saved with the site, never shown to visitors.
   The switch: debugswitch.js. This file is the pure part (tests/debugmode.test.ts); debugsite.js draws it.

   A section is read twice: `raw` as it is saved, `drawn` after the studio filled it (services tree, automatic pictures,
   only marked ones). What is in drawn and not in raw did not come from the editor's own hand. */
import { SECTION_TYPES } from './data';
import { expandBlocks } from './blocks';
import { applyServicesTree } from './servicesfill';
import { applyBankLines } from './sentencebank';
import { applySmart, pageCategory } from './smartfill';
import { holdUnmarked } from './markfill';
import { applyServicesOff } from './serviceoff';
import { savedParts, savedPanel } from './adcarousels';
import { pictureSource } from './piclabels';
import { settingSources } from './settingsource';
import { catChain, labelOf } from './libcats';
import { markOf } from './followservice';
import { runHealth } from './health';
import { collectLinks } from './connections';
import { studioSectionName, sectionGo, pageGo, modalGo } from './namelabels';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const P = (v) => (isObj(v) ? String(v.en || v.ar || '') : v == null ? '' : String(v)).trim();
const list = (v) => (Array.isArray(v) ? v : []);

/** The settings as the site draws them (site.js renderSite: the same steps, without languages and looks). */
export function filledSite(cfg) {
  const { cfg: held, held: swapped } = holdUnmarked(applySmart(applyBankLines(applyServicesTree(expandBlocks(cfg)))));
  return { cfg: applyServicesOff(held), swapped };
}

const catName = (cfg, id) => catChain(cfg, id).reverse().map((c) => labelOf(c) || c.id).join(' › ') || id;
const catGo = (cfg, id) => { const top = catChain(cfg, id).pop(); return top && top.kind === 'service' ? { panel: 'categories', service: id } : { panel: 'media' }; };
const hostList = (cfg, host) => (host.kind === 'modal' ? cfg.modals : cfg.pages);
const hostIn = (cfg, host) => list(hostList(cfg, host)).find((x) => x && x.id === host.id) || null;

/** Calls f(string, key, nearest service id) for every text value in a part, leaving hidden items and private keys out. */
function strings(v, f, key = '', cat = '') {
  if (typeof v === 'string') { f(v, key, cat); return; }
  if (Array.isArray(v)) { v.forEach((x) => strings(x, f, key, cat)); return; }
  if (!isObj(v) || (key && v.hidden === true)) return;
  const c = v._cat || cat;
  Object.entries(v).forEach(([k, x]) => { if (k !== 'fill' && k !== 'autoPics' && k[0] !== '_') strings(x, f, k, c); });
}
const idsIn = (part, media) => { const s = new Set(); strings(part, (v) => { if (media.has(v)) s.add(v); }); return s; };

/** Words for how a picture got there. */
export const HOW_WORDS = { hand: 'Chosen by hand', written: 'Filled in from the service', service: 'The service’s own picture', auto: 'Automatic, from its category', swap: 'Instead of your choice, which isn’t marked For the website' };

/** The pictures a section shows: [{ id, how, category, name, marked, go }]. */
export function pictureRows(cfg, raw, drawn, swapped = new Map()) {
  const media = new Map(list(cfg.media).filter((m) => m && m.id).map((m) => [m.id, m]));
  const own = raw ? idsIn(raw, media) : new Set(), wrote = new Set((raw && isObj(raw.fill) && list(raw.fill.s)) || []);
  const instead = new Set([...swapped.entries()].filter(([id]) => own.has(id)).flatMap(([, to]) => list(to)));
  const out = new Map();
  strings(drawn, (v, k, cat) => {
    if (!media.has(v) || out.has(v)) return;
    const how = own.has(v) ? (wrote.has(markOf(v)) ? 'written' : 'hand') : instead.has(v) ? 'swap' : cat ? 'service' : 'auto';
    out.set(v, { id: v, how, ...pictureSource(cfg, v), go: { panel: 'media', sel: v } });
  });
  return [...out.values()];
}

const SELF = { tree: 'Fills itself from the services tree', library: 'Fills itself from the Library', catalogue: 'Fills itself from a catalogue', news: 'Fills itself from News and articles' };
/** Where a section's words and items come from: [{ text, go? }]. */
export function contentRows(cfg, host, raw, drawn, saved) {
  const rows = [], page = host.kind === 'page' ? hostIn(cfg, host) : null;
  if (saved) rows.push({ text: (saved.carousel ? 'A carousel from My carousels: ' : 'A saved section, the same on every page that shows it: ') + (P(saved.name) || saved.id), go: { panel: savedPanel(saved.id), sel: saved.id } });
  if (!raw) { rows.push({ text: 'Made by the studio while the page is drawn. It is not saved on the page.' }); return rows; }
  const cat = raw.category || (host.kind === 'modal' ? (hostIn(cfg, host) || {}).category : page && pageCategory(cfg, page)) || '';
  const from = raw.source && SELF[raw.source];
  if (from) { const root = raw.category || list(raw.categories)[0] || ''; rows.push({ text: from + (root ? ': ' + catName(cfg, root) : ''), go: root ? catGo(cfg, root) : null }); }
  else if (raw.type === 'blog' || raw.type === 'newsSlider') rows.push({ text: SELF.news, go: { panel: 'blog' } });
  else if (isObj(raw.fill) && raw.fill.cat) rows.push({ text: 'Follows the service ' + catName(cfg, raw.fill.cat) + '. Words you changed yourself stay yours.', go: catGo(cfg, raw.fill.cat) });
  else rows.push({ text: saved ? 'Its words are typed in the saved section' : 'Its words are typed here' });
  if (cat && !(from && cat === raw.category) && !(isObj(raw.fill) && raw.fill.cat === cat)) rows.push({ text: (raw.category ? 'Category of this section: ' : host.kind === 'modal' ? 'Category of the pop-up: ' : 'Category of the page: ') + catName(cfg, cat) + '. Empty pictures are taken from it.', go: catGo(cfg, cat) });
  const kids = new Set(); (function walk(v) { if (Array.isArray(v)) v.forEach(walk); else if (isObj(v)) { if (v._cat) kids.add(v._cat); Object.values(v).forEach(walk); } })(drawn);
  if (kids.size) rows.push({ text: 'Services shown: ' + [...kids].slice(0, 8).map((id) => labelOf(list(cfg.categories).find((c) => c && c.id === id)) || id).join(', ') + (kids.size > 8 ? ' and ' + (kids.size - 8) + ' more' : ''), go: { panel: 'categories' } });
  return rows;
}

/** Hidden cards, slides and rows inside a section. */
export function hiddenItems(raw) {
  const out = [];
  Object.values(raw || {}).forEach((v) => { if (Array.isArray(v)) v.forEach((x, i) => { if (isObj(x) && x.hidden === true) out.push(P(x.title) || P(x.label) || P(x.name) || 'Number ' + (i + 1)); }); });
  return out;
}

const SKIP = new Set(['hidden', 'unused']);
/** The Health check's findings worth fixing (broken links, missing pictures, Arabic…). */
export const findings = (cfg) => runHealth(cfg).issues.filter((x) => x.level !== 'info' && !SKIP.has(x.check));

/**
 * Everything about one section.
 * @param {object} cfg the settings as saved (draft or live)
 * @param {{ kind:'page'|'modal', id:string }} host where it stands
 * @param {string} sid the section's id
 * @param {{ filled?: any, issues?: any[] }} [ready] filledSite(cfg) and findings(cfg), worked out once for a page
 */
export function sectionFacts(cfg, host, sid, { filled = filledSite(cfg), issues = findings(cfg) } = {}) {
  const owner = hostIn(cfg, host), placed = owner && list(owner.sections).find((s) => s && s.id === sid) || null;
  const fOwner = hostIn(filled.cfg, host), drawn = fOwner && list(fOwner.sections).find((s) => s && s.id === sid) || placed;
  const saved = placed && placed.type === 'block' ? savedParts(cfg).find((b) => b && b.id === placed.blockId) || null : null;
  const raw = saved ? saved.section : placed;
  const pictures = pictureRows(cfg, raw, drawn, filled.swapped);
  const media = new Map(list(cfg.media).filter((m) => m && m.id).map((m) => [m.id, m]));
  const pics = new Set([...pictures.map((p) => p.id), ...idsIn(raw, media)]), flows = new Set(); strings(raw, (v, k) => { if (k === 'flowId' && v) flows.add(v); });
  const mine = issues.filter((x) => { const g = x.go || {}; return (g.section && g.section === sid) || (saved && g.sel === saved.id) || (x.media && pics.has(x.media)) || (g.panel === 'flows' && flows.has(g.sel)); });
  const settings = raw ? settingSources(cfg, { sec: raw, host: owner ? { kind: host.kind, obj: owner } : undefined }).filter((r) => r.from !== 'designed') : [];
  const go = saved ? { panel: savedPanel(saved.id), sel: saved.id } : placed ? sectionGo(host, placed, cfg) : null;
  return { id: sid, name: placed ? studioSectionName(placed, SECTION_TYPES, savedParts(cfg)) : drawn ? studioSectionName(drawn, SECTION_TYPES, []) : sid,
    type: String(((SECTION_TYPES[(raw || drawn || {}).type]) || {}).label || '').replace(/\s*\(.*$/, ''), go, content: contentRows(cfg, host, raw, drawn, saved), pictures, settings, issues: mine, hidden: hiddenItems(raw) };
}

/**
 * Sections of a page that visitors don't see, and why: [{ id, name, why, go }].
 * @param {string[]} shown ids of the sections that are on the screen
 * @param {{ id:string, msg:string }[]} faults sections that failed while they were drawn
 */
export function notShown(cfg, host, shown, { filled = filledSite(cfg), faults = [], preview = false } = {}) {
  const owner = hostIn(cfg, host), fOwner = hostIn(filled.cfg, host); if (!owner) return [];
  const on = new Set(shown), after = new Set(list(fOwner && fOwner.sections).map((s) => s && s.id)), bad = new Map(faults.map((f) => [f.id, f.msg]));
  return list(owner.sections).filter((s) => s && !on.has(s.id)).map((s) => {
    const why = s.hidden ? 'Hidden in the studio' : s.previewOnly && !preview ? 'Shows in the studio’s previews only'
      : s.type === 'block' && !savedParts(cfg).some((b) => b && b.id === s.blockId) ? 'Its saved section no longer exists'
        : bad.has(s.id) ? 'Could not be drawn: ' + bad.get(s.id)
          : !after.has(s.id) ? 'Its service is Hidden for now' : 'It has nothing to show yet';
    return { id: s.id, name: studioSectionName(s, SECTION_TYPES, savedParts(cfg)), why, broken: !s.hidden && !s.previewOnly, go: sectionGo(host, s, cfg) };
  });
}

/** What opens a page or pop-up: [{ text, go }], the same place once. */
export function openedFrom(cfg, host) {
  const seen = new Set(), out = [], p = hostIn(cfg, host);
  if (host.kind === 'page' && p) { if ((cfg.site || {}).homePage === p.id) out.push({ text: 'It is the home page', go: { panel: 'site' } }); if (p.nav) out.push({ text: 'The menu', go: { panel: 'pages', sel: p.id } }); }
  collectLinks(cfg).forEach((l) => { if (l.type !== host.kind || l.target !== host.id || l.from.hidden) return; const text = l.from.where + (l.label && !l.from.where.endsWith(l.label) ? ' › ' + l.label : ''); if (!seen.has(text)) { seen.add(text); out.push({ text, go: l.from.go }); } });
  return out;
}

/** The page's or pop-up's own facts: its name, what opens it, findings that belong to no section. */
export function hostFacts(cfg, host, { filled = filledSite(cfg), issues = findings(cfg) } = {}) {
  const o = hostIn(cfg, host), auto = host.kind === 'modal' && /^_svc-/.test(host.id) ? host.id.slice(5) : '';
  const panel = host.kind === 'modal' ? 'modals' : 'pages';
  /* a pop-up's own pictures (its sections have their own cards) */
  const bare = (x) => (x ? { ...x, sections: [] } : x), drawn = hostIn(filled.cfg, host), pictures = host.kind === 'modal' && drawn ? pictureRows(cfg, bare(o), bare(drawn), filled.swapped) : [], pics = new Set(pictures.map((x) => x.id));
  return { name: o ? P(o.name) || P(o.title) || o.id : auto ? catName(cfg, auto) : host.id, go: o ? (host.kind === 'modal' ? modalGo(o.id) : pageGo(o)) : auto ? { panel: 'categories', service: auto } : null,
    made: auto ? 'Made by itself from the service. Its words and pictures are the service’s own.' : '', from: openedFrom(cfg, host), pictures,
    issues: issues.filter((x) => (x.media && pics.has(x.media)) || (x.go && x.go.panel === panel && x.go.sel === host.id && !x.go.section)),
    settings: o ? settingSources(cfg, { host: { kind: host.kind, obj: o } }).filter((r) => r.from === host.kind) : [] };
}
