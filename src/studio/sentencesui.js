// @ts-nocheck
/* "Short sentences in a file" (Pages and content → Services and categories): the template with what is missing, and the
   filled file read back in after a look at what it adds. Rules in sentencesfile.js. */
import { h, uid } from './core';
import { card, toast, touch } from './admin';
import { labelOf } from './libcats';
import { download } from './svcrefsui';
import { fileHere } from './anyfilepanel';
import { missingLines, sentencesTemplate, readSentences, matchSentences, addSentences } from './sentencesfile';

let lastUndo = null; // the last file brought in, until the next one or a reload

export function sentencesCard(D, redraw) {
  const n = missingLines(D).length, pv = h('div', { class: 'sr-preview' });
  const pick = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true });
  pick.addEventListener('change', async () => { const f = pick.files && pick.files[0]; if (!f) return; preview(await f.text(), f.name); pick.value = ''; });
  const box = card('Short sentences in a file',
    h('p', { class: 'hint', style: 'margin:0', text: 'Short sentences are the words for carousels and videos. Download the template, write under each service or folder in English and Arabic, then bring the file in. Sentences you already have stay.' }),
    h('p', { class: 'hint', style: 'margin:0', text: n ? n + (n === 1 ? ' service or folder still needs' : ' services and folders still need') + ' sentences or a language.' : 'Every service and folder has its sentences in both languages.' }),
    h('div', { class: 'ai-row' },
      h('button', { type: 'button', class: 'btn primary', text: 'Bring in a file', onclick: () => pick.click() }),
      n ? h('button', { type: 'button', class: 'btn', text: 'Download the template', onclick: () => download(sentencesTemplate(D), 'missing-short-sentences.md') }) : null, pick), pv);
  if (lastUndo && lastUndo.of === D) pv.append(h('div', { class: 'ai-row' }, h('small', { class: 'hint', text: lastUndo.what }),
    h('button', { type: 'button', class: 'btn sm', text: 'Undo', onclick: () => { lastUndo.undo(); lastUndo = null; touch(); redraw(); } })));

  function preview(md, from) {
    pv.textContent = '';
    const m = matchSentences(D, readSentences(md)), found = m.filter((x) => x.id), lost = m.filter((x) => !x.id);
    if (!m.length) { pv.append(h('p', { class: 'ai-warn', text: 'No sentences found in ' + from + '. Write them after EN: and AR: under each heading.' })); return; }
    const nameOf = (id) => labelOf((D.categories || []).find((c) => c.id === id)) || id;
    pv.append(h('p', {}, h('b', { text: `In ${from}: ${found.length} ${found.length === 1 ? 'service or folder' : 'services and folders'}, with the number of sentences beside each name.` })),
      h('ul', { class: 'sr-names' }, ...found.map((x) => h('li', {}, h('b', { text: nameOf(x.id) }), ' · ' + x.entry.lines.length))),
      lost.length ? h('p', { class: 'ai-warn', text: 'Not found in your services and folders, so left out: ' + lost.map((x) => x.entry.en || x.entry.ar).join(', ') + '.' }) : '',
      h('div', { class: 'ai-row' },
        found.length ? h('button', { type: 'button', class: 'btn primary', text: 'Bring them in', onclick: () => {
          const r = addSentences(D, found, () => uid('ln'));
          const what = r.added || r.filled ? `Added ${r.added} ${r.added === 1 ? 'sentence' : 'sentences'}` + (r.filled ? `, filled ${r.filled} missing ${r.filled === 1 ? 'language' : 'languages'}` : '') + '.' : 'Nothing new in this file.';
          lastUndo = r.places ? { of: D, what, undo: r.undo } : null;
          if (r.places) touch(); toast(what); redraw();
        } }) : null,
        h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: () => { pv.textContent = ''; } })));
  }
  fileHere('sentences', box, preview); return box;
}
