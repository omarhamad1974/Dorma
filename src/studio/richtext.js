/* ================= RICH TEXT (plain helpers) =================
   Long text boxes in the studio can carry a little formatting, written as simple marks so the text stays readable,
   translatable and safe:
     **bold**   *highlight* (the site's existing accent words)   [words](https://link)
     "## " a title line   "### " a subtitle line   "- " bullet   "1. " numbered   "> " quote   empty line = new paragraph
   The site never takes HTML from the text: everything is escaped first and only these marks become markup.
   The large editor's buttons (Bold, Title, Bullets…) call the edit helpers at the bottom, which work on the text and
   the selection only, so tests/richtext.test.ts can check them without a browser. */

const str = (v) => (v == null ? '' : String(v));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => str(s).replace(/[&<>"']/g, (c) => ESC[c]);

const LINE_MARK = /^(#{2,3} |[-•] |\d{1,3}[.)] |> )/;
/** True when the text uses any formatting mark (plain text is shown exactly as before). */
export function isRich(text) {
  const s = str(text);
  return /\*\*[^*\n]+\*\*/.test(s) || /\[[^\]\n]+\]\(https:\/\/[^\s)]+\)/.test(s) || s.split('\n').some((l) => LINE_MARK.test(l.trim()));
}

/** One line of text as safe HTML: bold, highlight and https links. */
export function inlineRich(text) {
  return esc(text)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]\n]+)\]\((https:\/\/[^\s)"'<>]+)\)/g, (m, a, u) => `<a href="${u}" target="_blank" rel="noopener">${a}</a>`);
}

/**
 * The text as blocks: { type: 'p'|'title'|'sub'|'ul'|'ol'|'quote', lines: [string] }.
 * Lines of a list or quote that follow each other make one block; a title or subtitle line stands alone;
 * other lines make a paragraph until an empty line.
 */
export function richBlocks(text) {
  const out = [];
  let cur = null;
  const close = () => { if (cur && cur.lines.length) out.push(cur); cur = null; };
  str(text).replace(/\r/g, '').split('\n').forEach((raw) => {
    const l = raw.trim();
    if (!l) { close(); return; }
    let m;
    if ((m = /^(#{2,3}) (.+)$/.exec(l))) { close(); out.push({ type: m[1].length === 2 ? 'title' : 'sub', lines: [m[2]] }); return; }
    const kind = /^[-•] /.test(l) ? 'ul' : /^\d{1,3}[.)] /.test(l) ? 'ol' : /^> ?/.test(l) ? 'quote' : 'p';
    const body = kind === 'ul' ? l.slice(2) : kind === 'ol' ? l.replace(/^\d{1,3}[.)] /, '') : kind === 'quote' ? l.replace(/^> ?/, '') : l;
    if (!cur || cur.type !== kind) { close(); cur = { type: kind, lines: [] }; }
    cur.lines.push(body);
  });
  close();
  return out;
}

/** The whole text as safe HTML (used by the editor's preview, and by tests). */
export function richHtml(text) {
  return richBlocks(text).map((b) => {
    if (b.type === 'title') return `<h3 class="rt-title">${inlineRich(b.lines[0])}</h3>`;
    if (b.type === 'sub') return `<h4 class="rt-sub">${inlineRich(b.lines[0])}</h4>`;
    if (b.type === 'ul' || b.type === 'ol') return `<${b.type}>${b.lines.map((l) => `<li>${inlineRich(l)}</li>`).join('')}</${b.type}>`;
    if (b.type === 'quote') return `<blockquote>${b.lines.map(inlineRich).join('<br>')}</blockquote>`;
    return `<p>${b.lines.map(inlineRich).join('<br>')}</p>`;
  }).join('');
}

/** The text without marks, as a visitor reads it (for counts, summaries and searches). */
export function richPlain(text) {
  return richBlocks(text).map((b) => b.lines.map((l) => l.replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/\*([^*\n]+)\*/g, '$1').replace(/\[([^\]\n]+)\]\([^)]*\)/g, '$1')).join('\n')).join('\n\n');
}

/* ---------- editing (the large editor's buttons) ----------
   Each takes the text and the selection (a, b) and returns { value, a, b } with the new selection. */

/** Bold or highlight: wraps the selection in the mark, or takes the mark away when it is already there. */
export function toggleWrap(value, a, b, mark = '**') {
  const v = str(value); let s = Math.min(a, b), e = Math.max(a, b);
  const n = mark.length;
  // already wrapped (marks just outside or just inside the selection): unwrap
  if (s >= n && v.slice(s - n, s) === mark && v.slice(e, e + n) === mark && !(mark === '*' && (v[s - n - 1] === '*' || v[e + n] === '*'))) {
    return { value: v.slice(0, s - n) + v.slice(s, e) + v.slice(e + n), a: s - n, b: e - n };
  }
  const inner = v.slice(s, e);
  if (inner.length >= 2 * n && inner.startsWith(mark) && inner.endsWith(mark)) {
    return { value: v.slice(0, s) + inner.slice(n, inner.length - n) + v.slice(e), a: s, b: e - 2 * n };
  }
  // keep spaces outside the marks ("**word** " not "**word **")
  while (s < e && /\s/.test(v[s])) s++;
  while (e > s && /\s/.test(v[e - 1])) e--;
  if (s === e) { const word = 'text'; return { value: v.slice(0, s) + mark + word + mark + v.slice(e), a: s + n, b: s + n + word.length }; }
  return { value: v.slice(0, s) + mark + v.slice(s, e) + mark + v.slice(e), a: s + n, b: e + n };
}

const lineStart = (v, i) => v.lastIndexOf('\n', i - 1) + 1;
const lineEnd = (v, i) => { const k = v.indexOf('\n', i); return k < 0 ? v.length : k; };
const STRIP = /^(#{2,3} |[-•] |\d{1,3}[.)] |> ?)/;

/**
 * A line mark on every line of the selection: kind 'title' | 'sub' | 'ul' | 'ol' | 'quote' | 'p' (plain).
 * When every line already has that mark, it is taken away (a second press undoes the first).
 */
export function toggleLines(value, a, b, kind) {
  const v = str(value); const s = Math.min(a, b), e = Math.max(a, b);
  const from = lineStart(v, s), to = lineEnd(v, e > s && v[e - 1] === '\n' ? e - 1 : e);
  const lines = v.slice(from, to).split('\n');
  const mark = (i) => ({ title: '## ', sub: '### ', ul: '- ', quote: '> ' })[kind] ?? (kind === 'ol' ? (i + 1) + '. ' : '');
  const has = (l) => (kind === 'ol' ? /^\d{1,3}[.)] /.test(l) : kind === 'title' ? /^## /.test(l) : kind === 'sub' ? /^### /.test(l) : kind === 'ul' ? /^[-•] /.test(l) : kind === 'quote' ? /^> ?/.test(l) : false);
  const filled = lines.filter((l) => l.trim());
  const off = kind !== 'p' && filled.length > 0 && filled.every(has);
  let k = 0;
  const out = lines.map((l) => {
    if (!l.trim()) return l;
    const bare = l.replace(STRIP, '');
    if (off || kind === 'p') return bare;
    return mark(k++) + bare;
  }).join('\n');
  return { value: v.slice(0, from) + out + v.slice(to), a: from, b: from + out.length };
}

/** A link on the selection: [words](https://…). An address without https:// gets it. */
export function addLink(value, a, b, url) {
  const v = str(value); const s = Math.min(a, b), e = Math.max(a, b);
  let u = str(url).trim(); if (!u) return { value: v, a, b };
  if (/^http:\/\//i.test(u)) u = 'https://' + u.slice(7);
  if (!/^https:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  const words = v.slice(s, e).trim() || u.replace(/^https:\/\//, '');
  const ins = '[' + words.replace(/[[\]]/g, '') + '](' + u.replace(/[\s()]/g, '') + ')';
  return { value: v.slice(0, s) + ins + v.slice(e), a: s, b: s + ins.length };
}

/** Takes away every mark in the selection (or the whole text when nothing is selected). */
export function clearMarks(value, a, b) {
  const v = str(value); let s = Math.min(a, b), e = Math.max(a, b);
  if (s === e) { s = 0; e = v.length; }
  const from = lineStart(v, s), to = lineEnd(v, e);
  const out = v.slice(from, to).split('\n').map((l) => l.replace(STRIP, '').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/\*([^*\n]+)\*/g, '$1').replace(/\[([^\]\n]+)\]\([^)]*\)/g, '$1')).join('\n');
  return { value: v.slice(0, from) + out + v.slice(to), a: from, b: from + out.length };
}

/** What the caret sits in, so the toolbar can light the right buttons: { bold, title, sub, ul, ol, quote }. */
export function marksAt(value, i) {
  const v = str(value); const l = v.slice(lineStart(v, i), lineEnd(v, i));
  const before = l.slice(0, i - lineStart(v, i));
  const bold = ((before.match(/\*\*/g) || []).length % 2) === 1;
  return { bold, title: /^## /.test(l), sub: /^### /.test(l), ul: /^[-•] /.test(l), ol: /^\d{1,3}[.)] /.test(l), quote: /^> ?/.test(l) };
}

/** Text box keys whose words are shown with formatting on the site (other long boxes stay plain). */
export const RICH_KEYS = new Set(['text', 'lede', 'detail', 'answer', 'body']);
