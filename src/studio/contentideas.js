/* ================= CONTENT PLAN › IDEAS =================
   Where pillars and topics come from (Social → Content plan), for any company: the free AI (ai-write planIdeas), a file for
   Claude or ChatGPT, eight ready pillars, or another company's plan taken over whole. Everything is a list to tick first.
   Rules: contentplan.js; saving: contentstore.ts. */
import { h } from './core';
import { Store, callFunction } from './store';
import { askAi, isStopped, stopper } from './aicall';
import { toast } from './admin';
import { aiOrder } from './aitext';
import { knows } from './aiknow';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { labelOf } from './libcats';
import { cleanRef } from './svcrefs';
import { Plan, putTopics, saveSetup, setupLater, readPlan } from './contentstore';
import { READY_PILLARS, addPillars, copyPlan, divisionOf, pillarOf, parsePillars, planRequest, topicsFromIdeas } from './contentplan';

/* proposals on show: { [what + division]: { list, from, pillar } }; gone with the page */
const S = { got: {}, hint: {}, open: {}, pillar: '' };
export const resetIdeas = () => { S.got = {}; };
const btn = (text, onclick, cls = '') => h('button', { type: 'button', class: 'btn sm' + (cls ? ' ' + cls : ''), text, onclick });
const svcList = (cats) => cats.map((c) => { const r = cleanRef(c.ref), t = c.text; return { id: c.id, name: [labelOf(c), c.label && c.label.ar].filter(Boolean).join(' / '), brief: ((r && r.brief) || (t && typeof t === 'object' ? t.en : t) || '').slice(0, 300) }; });
/** Pillars read from a file wait here to be ticked. */
export const showPillars = (div, list, from) => { S.got['pillars' + div] = { from, list: list.map((x) => ({ ...x, on: true })) }; S.open['pillars' + div] = true; };

/** what: 'pillars' (of one division) or 'topics' (of one pillar). */
export function ideaBox(what, { div = '', pillar = '', services, redraw, sites = [] }) {
  const P = what === 'pillars', key = P ? what + div : what, has = P ? divisionOf(Plan.setup, div).pillars.length : Plan.topics.length;
  const pillars = Plan.setup.divisions.filter((d) => !div || d.id === div).flatMap((d) => d.pillars.filter((p) => !p.hidden).map((p) => [p.id, (Plan.setup.divisions.length > 1 && !div ? d.short + ': ' : '') + (p.name.en || p.id)]));
  if (!P && !pillars.length) return h('span');
  const say = h('p', { class: 'hint', role: 'status' }), out = h('div', { class: 'cpl-rows' });
  let run = null;
  const hint = h('input', { type: 'text', value: S.hint[key] || '', placeholder: P ? 'e.g. more about exports' : 'e.g. for Ramadan, for hotels', maxlength: 300, 'aria-label': 'Anything you have in mind (optional)' }); hint.addEventListener('input', () => { S.hint[key] = hint.value; });
  const which = P ? null : h('select', { 'aria-label': 'Pillar for the ideas' }, ...pillars.map(([k, l]) => h('option', { value: k, text: l })));
  if (which) { which.value = pillar || S.pillar; if (which.selectedIndex < 0) which.selectedIndex = 0; which.addEventListener('change', () => { S.pillar = which.value; }); }
  const stop = btn('Stop', () => run && run.stop()); stop.hidden = true;
  const ask = btn(P ? 'Suggest with the free AI' : 'Suggest 6 topics', async () => {
    const D = Store.draft, pid = which ? which.value : '', dv = P ? div : pillarOf(Plan.setup, pid).division.id; run = stopper(); ask.disabled = true; stop.hidden = false; say.textContent = 'Thinking. This can take half a minute…';
    const body = planRequest(D, Plan.setup, Plan.topics, dv, what, { pillar: pid, services: svcList(services()), hint: hint.value, general: knows(D.ai, 'plan'), order: aiOrder(D.ai), model: (D.ai && D.ai.model) || 'flash', glossary: glossaryForRequest(D.glossary, services().map((c) => labelOf(c)).join('\n')) });
    const r = await askAi((b, signal) => callFunction('ai-write', b, { signal }), body, { signal: run.signal, onWait: (t) => { say.textContent = t; } }); ask.disabled = false; stop.hidden = true;
    if (!r.ok) { say.textContent = isStopped(r) ? 'Stopped.' : r.message || 'The AI did not answer.'; return; }
    S.got[key] = { from: 'the free AI', pillar: pid, list: (r.ideas || []).map((x) => ({ ...x, on: false })) }; say.textContent = ''; draw();
  }, 'primary');

  const keep = async (got) => {
    const take = got.list.filter((x) => x.on);
    if (P) { const n = addPillars(Plan.setup, div, take); delete S.got[key]; if (n) { S.open[key] = false; setupLater(); } toast(n ? n + (n === 1 ? ' pillar added' : ' pillars added') : 'They are all there already'); redraw(); return; }
    const at = pillarOf(Plan.setup, got.pillar); if (!at) { toast('That pillar is gone.'); return; }
    const list = topicsFromIdeas(Plan.topics, at.division.id, got.pillar, take), n = await putTopics(list);
    if (n < list.length) { toast((list.length - n) + ' could not be saved. ' + Plan.message); if (!n) return; } else toast(n + (n === 1 ? ' topic added' : ' topics added') + '. Approve the ones to write.');
    got.list = got.list.filter((x) => !x.on); if (!got.list.length) delete S.got[key]; redraw();
  };
  const draw = () => {
    out.replaceChildren(); const got = S.got[key]; if (!got) return;
    const go = btn('', () => void keep(got), 'primary'), count = () => { const n = got.list.filter((x) => x.on).length; go.disabled = !n; go.textContent = n ? 'Add the ticked ones (' + n + ')' : 'Tick the ones to add'; }; count();
    out.append(h('p', { class: 'hint', text: 'From ' + got.from + '. Nothing is added until you tick it; you can change every word after.' }), ...got.list.map((x) => {
      const t = x.name || x.title, i = h('input', { type: 'checkbox', 'aria-label': t.en || t.ar }); i.checked = !!x.on; i.addEventListener('change', () => { x.on = i.checked; count(); });
      const names = (x.services || []).map((id) => { const c = (Store.draft.categories || []).find((y) => y && y.id === id); return c ? labelOf(c) : id; }).join(', ');
      return h('label', { class: 'cpl-in-row' }, i, h('span', { class: 'cpl-w' }, h('b', { text: t.en || t.ar }), t.en && t.ar ? h('span', { class: 'cpl-ar', dir: 'rtl', lang: 'ar', text: t.ar }) : null,
        h('small', { text: P ? [x.share ? x.share + '%' : '', x.about].filter(Boolean).join(' · ') : [x.brief && x.brief.en, names, x.needs ? 'Needs: ' + x.needs : ''].filter(Boolean).join(' · ') })));
    }), h('div', { class: 'cpl-row' }, go, btn('Clear', () => { delete S.got[key]; draw(); }, 'ghost')));
  };
  draw();

  const el = h('details', { class: 'cpl-part cpl-ideas' }, h('summary', {}, h('b', { text: P ? (has ? 'Get more pillars' : 'Get your pillars') : 'Suggest topics' }), h('span', { class: 'hint', text: P ? 'The free AI, a file, a ready set' + (has ? '' : ' or another company\'s plan') : 'From the free AI, for one pillar' })),
    h('div', { class: 'cpl-in' }, h('div', { class: 'cpl-tools' }, which, hint, ask, stop), ...(P ? [morePillars()] : []), say, out));
  el.open = S.open[key] == null ? P && !has : S.open[key]; el.addEventListener('toggle', () => { S.open[key] = el.open; });
  return el;

  function morePillars() {
    const paste = h('textarea', { rows: 3, placeholder: 'Or paste the answer here', 'aria-label': 'Paste the pillars' });
    const read = (t) => { const l = parsePillars(t); if (!l.length) { say.textContent = 'No "# PILLAR" block was found in it.'; return; } showPillars(div, l, 'your file'); say.textContent = ''; draw(); };
    const file = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true }); file.addEventListener('change', async () => { const f = file.files && file.files[0]; file.value = ''; if (f) read(await f.text()); });
    const request = async () => (await import('./contentbrief')).pillarsFile(Store.draft, Plan.setup, div);
    const rows = [h('div', { class: 'cpl-row' }, btn('Show a ready set of eight', () => { showPillars(div, READY_PILLARS, 'the ready set'); draw(); }))];
    if (Plan.setup.us && !has && !Plan.topics.length) rows[0].append(btn('Take over another company\'s plan', () => void takeOver()));
    rows.push(h('details', { class: 'cpl-sub' }, h('summary', { text: 'With Claude or ChatGPT' }), h('div', { class: 'cpl-row' }, btn('Copy the request', async () => { const t = await request(); try { await navigator.clipboard.writeText(t); toast('Copied. Paste it into Claude or ChatGPT.'); } catch { toast('Could not copy'); } }), btn('Bring the answer back', () => file.click()), file), paste, h('div', { class: 'cpl-row' }, btn('Read the pasted answer', () => read(paste.value)))));
    return h('div', { class: 'cpl-in' }, ...rows);
  }
  /* another company's division with its pillars, topics and texts, as a copy: nothing there changes */
  async function takeOver() {
    say.textContent = 'Looking at the other plans…'; out.replaceChildren();
    const from = [['', 'Dorma'], ...sites.filter((x) => x.id !== Store.siteId).map((x) => [x.id, x.name])], found = [];
    for (const [id, name] of from) { const p = await readPlan(id); if (p) p.setup.divisions.filter((d) => d.pillars.length).forEach((d) => found.push({ p, d, name })); }
    say.textContent = found.length ? 'Its pillars, topics and texts are copied here. The other plan stays as it is.' : 'No other company has a plan yet.';
    out.append(...found.map(({ p, d, name }) => { const n = p.topics.filter((t) => t.division === d.id).length, b = btn('Copy this plan', async () => {
      b.disabled = true; b.textContent = 'Copying…'; const was = Plan.setup, c = copyPlan(p, d.id, Plan.setup, services().map((x) => x.id)); Plan.setup = c.setup;
      if (!(await saveSetup())) { Plan.setup = was; toast(Plan.message); redraw(); return; }
      const done = await putTopics(c.topics); toast(done === c.topics.length ? d.pillars.length + ' pillars and ' + done + ' topics copied' : done + ' of ' + c.topics.length + ' topics copied. ' + Plan.message); redraw();
    }, 'primary'); return h('div', { class: 'cpl-topic' }, h('span', { class: 'cpl-w' }, h('b', { text: name + (d.short && d.short !== name ? ': ' + d.short : '') }), h('small', { text: d.pillars.length + ' pillars, ' + n + ' topics' })), b); }));
  }
}
