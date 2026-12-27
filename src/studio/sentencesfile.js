/* ================= SHORT SENTENCES IN A FILE (pure) =================
   The sentence bank (c.lines, sentencebank.js) written outside the studio: a Markdown template with every service and
   Library folder that still has empty places, and the filled file read back in.
     ### Digital Printing | الطباعة الرقمية <!-- digital-printing -->
     1. EN: …
        AR: …
   The words between <!-- --> keep the entry tied to its service when a name changes; without them the name is used.
   Bringing a file in only adds: sentences already there stay, and an empty language of the same sentence is filled. */
import { foldText } from './searchtext.js';
import { shownCategories, isServiceCat, catChain, labelOf } from './libcats.js';
import { offCategories } from './serviceoff.js';
import { ownLines } from './sentencebank.js';

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const say = (v, l) => String((typeof v === 'string' ? (l === 'en' ? v : '') : isObj(v) ? v[l] : '') || '').trim();
const AR = /[\u0600-\u06FF]/g;
/** Folders that only store files: nothing to say about them. */
export const STORAGE = new Set(['unclassified', 'music', 'voiceover', '3d-models', '3d-objects', 'sample-type-a', 'sample-type-b']);
export const PLACES = 4;

/** What still needs sentences, in tree order: [{ c, service, have }]. Hidden services and storage folders are left out. */
export function missingLines(cfg) {
  const off = offCategories(cfg);
  return shownCategories(cfg, '', { all: true })
    .filter((c) => !off.has(c.id) && !STORAGE.has(c.id))
    .map((c) => ({ c, service: isServiceCat(cfg, c.id), have: ownLines(c) }))
    .filter((x) => !x.have.length || x.have.some((l) => !say(l.text, 'en') || !say(l.text, 'ar')));
}

/** The template to fill in. */
export function sentencesTemplate(cfg, places = PLACES) {
  const rows = missingLines(cfg), out = ['# Short sentences for carousels and videos', '',
    'Write after EN: and AR:. Three to five sentences for each is plenty, and one line each reads best on a slide.',
    'Leave what you don\'t need empty. To add more, copy a pair of lines. Leave the headings as they are.'];
  const part = (title, list, up) => {
    if (!list.length) return;
    out.push('', '## ' + title);
    list.forEach(({ c, have }) => {
      const above = up ? catChain(cfg, c.id).slice(1).map((x) => labelOf(x)).reverse().join(' › ') : '';
      out.push('', `### ${[labelOf(c), say(c.label, 'ar')].filter(Boolean).join(' | ')} <!-- ${c.id} -->`);
      if (above) out.push(`<!-- in ${above} -->`);
      out.push('');
      for (let i = 0; i < Math.max(places, have.length); i++) {
        const t = have[i] && have[i].text;
        out.push(`${i + 1}. EN: ${say(t, 'en')}`.trimEnd(), `   AR: ${say(t, 'ar')}`.trimEnd());
      }
    });
  };
  part('Services', rows.filter((r) => r.service), true);
  part('Library folders', rows.filter((r) => !r.service), false);
  return out.join('\n') + '\n';
}

/** The file as [{ id, en, ar, lines: [{ en, ar }] }]. Lines without EN: or AR: are read by their letters. */
export function readSentences(md) {
  const out = []; let cur = null, line = null;
  const put = (l, words) => {
    if (!words) { if (l === 'en') line = null; return; }
    if (!line || line[l]) { line = { en: '', ar: '' }; cur.lines.push(line); }
    line[l] = words;
  };
  for (const raw of String(md || '').replace(/\r\n?/g, '\n').split('\n')) {
    if (/^#\s/.test(raw)) { cur = null; continue; } // the file's own title and what is written under it
    const hm = raw.match(/^#{2,6}\s+(.*)$/);
    if (hm) {
      const id = (hm[1].match(/<!--\s*([\w-]+)\s*-->/) || [])[1] || '';
      const name = hm[1].replace(/<!--.*?-->/g, '').replace(/\s*#+\s*$/, '').trim(), [en, ...ar] = name.split(/\s+[|｜]\s+/);
      cur = { id, en: en.trim(), ar: ar.join(' | ').trim(), lines: [] }; line = null; out.push(cur); continue;
    }
    const t = raw.replace(/<!--.*?-->/g, '').replace(/^\s*(?:[-*+]\s+|\d+[.)]\s*)/, '').replace(/^\*\*(.*?)\*\*/, '$1').trim();
    if (!cur || !raw.trim()) continue;
    const m = t.match(/^(EN|English|AR|Arabic|العربية|عربي)\s*[:：]\s*(.*)$/i);
    if (m) put(/^e/i.test(m[1]) ? 'en' : 'ar', m[2].trim());
    else if (t) put((t.match(AR) || []).length > (t.match(/[a-z]/gi) || []).length ? 'ar' : 'en', t);
  }
  return out.filter((e) => e.lines.length);
}

/** Finds each entry's service or folder: by its mark, else by its English or Arabic name. [{ entry, id }] ('' = not found). */
export function matchSentences(cfg, entries) {
  const cats = (cfg.categories || []).filter(isObj), f = (s) => foldText(String(s || '')).trim();
  return entries.map((entry) => {
    const c = cats.find((x) => entry.id && x.id === entry.id)
      || cats.find((x) => entry.en && f(labelOf(x)) === f(entry.en)) || cats.find((x) => entry.ar && f(say(x.label, 'ar')) === f(entry.ar));
    return { entry, id: c ? c.id : '' };
  });
}

/** Puts the sentences in. uid() makes an id. Returns { added, filled, places, undo }. */
export function addSentences(cfg, matches, uid) {
  const before = new Map(); let added = 0, filled = 0;
  matches.forEach(({ entry, id }) => {
    const c = id && (cfg.categories || []).find((x) => isObj(x) && x.id === id); if (!c) return;
    const lines = (Array.isArray(c.lines) ? c.lines : []).map((l) => ({ ...l })), f = (s) => foldText(String(s || '')).trim(); let changed = false;
    entry.lines.forEach(({ en, ar }) => {
      const was = lines.find((l) => (en && f(say(l.text, 'en')) === f(en)) || (ar && f(say(l.text, 'ar')) === f(ar)));
      if (!was) { lines.push({ id: uid(), text: { en, ar } }); added++; changed = true; return; }
      const now = { en: say(was.text, 'en'), ar: say(was.text, 'ar') };
      if ((en && !now.en) || (ar && !now.ar)) { was.text = { en: now.en || en, ar: now.ar || ar }; filled++; changed = true; }
    });
    if (changed) { if (!before.has(c)) before.set(c, c.lines); c.lines = lines; }
  });
  return { added, filled, places: before.size, undo: () => before.forEach((l, c) => { if (l === undefined) delete c.lines; else c.lines = l; }) };
}
