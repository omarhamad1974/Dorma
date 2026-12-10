/* ================= AI GLOSSARY =================
   Dorma's approved wording (Studio → Content → AI glossary): service names, brand names, trade terms,
   words to avoid, closing lines and tone notes. Shared by:
   - the edge function, which writes the rules into every Gemini request (glossaryPrompt), and
   - the studio, which picks the entries that matter for a request (glossaryForRequest) and checks
     what comes back (checkGlossary): it fixes what it safely can and lists the rest for the editor.
   Pure code (no Deno, no DOM, no network), so the vitest tests run it too. */

export type Lang = 'en' | 'ar';
/** exact = always this wording (EN ↔ AR pair); keep = never translate (stays in Latin letters in Arabic); avoid = never use */
export type TermKind = 'exact' | 'keep' | 'avoid';
export type CheckMode = 'fix' | 'flag' | 'off';

export interface Term {
  id: string;
  en: string;
  ar: string;
  kind: TermKind;
  group: string;
  /** other spellings seen in AI text: replaced by the approved wording (exact), or more forms to avoid (avoid) */
  alsoEn: string[];
  alsoAr: string[];
  /** avoid: what to write instead */
  insteadEn: string;
  insteadAr: string;
  note: string;
  on: boolean;
}
export interface Closing { id: string; en: string; ar: string; where: string; on: boolean }
export interface Glossary {
  enabled: boolean;
  check: CheckMode;
  terms: Term[];
  closings: Closing[];
  /** when to use the saved closing lines: fits = when the text needs an ending; always = end longer texts with one; never */
  closingUse: 'fits' | 'always' | 'never';
  tone: string;
}

export const KINDS: [TermKind, string, string][] = [
  ['exact', 'Always use this wording', 'The AI writes exactly this English and this Arabic, never its own version.'],
  ['keep', 'Never translate', 'Stays as written in Latin letters, in the Arabic text too (brand names, product names, codes).'],
  ['avoid', 'Never use', 'The AI must not use this word or phrase. Add what to write instead and it is swapped automatically.'],
];
export const GROUPS: [string, string][] = [
  ['service', 'Service name'],
  ['brand', 'Brand or company name'],
  ['print', 'Printing and finishing term'],
  ['product', 'Product or material'],
  ['general', 'General term'],
];
export const CLOSING_PLACES: [string, string][] = [
  ['any', 'Anywhere'],
  ['social', 'Social media posts'],
  ['article', 'Articles and news'],
  ['offer', 'Offers and presentations'],
  ['email', 'Messages and emails'],
];
export const CLOSING_USES: [Glossary['closingUse'], string][] = [
  ['fits', 'Only when the text needs an ending'],
  ['always', 'End every longer text with one'],
  ['never', 'Never add a closing line'],
];

export const LIMITS = { terms: 400, closings: 40, field: 200, note: 300, tone: 2000, also: 8, promptChars: 9000 };

const str = (v: unknown, n: number): string => (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');
const list = (v: unknown): string[] => {
  const a = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,،;\n]/) : [];
  const out: string[] = [];
  a.forEach((x) => { const s = str(x, LIMITS.field); if (s && !out.includes(s) && out.length < LIMITS.also) out.push(s); });
  return out;
};
let seq = 0;
const newId = (p: string) => p + Date.now().toString(36) + (seq++).toString(36);

export function cleanTerm(t: unknown): Term | null {
  const o = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
  const kind: TermKind = o.kind === 'keep' || o.kind === 'avoid' ? o.kind : 'exact';
  const term: Term = {
    id: str(o.id, 40) || newId('g-'),
    en: str(o.en, LIMITS.field), ar: str(o.ar, LIMITS.field), kind,
    group: GROUPS.some((g) => g[0] === o.group) ? String(o.group) : 'general',
    alsoEn: list(o.alsoEn), alsoAr: list(o.alsoAr),
    insteadEn: str(o.insteadEn, LIMITS.field), insteadAr: str(o.insteadAr, LIMITS.field),
    note: str(o.note, LIMITS.note), on: o.on !== false,
  };
  if (kind === 'keep') term.ar = '';
  if (!term.en && !term.ar && !term.alsoEn.length && !term.alsoAr.length) return null;
  if (kind === 'keep' && !term.en) return null;
  return term;
}
export function cleanClosing(c: unknown): Closing | null {
  const o = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
  const out: Closing = {
    id: str(o.id, 40) || newId('c-'), en: str(o.en, 400), ar: str(o.ar, 400),
    where: CLOSING_PLACES.some((p) => p[0] === o.where) ? String(o.where) : 'any', on: o.on !== false,
  };
  return out.en || out.ar ? out : null;
}

/** A clean glossary from anything (a saved config, an imported file, a request body). */
export function cleanGlossary(v: unknown): Glossary {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const terms: Term[] = [], closings: Closing[] = [];
  (Array.isArray(o.terms) ? o.terms : []).forEach((t) => { if (terms.length < LIMITS.terms) { const x = cleanTerm(t); if (x) terms.push(x); } });
  (Array.isArray(o.closings) ? o.closings : []).forEach((c) => { if (closings.length < LIMITS.closings) { const x = cleanClosing(c); if (x) closings.push(x); } });
  return {
    enabled: o.enabled !== false,
    check: o.check === 'flag' || o.check === 'off' ? o.check : 'fix',
    terms, closings,
    closingUse: o.closingUse === 'always' || o.closingUse === 'never' ? o.closingUse : 'fits',
    tone: typeof o.tone === 'string' ? o.tone.slice(0, LIMITS.tone).trim() : '',
  };
}

/* ---------- matching ---------- */
const AR_MARKS = '[\\u064B-\\u065F\\u0670\\u0640]*';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const isArabic = (s: string) => /[؀-ۿ]/.test(s);

/** A pattern for a word or phrase: any spacing, any case (English); alef/ya/ta marbuta forms and short vowels (Arabic). */
export function pattern(word: string): string {
  const w = word.trim();
  if (!isArabic(w)) return w.split(/\s+/).map(esc).join('\\s+');
  return [...w].map((ch) => {
    if (/\s/.test(ch)) return '\\s+';
    if (/[ً-ٰٟـ]/.test(ch)) return '';
    const cls = /[اأإآ]/.test(ch) ? '[اأإآ]' : /[يى]/.test(ch) ? '[يى]' : /[ةه]/.test(ch) ? '[ةه]' : esc(ch);
    return cls + AR_MARKS;
  }).join('').replace(/(\\s\+)+/g, '\\s+');
}
/** Finds a word as a whole word. Arabic may carry a joined و ف ب ل ك and "ال" in front (group 1 keeps it). */
export function finder(word: string): RegExp {
  const p = pattern(word);
  return isArabic(word)
    ? new RegExp(`(?<![\\p{L}\\p{N}])((?:[وف])?(?:[بلك])?${/^[اأإآ]ل/.test(word.trim()) ? '' : '(?:ال)?'})${p}(?![\\p{L}\\p{N}])`, 'gu')
    : new RegExp(`(?<![\\p{L}\\p{N}])()${p}(?![\\p{L}\\p{N}])`, 'giu');
}
export const has = (text: string, word: string): boolean => !!word.trim() && finder(word).test(text || '');

/* links, picture tokens and web addresses are never touched */
export function guarded(text: string): [number, number][] {
  const out: [number, number][] = [];
  const re = /\[\[[^\]]*\]\]|\]\([^)]*\)|https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|⟦\d+⟧/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
  return out;
}
/** English: keep the look of what was there (ALL CAPS stays, a capital first letter stays). */
export function sameCase(found: string, to: string): string {
  if (isArabic(to)) return to;
  if (found.length > 1 && found === found.toUpperCase() && /[A-Z]/.test(found)) return to.toUpperCase();
  if (/^[A-Z]/.test(found) && /^[a-z]/.test(to)) return to[0].toUpperCase() + to.slice(1);
  return to;
}
/** Replaces every whole-word match; returns the new text and how many were changed. */
export function swap(text: string, from: string, to: string, { keepCase = true } = {}): { text: string; n: number } {
  if (!from.trim()) return { text, n: 0 };
  const g = guarded(text);
  /* "Production" inside "Booth Production" (or an Arabic variant inside the approved name) is left alone */
  if (to.trim() && pattern(to).toLowerCase() !== pattern(from).toLowerCase()) {
    let m: RegExpExecArray | null; const re = finder(to);
    while ((m = re.exec(text))) { g.push([m.index, m.index + m[0].length]); if (!m[0].length) re.lastIndex++; }
  }
  let n = 0;
  const out = text.replace(finder(from), (m: string, pre: string, off: number) => {
    if (g.some(([a, b]) => off < b && off + m.length > a)) return m;
    const word = m.slice(pre.length);
    const next = keepCase ? sameCase(word, to) : to;
    if (word === next) return m;
    n++;
    return (/ال$/.test(pre) && /^ال/.test(next) ? pre.slice(0, -2) : pre) + next;
  });
  return { text: out, n };
}

/* ---------- which entries go with a request ---------- */
/** The entries that matter for this request, those mentioned in the text first, within the prompt size. */
export function glossaryForRequest(g: Glossary | null | undefined, haystack = ''): Glossary | null {
  if (!g || g.enabled === false) return null;
  const c = cleanGlossary(g);
  const on = c.terms.filter((t) => t.on);
  const words = (t: Term) => [t.en, t.ar, ...t.alsoEn, ...t.alsoAr].filter(Boolean);
  const hit = (t: Term) => words(t).some((w) => has(haystack, w));
  const score = (t: Term) => (hit(t) ? 0 : t.kind === 'avoid' ? 1 : t.group === 'service' || t.group === 'brand' ? 2 : 3);
  const sorted = on.map((t, i) => [t, i] as const).sort((a, b) => score(a[0]) - score(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const terms: Term[] = []; let size = 0;
  for (const t of sorted) {
    const n = JSON.stringify(t).length;
    if (size + n > LIMITS.promptChars) break;
    terms.push({ ...t, id: t.id.slice(0, 40) }); size += n;
  }
  const closings = c.closingUse === 'never' ? [] : c.closings.filter((x) => x.on);
  if (!terms.length && !closings.length && !c.tone) return null;
  return { ...c, terms, closings };
}

/* ---------- the rules for Gemini ---------- */
const q = (s: string) => `"${s}"`;
const groupName = (k: string) => (GROUPS.find((g) => g[0] === k) || GROUPS[4])[1].toLowerCase();
const placeName = (k: string) => (CLOSING_PLACES.find((p) => p[0] === k) || CLOSING_PLACES[0])[1].toLowerCase();

/** The GLOSSARY block of the system prompt ('' when there is nothing to say). */
export function glossaryPrompt(g: Glossary | null | undefined, langs: Lang[] = ['en', 'ar']): string {
  if (!g || g.enabled === false) return '';
  const en = langs.includes('en'), ar = langs.includes('ar');
  const lines: string[] = [];
  let size = 0;
  g.terms.filter((t) => t.on !== false).forEach((t) => {
    if (size > LIMITS.promptChars) return; // the studio sends the ones that matter first
    size += lines.length ? lines[lines.length - 1].length : 0;
    const note = t.note ? ` (${t.note})` : '';
    if (t.kind === 'exact') {
      const forms = [en && t.en ? `${q(t.en)} in English` : '', ar && t.ar ? `${q(t.ar)} in Arabic` : ''].filter(Boolean);
      if (!forms.length) return;
      const wrong = [...(en ? t.alsoEn : []), ...(ar ? t.alsoAr : [])];
      lines.push(`- ${groupName(t.group)}: always write ${forms.join(' and ')}, word for word${wrong.length ? `; never ${wrong.map(q).join(', ')}` : ''}.${note}`);
    } else if (t.kind === 'keep') {
      lines.push(`- ${groupName(t.group)}: ${q(t.en)} is never translated; write it exactly like this, in Latin letters, in the Arabic text too${t.alsoAr.length ? ` (not ${t.alsoAr.map(q).join(', ')})` : ''}.${note}`);
    } else {
      const words = [...(en ? [t.en, ...t.alsoEn] : []), ...(ar ? [t.ar, ...t.alsoAr] : [])].filter(Boolean);
      if (!words.length) return;
      const inst = [en && t.insteadEn ? q(t.insteadEn) : '', ar && t.insteadAr ? q(t.insteadAr) : ''].filter(Boolean);
      lines.push(`- never use ${words.map(q).join(', ')}${inst.length ? `; write ${inst.join(' / ')} instead` : ''}.${note}`);
    }
  });
  const out: string[] = [];
  if (lines.length) out.push('GLOSSARY (the editor\'s approved wording; it overrides every other rule, including the brand notes and the rules about names):', ...lines);
  const closings = g.closingUse === 'never' ? [] : g.closings.filter((c) => c.on !== false);
  if (g.closingUse === 'never') out.push('CLOSING LINES: do not add a closing line or sign-off.');
  else if (closings.length) {
    out.push((g.closingUse === 'always'
      ? 'CLOSING LINES: end every paragraph text, post or article (not titles, labels or buttons) with one of these closing lines, word for word. '
      : 'CLOSING LINES: when the text needs a closing line or sign-off (a post, an article, an offer, a message), use one of these, word for word. ') +
      'Never write a different closing line. Pick the one that suits where the text goes:');
    closings.forEach((c) => {
      const forms = [en && c.en ? `${q(c.en)}` : '', ar && c.ar ? `${q(c.ar)}` : ''].filter(Boolean);
      if (forms.length) out.push(`- ${forms.join(' / ')}${c.where !== 'any' ? ` (for ${placeName(c.where)})` : ''}`);
    });
  }
  if (g.tone) out.push('TONE AND WORDING NOTES from the editor:', g.tone);
  return out.join('\n');
}

/* ---------- checking what came back ---------- */
export interface GlossaryNote { lang: Lang; type: 'fixed' | 'check'; termId: string; message: string; from?: string; to?: string }
export interface GlossaryResult { text: Partial<Record<Lang, string>>; notes: GlossaryNote[] }

/**
 * Checks the AI's text against the glossary.
 * fix: swaps avoided words that have a replacement and other spellings of approved names; flag: lists them only.
 * Anything it can't fix safely (a missing Arabic name, an avoided word with no replacement) is listed to check.
 * @param out   the AI's text per language
 * @param src   the text it worked from (translate: the source language), for the "the English says…" checks
 */
export function checkGlossary(g: Glossary | null | undefined, out: Partial<Record<Lang, string>>, src: Partial<Record<Lang, string>> = {}, mode?: CheckMode): GlossaryResult {
  const text: Partial<Record<Lang, string>> = { ...out };
  const notes: GlossaryNote[] = [];
  if (!g || g.enabled === false) return { text, notes };
  const m = mode || g.check || 'fix';
  if (m === 'off') return { text, notes };
  const langs = (['en', 'ar'] as Lang[]).filter((l) => typeof text[l] === 'string' && text[l]!.trim());
  const other = (l: Lang): Lang => (l === 'en' ? 'ar' : 'en');
  const swapIn = (l: Lang, t: Term, from: string, to: string, why: string) => {
    const r = swap(text[l]!, from, to);
    if (!r.n) return;
    if (m === 'fix') text[l] = r.text;
    notes.push({ lang: l, type: m === 'fix' ? 'fixed' : 'check', termId: t.id, from, to, message: why });
  };

  g.terms.filter((t) => t.on !== false).forEach((t) => {
    langs.forEach((l) => {
      const word = l === 'en' ? t.en : t.ar, also = l === 'en' ? t.alsoEn : t.alsoAr;
      if (t.kind === 'avoid') {
        const instead = l === 'en' ? t.insteadEn : t.insteadAr;
        [word, ...also].filter(Boolean).forEach((w) => {
          if (instead) swapIn(l, t, w, instead, `“${w}” is on the never-use list: “${instead}” instead.`);
          else if (has(text[l]!, w)) notes.push({ lang: l, type: 'check', termId: t.id, from: w, message: `“${w}” is on the never-use list. Reword it.` });
        });
        return;
      }
      if (t.kind === 'keep') {
        if (l === 'ar') also.forEach((w) => swapIn('ar', t, w, t.en, `“${t.en}” is never translated.`));
        if (l === 'en' && t.en) swapIn('en', t, t.en, t.en, `“${t.en}” is written exactly like this.`);
        if (l === 'en') also.forEach((w) => swapIn('en', t, w, t.en, `“${t.en}” is written exactly like this.`));
        return;
      }
      if (!word) return;
      also.forEach((w) => swapIn(l, t, w, word, `Approved wording: “${word}”.`));
      if (l === 'en' && /\s/.test(word)) swapIn('en', t, word, word, `Approved wording: “${word}”.`); // same words, other capitals (names of two words or more)
    });

    /* the other language names it, this one doesn't: list it (rewriting a sentence is the editor's call) */
    if (t.kind === 'exact' || t.kind === 'keep') {
      langs.forEach((l) => {
        const o = other(l), want = t.kind === 'keep' ? t.en : (l === 'en' ? t.en : t.ar);
        const there = t.kind === 'keep' ? t.en : (o === 'en' ? t.en : t.ar);
        if (!want || !there) return;
        const named = has(text[o] || '', there) || has(src[o] || '', there) || (o === 'en' ? t.alsoEn : t.alsoAr).some((w) => has(text[o] || '', w) || has(src[o] || '', w));
        if (named && !has(text[l]!, want)) {
          const said = o === 'en' ? 'The English' : 'The Arabic';
          notes.push({ lang: l, type: 'check', termId: t.id, to: want,
            message: t.kind === 'keep' ? `${said} has “${there}”: keep it as “${t.en}” in Latin letters.` : `${said} says “${there}”: use “${want}” here.` });
        }
      });
    }
  });
  return { text, notes };
}

/** "2 fixed, 1 to check" */
export function notesSummary(notes: GlossaryNote[]): string {
  const f = notes.filter((n) => n.type === 'fixed').length, c = notes.length - f;
  return [f ? `${f} fixed` : '', c ? `${c} to check` : ''].filter(Boolean).join(', ') || 'All wording follows the glossary';
}

/* ---------- import and export (CSV opens in Excel and Google Sheets) ---------- */
export const CSV_HEAD = ['english', 'arabic', 'rule', 'group', 'other_english', 'other_arabic', 'instead_english', 'instead_arabic', 'note', 'on'];
const cell = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function toCsv(g: Glossary): string {
  const rows = [CSV_HEAD.join(',')];
  g.terms.forEach((t) => rows.push([t.en, t.ar, t.kind, t.group, t.alsoEn.join('; '), t.alsoAr.join('; '), t.insteadEn, t.insteadAr, t.note, t.on ? 'yes' : 'no'].map(cell).join(',')));
  g.closings.forEach((c) => rows.push([c.en, c.ar, 'closing', c.where, '', '', '', '', '', c.on ? 'yes' : 'no'].map(cell).join(',')));
  return '﻿' + rows.join('\r\n');
}

/** Reads CSV text into rows of cells (quotes, commas and line breaks inside quotes). */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^﻿/, ''), rows: string[][] = [];
  let row: string[] = [], cur = '', inQ = false;
  const sep = (s.split(/\r?\n/)[0] || '').split(';').length > (s.split(/\r?\n/)[0] || '').split(',').length ? ';' : ',';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQ) {
      if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === sep) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const RULE_WORDS: Record<string, TermKind | 'closing'> = {
  exact: 'exact', always: 'exact', approved: 'exact', 'always use': 'exact', 'always use this wording': 'exact',
  keep: 'keep', 'never translate': 'keep', 'do not translate': 'keep',
  avoid: 'avoid', never: 'avoid', 'never use': 'avoid', 'do not use': 'avoid',
  closing: 'closing', 'closing line': 'closing', signoff: 'closing', 'sign-off': 'closing',
};
/** A glossary from a CSV or JSON file. Returns an error message for a file it can't read. */
export function importGlossary(text: string, fileName = ''): { terms: Term[]; closings: Closing[]; tone?: string } | string {
  const t = String(text || '').trim();
  if (!t) return 'The file is empty.';
  if (/\.json$/i.test(fileName) || /^[{[]/.test(t)) {
    let j: unknown; try { j = JSON.parse(t); } catch { return 'That JSON file could not be read.'; }
    const src = Array.isArray(j) ? { terms: j } : (j as Record<string, unknown>);
    const g = cleanGlossary((src as Record<string, unknown>).glossary || src);
    if (!g.terms.length && !g.closings.length) return 'No glossary entries were found in that file.';
    return { terms: g.terms, closings: g.closings, tone: g.tone || undefined };
  }
  const rows = parseCsv(t);
  if (!rows.length) return 'No rows were found in that file.';
  const head = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const hasHead = head.includes('english') || head.includes('arabic') || head.includes('en') || head.includes('ar');
  const col = (name: string, alt: string, i: number) => { const a = head.indexOf(name), b = head.indexOf(alt); return hasHead ? (a >= 0 ? a : b) : i; };
  const C = {
    en: col('english', 'en', 0), ar: col('arabic', 'ar', 1), rule: col('rule', 'kind', 2), group: col('group', 'where', 3),
    alsoEn: col('other_english', 'also_en', 4), alsoAr: col('other_arabic', 'also_ar', 5), insteadEn: col('instead_english', 'instead_en', 6),
    insteadAr: col('instead_arabic', 'instead_ar', 7), note: col('note', 'notes', 8), on: col('on', 'active', 9),
  };
  const get = (r: string[], i: number) => (i >= 0 && i < r.length ? r[i].trim() : '');
  const terms: Term[] = [], closings: Closing[] = [];
  (hasHead ? rows.slice(1) : rows).forEach((r) => {
    const rule = RULE_WORDS[get(r, C.rule).toLowerCase()] || 'exact';
    const on = !/^(no|off|false|0)$/i.test(get(r, C.on));
    const groupRaw = get(r, C.group).toLowerCase();
    if (rule === 'closing') { const c = cleanClosing({ en: get(r, C.en), ar: get(r, C.ar), where: groupRaw, on }); if (c) closings.push(c); return; }
    const group = (GROUPS.find(([k, l]) => k === groupRaw || l.toLowerCase() === groupRaw) || [])[0] || 'general';
    const x = cleanTerm({ en: get(r, C.en), ar: get(r, C.ar), kind: rule, group, alsoEn: get(r, C.alsoEn), alsoAr: get(r, C.alsoAr),
      insteadEn: get(r, C.insteadEn), insteadAr: get(r, C.insteadAr), note: get(r, C.note), on });
    if (x) terms.push(x);
  });
  if (!terms.length && !closings.length) return 'No glossary entries were found in that file.';
  return { terms, closings };
}

const key = (t: { en: string; ar: string }) => (t.en || '').toLowerCase().replace(/\s+/g, ' ').trim() || 'ar:' + (t.ar || '').replace(/\s+/g, ' ').trim();
/** Adds imported entries: one with the same English (or Arabic) updates the old one, the rest are added. */
export function mergeGlossary(g: Glossary, add: { terms?: Term[]; closings?: Closing[] }): { glossary: Glossary; added: number; updated: number } {
  const terms = g.terms.map((t) => ({ ...t })), closings = g.closings.map((c) => ({ ...c }));
  let added = 0, updated = 0;
  (add.terms || []).forEach((t) => {
    const i = terms.findIndex((x) => key(x) === key(t));
    if (i >= 0) { terms[i] = { ...t, id: terms[i].id }; updated++; } else { terms.push(t); added++; }
  });
  (add.closings || []).forEach((c) => {
    const i = closings.findIndex((x) => key(x) === key(c));
    if (i >= 0) { closings[i] = { ...c, id: closings[i].id }; updated++; } else { closings.push(c); added++; }
  });
  return { glossary: { ...g, terms: terms.slice(0, LIMITS.terms), closings: closings.slice(0, LIMITS.closings) }, added, updated };
}

/** Search: words in either language, the other spellings or the note; and an optional group or rule. */
export function filterTerms(terms: Term[], qtext = '', group = '', kind = ''): Term[] {
  const words = String(qtext || '').toLowerCase().split(/\s+/).filter(Boolean);
  return terms.filter((t) => {
    if (group && t.group !== group) return false;
    if (kind && t.kind !== kind) return false;
    const hay = [t.en, t.ar, ...t.alsoEn, ...t.alsoAr, t.insteadEn, t.insteadAr, t.note].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** English and Arabic names already on the site: page titles and the services in Services sections. */
export function siteNamePairs(cfg: unknown): { en: string; ar: string; group: string }[] {
  type Tx = { en?: unknown; ar?: unknown };
  type Sec = { type?: string; groups?: { title?: unknown; items?: { title?: unknown }[] }[] };
  const c = (cfg && typeof cfg === 'object' ? cfg : {}) as { pages?: { id?: string; title?: unknown; sections?: Sec[] }[] };
  const out: { en: string; ar: string; group: string }[] = [];
  const add = (v: unknown) => {
    const t = v as Tx;
    if (t && typeof t === 'object' && String(t.en || '').trim() && String(t.ar || '').trim()) out.push({ en: String(t.en).trim(), ar: String(t.ar).trim(), group: 'service' });
  };
  (c.pages || []).forEach((p) => {
    if (!p || /^(home|news|page-\d+)$/.test(p.id || '')) return;
    add(p.title);
    (p.sections || []).forEach((s) => { if (s && s.type === 'services') (s.groups || []).forEach((g) => { add(g && g.title); ((g && g.items) || []).forEach((it) => add(it && it.title)); }); });
  });
  return out;
}

/** Names (EN + AR) that are not in the glossary yet: neither language matches an existing term. */
export function newCandidates(terms: Term[], pairs: { en: string; ar: string; group?: string }[]): { en: string; ar: string; group: string }[] {
  const n = (s: string) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const seen = new Set<string>();
  terms.forEach((t) => [t.en, t.ar, ...t.alsoEn, ...t.alsoAr].forEach((w) => { if (w) seen.add(n(w)); }));
  const out: { en: string; ar: string; group: string }[] = [];
  pairs.forEach((p) => {
    if (!p.en || !p.ar || seen.has(n(p.en)) || seen.has(n(p.ar))) return;
    seen.add(n(p.en)); seen.add(n(p.ar));
    out.push({ en: p.en.trim(), ar: p.ar.trim(), group: p.group || 'service' });
  });
  return out;
}

/* ---------- starting list: names already on Dorma's site (EN and AR as the site writes them) ---------- */
const S = (en: string, ar: string, group = 'service'): Term => ({ id: 'g-' + en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), en, ar, kind: 'exact', group, alsoEn: [], alsoAr: [], insteadEn: '', insteadAr: '', note: '', on: true });
export const SEED_TERMS: Term[] = [
  S('Dorma', 'دورما', 'brand'),
  S('Print & Production', 'الطباعة والإنتاج'),
  S('Creative & Design', 'الإبداع والتصميم'),
  S('Photography, Video & Music', 'التصوير والفيديو والموسيقى'),
  S('Digital Marketing & Social Media', 'التسويق الرقمي وإدارة التواصل الاجتماعي'),
  S('Websites & Mobile Apps', 'المواقع الإلكترونية وتطبيقات الهواتف'),
  S('Event & Activation Logistics', 'لوجستيات الفعاليات والتنشيط التسويقي'),
  S('Printing & Finishing', 'الطباعة والتقفيل'),
  S('Giveaways & Branded Merchandise', 'الهدايا والمنتجات الدعائية'),
  S('Packaging', 'التغليف'),
  S('Signage & Displays', 'اللافتات ووحدات العرض'),
  S('In-Store Branding', 'الهوية البصرية للمتاجر'),
  S('Booth Production', 'تصميم وتنفيذ أجنحة المعارض'),
  S('Custom Fabrication', 'التصنيع حسب الطلب'),
  S('Event & Activation Accessories', 'تجهيزات الفعاليات والتنشيط التسويقي'),
  S('Business Giveaways & Packages', 'الهدايا والباقات للشركات'),
  S('Personalized Gifts', 'الهدايا المخصصة للأفراد'),
];
export const glossaryDefaults = (): Glossary => ({
  enabled: true, check: 'fix', terms: SEED_TERMS.map((t) => ({ ...t, alsoEn: [], alsoAr: [] })), closings: [], closingUse: 'fits', tone: '',
});
