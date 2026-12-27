/* Saved settings for carousels and videos (rules: carouselsets.js): one row to pick, save and remove them. Used by a new
   carousel or video, by one that exists and by Make a video. */
import { h } from './core';
import { Store } from './store';
import { SECTION_TYPES } from './data';
import { Admin, toast, touch, confirmInline } from './admin';
import { VIDEO_SIZES } from './maker';
import { carouselSets, setById, saveSet, dropSet, setWords } from './carouselsets';

const CHANGES = (SECTION_TYPES.heroCarousel.fields.find((f) => f[0] === 'change') || [])[3]?.options || [];
/**
 * @param {{ read: (() => any) | null, use: (set: any) => void, picked?: string }} o
 *   read: the settings to save now (null = only pick). use: a saved one was picked (null = none). picked: the one in use.
 */
export function setsRow({ read, use, picked = '' }) {
  const D = Store.draft, box = h('div', { class: 'cset' }); let now = setById(D, picked) ? picked : '', naming = false;
  const words = (s) => setWords(s, { changes: CHANGES, shapes: VIDEO_SIZES });
  const step = () => { if (Admin.hist) Admin.hist.commit(); };
  const draw = () => {
    box.textContent = ''; const L = carouselSets(D), row = h('div', { class: 'cln-row field' }), cur = setById(D, now);
    if (L.length) { const s = h('select', { 'aria-label': 'Saved settings' }, h('option', { value: '', text: read ? 'Use saved settings…' : 'No saved settings' }), ...L.map((x) => h('option', { value: x.id, text: x.name, selected: x.id === now || null })));
      s.addEventListener('change', () => { now = s.value; const x = setById(D, now); if (x || !read) { step(); use(x); } draw(); }); row.append(s); }
    if (read && !naming) row.append(h('button', { class: 'btn sm', type: 'button', text: 'Save these settings…', onclick: () => { naming = true; draw(); box.querySelector('input').focus(); } }));
    if (cur) row.append(h('button', { class: 'btn sm', type: 'button', text: 'Remove “' + cur.name + '”', onclick: (e) => confirmInline(e.currentTarget, 'Remove the saved settings “' + cur.name + '”? Carousels and videos that used them stay as they are.', () => { dropSet(D, cur.id); now = ''; touch(); draw(); toast('Removed.'); }) }));
    box.append(row);
    if (naming) { const i = h('input', { type: 'text', value: cur ? cur.name : '', placeholder: 'For example: Reels, fast', 'aria-label': 'Name for these settings' });
      const save = () => { if (!i.value.trim()) { i.focus(); return; } const had = L.some((x) => x.name.toLowerCase() === i.value.trim().toLowerCase()), s = saveSet(D, i.value, read()); now = s.id; naming = false; touch(); draw(); toast((had ? 'Updated “' : 'Saved as “') + s.name + '”. Pick it on any carousel or video.'); };
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
      box.append(h('div', { class: 'cln-row field' }, i, h('button', { class: 'btn sm primary', type: 'button', text: 'Save', onclick: save }), h('button', { class: 'btn sm', type: 'button', text: 'Cancel', onclick: () => { naming = false; draw(); } })));
    }
    box.append(h('span', { class: 'hint', text: cur && words(cur) ? words(cur) + '.' : 'Timing, the change between slides, shape, music and voice style, to use again. Your slides, words and recordings stay as they are.' }));
  };
  draw(); return box;
}
