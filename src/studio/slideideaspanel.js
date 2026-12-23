/* Studio › a hero carousel › Slide ideas (the rules are in slideideas.js). Pick services, get ideas, tick the ones you
   like: they join the carousel as hidden slides, so nothing shows on the site until you unhide them. */
import './slideideas.css';
import { h, plain, mediaNode } from './core';
import { Store, callFunction } from './store';
import { card, toast, touch } from './admin';
import { checkAi, aiEnabled } from './ai';
import { STATUS_TEXT, aiOrder, viaNote } from './aitext';
import { askAi, stopper } from './aicall';
import { lengthsLink } from './lengthspanel';
import { categoryOf } from './svcrefs';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { COUNTS, ideaServices, ideasRequest, withPictures, ideaButtons, addIdeas } from './slideideas';

/** What is on the card of each carousel, until the studio is reloaded. */
const STATE = new Map();
let busy = false;
const stateOf = (D, s) => {
  if (!STATE.has(s.id)) {
    const cat = s.category || categoryOf(D, s), known = ideaServices(D).some((x) => x.id === cat);
    STATE.set(s.id, { services: known ? [cat] : [], count: 5, angle: '', ideas: [], ticked: new Set(), msg: '', undo: null });
  }
  return STATE.get(s.id);
};

export function slideIdeasCard(s, redraw) {
  const D = Store.draft, S = stateOf(D, s), all = ideaServices(D), box = h('div', { class: 'si' });
  if (s.source === 'tree') return null;   // it fills itself from the services tree
  if (!all.length) return card('Slide ideas', h('p', { class: 'hint', style: 'margin:0', text: 'Add your services first, under Pages and content → Services and categories.' }));
  const status = h('p', { class: 'hint si-status', role: 'status', text: S.msg });
  const say = (t) => { S.msg = t; status.textContent = t; };

  /* ----- the services ----- */
  const chips = h('div', { class: 'si-chips' });
  const pick = h('select', { 'aria-label': 'Add a service' });
  const drawServices = () => {
    chips.replaceChildren(...S.services.map((id) => all.find((x) => x.id === id)).filter(Boolean).map((x) => h('button', { type: 'button', class: 'chip b', title: 'Take it off the list', 'aria-label': 'Remove ' + x.name, text: x.name + ' ✕',
      onclick: () => { S.services = S.services.filter((i) => i !== x.id); drawServices(); } })));
    pick.replaceChildren(h('option', { value: '', text: S.services.length ? 'Add another service…' : 'Choose a service…' }),
      ...all.filter((x) => !S.services.includes(x.id)).map((x) => h('option', { value: x.id, text: '\u00a0\u00a0'.repeat(x.depth) + x.name })));
  };
  pick.addEventListener('change', () => { if (pick.value) { S.services.push(pick.value); drawServices(); } });
  const count = h('select', { 'aria-label': 'How many ideas' }, ...COUNTS.map((n) => h('option', { value: n, text: n + ' ideas', selected: n === S.count })));
  count.addEventListener('change', () => { S.count = +count.value; });
  const angle = h('input', { type: 'text', value: S.angle, maxlength: 400, placeholder: 'e.g. exhibition season, new shops opening, ready before Ramadan', 'aria-label': 'Angle' });
  angle.addEventListener('input', () => { S.angle = angle.value; });

  /* ----- the ideas ----- */
  const list = h('div', { class: 'si-list' }), add = h('button', { class: 'btn primary', type: 'button' }), clear = h('button', { class: 'btn sm', type: 'button', text: 'Clear the list' });
  const addLabel = () => { const n = S.ticked.size; add.disabled = !n; add.textContent = n ? 'Add ' + n + (n === 1 ? ' slide' : ' slides') + ' (hidden)' : 'Tick the ones you like'; };
  const drawIdeas = () => {
    list.replaceChildren(...S.ideas.map((x) => {
      const tick = h('input', { type: 'checkbox', checked: S.ticked.has(x) || null });
      tick.addEventListener('change', () => { if (tick.checked) S.ticked.add(x); else S.ticked.delete(x); addLabel(); });
      const btns = ideaButtons(D, x);
      return h('label', { class: 'si-idea' }, tick,
        h('span', { class: 'si-pic' }, x.media ? mediaNode(D, x.media, { w: 240, hh: 150, thumb: true }) : h('small', { text: 'No picture yet' })),
        h('span', { class: 'si-txt' }, x.label.en ? h('small', { text: x.label.en }) : null, h('b', { text: x.title.en }), h('span', { text: x.text.en }),
          x.title.ar ? h('span', { class: 'si-ar', dir: 'rtl', lang: 'ar' }, h('b', { text: x.title.ar }), h('span', { text: x.text.ar })) : null,
          btns.length ? h('small', { text: 'Buttons: ' + btns.map((c) => plain(c.label)).join(' · ') }) : null));
    }));
    foot.hidden = !S.ideas.length; addLabel();
    go.textContent = S.ideas.length ? 'More ideas' : 'Suggest slides';
  };
  add.addEventListener('click', () => {
    const chosen = S.ideas.filter((x) => S.ticked.has(x)); if (!chosen.length) return;
    const r = addIdeas(D, s, chosen), n = chosen.length;
    S.undo = r.undo; S.ideas = S.ideas.filter((x) => !S.ticked.has(x)); S.ticked = new Set();
    S.msg = n + (n === 1 ? ' slide' : ' slides') + ' added at the end of the carousel, hidden. Tune each one under Slides, then press the eye on its row to show it.';
    touch(); toast(n === 1 ? 'Slide added, hidden.' : n + ' slides added, hidden.'); redraw();
  });
  clear.addEventListener('click', () => { S.ideas = []; S.ticked = new Set(); say(''); drawIdeas(); });
  const undo = h('button', { class: 'btn sm', type: 'button', text: 'Undo: take the new slides out', hidden: !S.undo, onclick: () => { S.undo(); S.undo = null; S.msg = 'Taken out again.'; touch(); redraw(); } });

  /* ----- asking ----- */
  let ctl = null;
  const stop = h('button', { class: 'btn', type: 'button', text: 'Stop', hidden: true, onclick: () => { if (ctl) ctl.stop(); } });
  const go = h('button', { class: 'btn', type: 'button' });
  go.addEventListener('click', async () => {
    if (busy) return;
    if (!S.services.length) { say('Choose at least one service first.'); pick.focus(); return; }
    busy = true; ctl = stopper(); go.disabled = true; stop.hidden = false; say('Thinking of slides… this takes up to a minute.');
    try {
      const st = aiEnabled() ? await checkAi() : null;
      if (!st) { say('AI writing is switched off (Writing help → AI writer).'); return; }
      if (st.state !== 'ready') { say((STATUS_TEXT[st.state] || 'AI writing is not ready.') + (st.message ? ' ' + st.message : '')); return; }
      const names = all.filter((x) => S.services.includes(x.id)).map((x) => x.name).join('\n');
      const body = ideasRequest(D, s, { services: S.services, count: S.count, angle: S.angle, shown: S.ideas, glossary: glossaryForRequest(D.glossary, names + '\n' + S.angle), order: aiOrder(D.ai) });
      const r = await askAi((b, signal) => callFunction('ai-write', b, { signal }), body, { signal: ctl.signal, onWait: say });
      if (!r || !r.ok) { say((r && r.message) || 'The AI could not answer. Try again in a moment.'); return; }
      S.ideas = [...S.ideas, ...withPictures(D, s, r.slides || [], S.ideas)];
      const via = viaNote(r); say('Tick the ideas you like, then add them. They stay hidden until you say so.' + (via ? ' ' + via : '')); drawIdeas();
    } finally { busy = false; ctl = null; go.disabled = false; stop.hidden = true; }
  });

  const foot = h('div', { class: 'row si-foot' }, add, clear);
  const field = (label, ...kids) => h('div', { class: 'field' }, h('label', { text: label }), ...kids);
  box.append(h('p', { class: 'hint', style: 'margin:0', text: 'New slides about your services, in the style of the ones here. Each has its words, a picture from the service, and buttons to it and to related services.' }),
    h('div', { class: 'fields' }, field('Services', chips, pick), field('How many', count), field('Angle (optional)', angle)),
    h('div', { class: 'row si-foot' }, go, stop, undo), status, list, foot, lengthsLink(['slideTitle', 'slideText']));
  drawServices(); drawIdeas();
  return card('Slide ideas', box);
}
