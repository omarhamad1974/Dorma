/* ================= SOCIAL › WORDS AND DAY =================
   One card used wherever something is made to be posted: a caption for each network (the site's words, then AI on a press,
   always open to change) and the day it goes out. "Put it in the calendar" makes one drafted entry per ticked network.
   Captions: social.js and socialaipanel.js. Entries: social.js newEntry. Nothing is posted from here. */
import { h } from './core';
import { Social, scheduleSocialSave } from './store';
import { IC, card, toast, openPanel } from './admin';
import { copyText, LANG_NAME } from './socialpanel';
import { PLATFORMS, PLATFORM_NAME, buildCaption, newEntry, nextRhythmDate } from './social';
import { SPARK, aiCaptionsReady, writeAiCaptions } from './socialaipanel';

/**
 * @param {object} o
 * @param {any} o.cfg the draft
 * @param {any} o.src what the captions are about, in the shape of social.js socialSources
 * @param {{captions:any, date:string, time:string, nets:any}} o.state kept by the caller, so a change is remembered
 * @param {string[]} o.langs
 * @param {(net:string) => Promise<{image?:string, format?:string, slides?:any}|null>} o.media what goes with the entry; null stops
 * @param {() => void} o.save
 */
export function wordsAndDay({ cfg, src, state, langs, media, save }) {
  const S = Social.data, plats = PLATFORMS.map((p) => p[0]).filter((p) => S.platforms[p].on);
  state.captions = state.captions || {}; state.nets = state.nets || {};
  const site = (p, l) => buildCaption(cfg, S, { ...src, draft: false }, p, l).text;
  const text = (p, l) => { const v = (state.captions[p] || {})[l]; return v == null ? site(p, l) : v; };
  const day0 = () => state.date || nextRhythmDate(S, [src.topic, ...(src.cats || [])]);
  let shown = plats[0];

  const box = h('div', { class: 'soc-caps' + (langs.length > 1 ? ' two' : '') }), tabs = h('div', { class: 'chips', role: 'group', 'aria-label': 'Caption for' }), note = h('p', { class: 'hint', role: 'status' });
  const drawText = () => {
    tabs.textContent = ''; plats.forEach((p) => tabs.append(h('button', { type: 'button', class: 'chip' + (p === shown ? ' on' : ''), 'aria-pressed': String(p === shown), text: PLATFORM_NAME[p], onclick: () => { shown = p; drawText(); } })));
    box.textContent = '';
    langs.forEach((l) => {
      const t = h('textarea', { class: 'soc-text', rows: 7, 'aria-label': PLATFORM_NAME[shown] + ' caption ' + LANG_NAME[l] }); t.value = text(shown, l); if (l === 'ar') { t.dir = 'rtl'; t.lang = 'ar'; }
      const count = h('span', { class: 'soc-count mono' }), max = +S.platforms[shown].max || 2200, net = shown;
      const sync = () => { const n = [...t.value].length; count.textContent = n + ' / ' + max; count.classList.toggle('over', n > max); };
      t.addEventListener('input', () => { (state.captions[net] = state.captions[net] || {})[l] = t.value; sync(); save(); }); sync();
      box.append(h('div', { class: 'soc-cap' }, h('div', { class: 'soc-cap-head' }, h('b', { text: LANG_NAME[l] }), count, h('span', { class: 'grow' }), h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Copy', onclick: () => copyText(t.value, PLATFORM_NAME[net] + ' caption copied') })), t));
    });
  };
  const ai = h('button', { class: 'btn sm', type: 'button', html: SPARK + 'Write with AI', title: 'Writes every caption again from the same facts, for each network' });
  ai.addEventListener('click', async () => {
    ai.disabled = true; note.textContent = 'Writing the captions…';
    try {
      const why = await aiCaptionsReady(); if (why) { note.textContent = why; return; }
      const r = await writeAiCaptions(src, { plats, langs, S });
      Object.entries(r.caps).forEach(([p, v]) => langs.forEach((l) => { if (v[l]) (state.captions[p] = state.captions[p] || {})[l] = v[l]; }));
      save(); drawText();
      note.textContent = [Object.keys(r.caps).length ? 'Written. Read them before you post.' : '', ...Object.entries(r.errors).map(([p, m]) => PLATFORM_NAME[p] + ': ' + m), ...r.notes].filter(Boolean).join(' ');
    } catch (e) { note.textContent = 'Couldn’t write them: ' + ((e && e.message) || 'try again'); } finally { ai.disabled = false; }
  });
  const back = h('button', { class: 'btn sm', type: 'button', text: 'Back to the site’s words', onclick: () => { state.captions = {}; save(); drawText(); note.textContent = ''; } });

  const nets = h('div', { class: 'chips', role: 'group', 'aria-label': 'Networks' }), on = (p) => state.nets[p] !== false;
  const drawNets = () => { nets.textContent = ''; plats.forEach((p) => nets.append(h('button', { type: 'button', class: 'chip' + (on(p) ? ' on' : ''), 'aria-pressed': String(on(p)), text: PLATFORM_NAME[p], onclick: () => { state.nets[p] = !on(p); save(); drawNets(); } }))); };
  const date = h('input', { type: 'date', value: day0() }), time = h('input', { type: 'time', value: state.time || '' });
  date.addEventListener('change', () => { state.date = date.value; save(); }); time.addEventListener('change', () => { state.time = time.value; save(); });
  const go = h('button', { class: 'btn primary', type: 'button', html: IC.plus + 'Put it in the calendar' });
  go.addEventListener('click', async () => {
    const chosen = plats.filter(on); if (!chosen.length) { toast('Pick at least one network.'); return; }
    if (!date.value) { toast('Pick a day.'); return; }
    go.disabled = true;
    try {
      const made = [];
      for (const p of chosen) {
        const m = await media(p); if (!m) return;
        made.push(newEntry({ date: date.value, time: time.value, platform: p, status: 'drafted', source: src.key, label: src.label, topic: src.topic, en: langs.includes('en') ? text(p, 'en') : '', ar: langs.includes('ar') ? text(p, 'ar') : '', image: m.image || '', format: m.format || '', slides: m.slides || null }));
      }
      S.posts.push(...made); scheduleSocialSave(); toast(made.length + (made.length === 1 ? ' post' : ' posts') + ' in the calendar for ' + date.value + '.');
    } finally { go.disabled = false; }
  });
  drawText(); drawNets();
  if (!plats.length) return card('Words and day', h('p', { class: 'hint', text: 'No network is switched on. Switch them on in Social settings.' }));
  return card('Words and day', tabs, box, h('div', { class: 'mk-row' }, ai, back), note,
    h('div', { class: 'fields' }, h('div', { class: 'field wide' }, h('label', { text: 'Post it on' }), nets),
      h('div', { class: 'field' }, h('label', { text: 'Day' }), date), h('div', { class: 'field' }, h('label', { text: 'Time (optional)' }), time)),
    h('div', { class: 'mk-row' }, go, h('button', { class: 'btn sm', type: 'button', text: 'Open the calendar', onclick: () => openPanel('socialCal') })));
}
