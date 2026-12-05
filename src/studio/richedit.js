/* ================= LARGE TEXT EDITOR: formatting bar =================
   Shown in the large editor (the expand button on a long text box) for boxes whose words the site shows with
   formatting (richtext.js RICH_KEYS, blog posts and text articles). The buttons write simple marks into the text
   (**bold**, ## title, - bullets…), so the same text works in English and Arabic and stays safe on the site.
   A preview beside the text shows it as visitors will see it. Ctrl/⌘+B and Ctrl/⌘+I work in every long box. */
import { h } from './core';
import { toggleWrap, toggleLines, addLink, clearMarks, marksAt, richHtml } from './richtext';

const B = [
  ['bold', 'B', 'Bold (Ctrl+B)'],
  ['hi', '✦', 'Highlight in the accent colour (Ctrl+I)'],
  ['title', 'Title', 'Title line'],
  ['sub', 'Subtitle', 'Subtitle line'],
  ['ul', '• List', 'Bullet list'],
  ['ol', '1. List', 'Numbered list'],
  ['quote', '❝ Quote', 'Quote'],
  ['link', 'Link', 'Link the selected words to a web address'],
  ['p', 'Plain', 'Make the lines plain text again'],
  ['clear', 'Clear', 'Take away all formatting from the selection (or the whole text)'],
];

/** Puts a change made by a helper into the box, keeps the selection and tells the studio (input event). */
function apply(t, r) {
  if (!r || r.value === t.value && r.a === t.selectionStart && r.b === t.selectionEnd) return;
  t.value = r.value; t.focus({ preventScroll: true });
  try { t.setSelectionRange(r.a, r.b); } catch { /* not a text box */ }
  t.dispatchEvent(new Event('input', { bubbles: true }));
}
export function runMark(t, what, url) {
  const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a;
  if (what === 'bold') return apply(t, toggleWrap(t.value, a, b, '**'));
  if (what === 'hi') return apply(t, toggleWrap(t.value, a, b, '*'));
  if (what === 'link') return apply(t, addLink(t.value, a, b, url));
  if (what === 'clear') return apply(t, clearMarks(t.value, a, b));
  return apply(t, toggleLines(t.value, a, b, what));
}

/** Ctrl/⌘+B bold and Ctrl/⌘+I highlight on any long text box. */
export function markKeys(t) {
  t.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'b' || k === 'i') { e.preventDefault(); runMark(t, k === 'b' ? 'bold' : 'hi'); }
  });
}

/**
 * The formatting bar and preview for one text box. Returns { bar, preview, sync } — sync() redraws the preview and
 * lights the buttons for where the caret is.
 */
export function richBar(t) {
  const btns = {};
  const linkIn = h('input', { type: 'url', class: 'rt-url', placeholder: 'https://…', 'aria-label': 'Web address for the link' });
  const linkOk = h('button', { type: 'button', class: 'btn sm primary', text: 'Add link' });
  const linkRow = h('span', { class: 'rt-linkrow', hidden: true }, linkIn, linkOk, h('button', { type: 'button', class: 'btn sm', text: 'Cancel', onclick: () => { linkRow.hidden = true; t.focus(); } }));
  let sel = [0, 0];
  const doLink = () => { const u = linkIn.value.trim(); linkRow.hidden = true; if (!u) return; try { t.setSelectionRange(sel[0], sel[1]); } catch { /* */ } runMark(t, 'link', u); linkIn.value = ''; };
  linkOk.addEventListener('click', doLink);
  linkIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLink(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); linkRow.hidden = true; t.focus(); } });
  const bar = h('div', { class: 'rt-bar', role: 'toolbar', 'aria-label': 'Formatting' });
  B.forEach(([k, label, title]) => {
    const b = h('button', { type: 'button', class: 'rt-b rt-' + k, text: label, title, 'aria-label': title });
    b.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection in the text box
    b.addEventListener('click', () => {
      if (k === 'link') { sel = [t.selectionStart, t.selectionEnd]; linkRow.hidden = false; linkIn.focus(); return; }
      runMark(t, k); sync();
    });
    btns[k] = b; bar.append(b);
  });
  const pvOn = h('input', { type: 'checkbox', checked: true });
  const pvToggle = h('label', { class: 'rt-pvt', title: 'Show how visitors will see it' }, pvOn, 'Preview');
  bar.append(linkRow, pvToggle);
  const preview = h('div', { class: 'rt-preview', 'aria-label': 'Preview', 'aria-live': 'off' });
  pvOn.addEventListener('change', () => { preview.hidden = !pvOn.checked; sync(); });
  function sync() {
    if (!preview.hidden) { preview.dir = t.dir || 'auto'; preview.lang = t.lang || ''; preview.innerHTML = richHtml(t.value) || '<p class="rt-empty">Nothing written yet.</p>'; }
    const m = marksAt(t.value, t.selectionStart ?? 0);
    ['bold', 'title', 'sub', 'ul', 'ol', 'quote'].forEach((k) => btns[k].setAttribute('aria-pressed', String(!!m[k])));
  }
  t.addEventListener('input', sync); t.addEventListener('keyup', sync); t.addEventListener('click', sync);
  return { bar, preview, sync };
}
