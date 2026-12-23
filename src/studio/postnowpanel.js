/* ================= STUDIO › SOCIAL › CONNECTIONS AND POST NOW =================
   Connections (Social settings): the owner pastes a Buffer key once and sees which pages can be posted to.
   Post now (an entry in the calendar): shows the picture, text and page, asks, then posts it for everyone to see.
   Rules: postnow.js. Server: supabase/functions/social-post (keeps the key, posts each entry once). */
import { h, esc, mediaItem, plain } from './core';
import { Store, Social, scheduleSocialSave, callFunction } from './store';
import { IC, card, toast, openPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { can } from './roles';
import { formatOf } from './social';
import { postTexts, entryProblem, sendState, canSend, applySend, sendLine, pageRows, isStory, NAME } from './postnow';
import './postnow.css';

const POSTING = new Set();   // entry ids being sent from this window
let CON = null;              // the last answer about the connection

/** Calls the posting service, with answers about posting instead of about AI. */
async function call(action, body = {}) {
  if (Store.mode !== 'db') return { ok: false, code: 'offline', message: 'Posting needs the online studio (this copy saves in the browser only).' };
  const r = await callFunction('social-post', { action, ...body });
  if (r.ok) return r;
  if (r.code === 'not_deployed') return { ...r, message: 'The posting service is not on Supabase yet. It is added when this update goes live.' };
  if (r.code === 'signed_out') return { ...r, message: 'Sign in to the studio first.' };
  if (['unreachable', 'gemini_down', 'timeout', 'empty'].includes(r.code)) return { ...r, code: 'unreachable', message: "Couldn't reach the posting service. Check your connection and try again." };
  return r;
}
const mayPost = () => Store.mode !== 'db' || can(Store.perms, 'social', 'publish');

/* ---------- Connections ---------- */
export function connectionsCard() {
  const box = h('div', { class: 'pn-con' }, h('p', { class: 'hint', text: 'Checking the connection…' }));
  const say = (msg, bad = false) => h('p', { class: bad ? 'soc-warn' : 'hint', role: 'status', text: msg });
  const keyForm = (first) => {
    const key = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'Paste the Buffer key', 'aria-label': 'Buffer key' });
    const msg = h('div', {}), b = h('button', { class: 'btn primary', type: 'button', text: first ? 'Connect' : 'Use this key' });
    b.addEventListener('click', async () => {
      if (!key.value.trim()) { msg.replaceChildren(say('Paste the key first.', true)); return; }
      b.disabled = true; msg.replaceChildren(say('Asking Buffer…'));
      const r = await call('connect', { key: key.value }); b.disabled = false;
      if (!r.ok) { msg.replaceChildren(say(r.message, true)); return; }
      key.value = ''; draw(r); toast('Buffer is connected.');
    });
    return h('div', { class: 'pn-key' },
      h('ol', { class: 'pn-steps' },
        h('li', { html: 'Open <a href="https://buffer.com" target="_blank" rel="noopener">buffer.com</a> and make a free account for Dorma. The Free plan covers three pages.' }),
        h('li', { text: 'In Buffer, connect your Facebook Page, your Instagram Business account and your LinkedIn company page. You sign in to each one yourself.' }),
        h('li', { html: 'In Buffer, open <a href="https://publish.buffer.com/settings/api" target="_blank" rel="noopener">Settings → API</a>, make a key with every permission ticked, and copy it.' }),
        h('li', { text: 'Paste it here and press Connect. Nothing is posted.' })),
      h('div', { class: 'pn-row' }, key, b), msg,
      h('p', { class: 'hint', text: 'The key is kept on the server. It is never part of the site, and nobody can read it back here.' }));
  };
  function draw(r) {
    CON = r.ok ? r : null;
    if (!r.ok) { box.replaceChildren(say(r.message, r.code !== 'offline'), r.code === 'unreachable' ? h('button', { class: 'btn sm', type: 'button', text: 'Try again', onclick: load }) : ''); return; }
    if (!r.connected) { box.replaceChildren(r.owner ? keyForm(true) : say('Not connected yet. The owner connects it here.')); return; }
    const rows = h('div', { class: 'pn-pages' });
    pageRows(r).forEach(x => {
      const sel = r.owner && x.choices.length > 1 ? h('select', { 'aria-label': x.name + ' page' }, ...x.choices.map(c => h('option', { value: c.id, text: c.name + (c.type ? ' (' + c.type + ')' : ''), selected: c.id === x.id }))) : null;
      if (sel) sel.addEventListener('change', async () => { sel.disabled = true; const a = await call('pick', { platform: x.platform, channelId: sel.value }); if (!a.ok) toast(a.message); draw(a.ok ? a : r); });
      rows.append(h('div', { class: 'pn-page' + (x.ok ? ' ok' : '') }, h('span', { class: 'pn-dot', 'aria-hidden': 'true' }),
        h('div', { class: 'grow' }, h('b', { text: x.name }), sel || (x.page ? h('span', { text: x.page }) : null), x.ok ? h('small', { text: 'Ready' }) : h('small', { text: x.why }))));
    });
    const test = h('button', { class: 'btn', type: 'button', text: 'Check the pages again', hidden: !r.canPost, onclick: async () => { test.disabled = true; const a = await call('refresh'); test.disabled = false; if (!a.ok) { toast(a.message); return; } draw(a); toast('Checked. Nothing was posted.'); } });
    const more = r.owner ? h('details', { class: 'pn-more' }, h('summary', { text: 'Change the key or disconnect' }), keyForm(false),
      h('button', { class: 'btn danger sm', type: 'button', text: 'Disconnect Buffer', onclick: () => askConfirm({ msg: 'Disconnect Buffer?\nThe studio can\'t post until you connect it again. Posts already on your pages stay there.', yesLabel: 'Disconnect', yes: async () => { const a = await call('disconnect'); if (a.ok) draw(a); else toast(a.message); } }) })) : null;
    box.replaceChildren(h('p', { class: 'hint', text: 'Connected through Buffer' + (r.orgName ? ' (' + r.orgName + ')' : '') + '. To post, open an entry in Calendar and saved → Posting calendar and press Post now.' }), rows, h('div', { class: 'soc-actions' }, test), more || '');
  }
  const load = async () => { box.replaceChildren(h('p', { class: 'hint', text: 'Checking the connection…' })); draw(await call('status')); };
  load();
  return card('Connections', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Lets the studio post to your Facebook, Instagram and LinkedIn pages, through Buffer\'s free plan. Nothing goes out by itself: you press Post now on each post.' }), box);
}

/* ---------- Post now ---------- */
const toBase64 = blob => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1] || ''); f.onerror = rej; f.readAsDataURL(blob); });

/** The Post now row of a calendar entry. makePicture(entry) → JPEG blob at the platform's size. */
export function postNowRow(e, { langs, redraw, makePicture }) {
  const st = sendState(e), line = sendLine(e), busy = POSTING.has(e.id), row = h('div', { class: 'pn-send' + (st ? ' is-' + st : '') });
  const finish = s => { if (applySend(e, s)) scheduleSocialSave(); redraw(); };
  if (busy) { row.append(h('p', { class: 'hint', role: 'status', text: 'Sending to ' + NAME[e.platform] + '… keep this page open.' })); return row; }
  if (line) row.append(h('p', { class: st === 'failed' || st === 'unsure' ? 'soc-warn' : 'hint', role: 'status', text: line }));
  if (st === 'sent' && /^https:\/\//.test(e.url || '')) row.append(h('a', { class: 'btn sm', href: e.url, target: '_blank', rel: 'noopener', text: 'See it on ' + NAME[e.platform] }));
  if (st === 'sending') row.append(h('button', { class: 'btn sm', type: 'button', text: 'Check', onclick: async ev => { ev.currentTarget.disabled = true; const r = await call('check', { entryId: e.id }); if (!r.ok) toast(r.message); finish(r.ok ? r.send : null); } }));
  if (st === 'unsure' && mayPost()) row.append(h('button', { class: 'btn sm', type: 'button', text: 'I looked, it is not there', onclick: () => askConfirm({ title: 'Allow another try?', titleAr: 'السماح بمحاولة أخرى؟', msg: 'Only if you looked at your ' + NAME[e.platform] + ' page and the post is not there. Otherwise it could appear twice.', yesLabel: 'It is not there', noLabel: 'Cancel', yes: async () => { const r = await call('release', { entryId: e.id }); if (!r.ok) toast(r.message); finish(r.ok ? r.send : null); } }) }));
  if (canSend(e)) {
    if (mayPost()) row.append(h('button', { class: 'btn primary', type: 'button', text: st === 'failed' ? 'Try again' : 'Post now', onclick: ev => openPostNow(e, ev.currentTarget, { langs, redraw, makePicture, finish }) }));
    else row.append(h('p', { class: 'hint', text: 'Your role can prepare posts but not post them publicly.' }));
  }
  return row;
}

async function openPostNow(e, btn, { langs, redraw, makePicture, finish }) {
  btn.disabled = true;
  const con = CON && CON.connected ? CON : await call('status');
  btn.disabled = false;
  if (!con.ok) { toast(con.message); return; }
  CON = con;
  if (!con.connected) { toast('Connect your pages first.'); openPanel('socialSet'); return; }
  const page = pageRows(con).find(p => p.platform === e.platform);
  if (!page || !page.ok) { toast(page ? page.why : 'This platform is not connected.'); return; }

  const D = Store.draft, m = e.image ? mediaItem(D, e.image) : null, story = isStory(e), texts = story ? [] : postTexts(e, langs);
  if (e.image && !m) { toast('The picture of this post is not in the Library any more. Pick another one.'); return; }
  let pick = texts[0] || ['', '', ''];
  const first = entryProblem(e, pick[2], m); // too long in one language may be fine in the other
  if (first && !(texts.length > 1 && /too long/.test(first))) { toast(first); return; }
  let blob = null;
  if (m) { btn.disabled = true; try { blob = await makePicture(e); } catch { blob = null; } btn.disabled = false; if (!blob) { toast("Couldn't make the picture. Pick another one from the Library."); return; } }

  const url = blob ? URL.createObjectURL(blob) : '', note = h('p', { class: 'soc-warn', role: 'status', hidden: true });
  const text = h('div', { class: 'pn-text' }), chips = h('div', { class: 'chips' });
  const problem = () => entryProblem(e, pick[2], m);
  const draw = () => {
    text.textContent = pick[2] || (story ? 'A story shows the picture only, without the text.' : 'No text, only the picture.'); text.dir = pick[0] === 'ar' ? 'rtl' : 'auto';
    chips.replaceChildren(...(texts.length > 1 ? texts.map(t => h('button', { type: 'button', class: 'chip' + (t === pick ? ' on' : ''), 'aria-pressed': String(t === pick), text: t[1], onclick: () => { pick = t; draw(); } })) : []));
    const p = problem(); note.hidden = !p; note.textContent = p;
  };
  draw();
  askConfirm({
    title: 'Post to ' + page.name + ' now?', titleAr: 'النشر الآن؟', yesLabel: 'Post now', noLabel: 'Not now',
    msg: 'It goes on ' + page.page + ' straight away, for everyone to see.',
    extra: [chips, url ? h('img', { class: 'pn-pic', src: url, alt: 'The picture as it will be posted, ' + formatOf(e.platform, e.format)[1] }) : h('span', {}), text, note],
    no: () => URL.revokeObjectURL(url),
    yes: () => {
      if (problem()) { draw(); return false; }
      if (POSTING.has(e.id) || !canSend(e)) return true; // sent meanwhile from another place
      POSTING.add(e.id); redraw();
      return (async () => {
        let result = null;
        try {
          const image = blob ? await toBase64(blob) : '';
          /* only a written description goes out: the Library name may be an internal note */
          const alt = m ? plain((m.seo && m.seo.alt) || '') || '' : '';
          let r = await call('send', { entryId: e.id, platform: e.platform, text: story ? '' : pick[2], image, alt: String(alt), story });
          if (!r.ok && r.code === 'unreachable') { // the answer was lost, not always the post: ask what became of it
            await new Promise(ok => setTimeout(ok, 4000));
            const c = await call('check', { entryId: e.id });
            r = c.ok ? (c.send ? c : { ok: false, message: 'The post did not leave the studio. Check your connection and try again.' })
              : { ok: true, send: { status: 'sending', error: '' } };
          }
          if (r.ok || r.send) result = r.ok ? r.send : { status: r.send.status, url: r.send.url, error: r.send.error, bufferId: r.send.buffer_id, at: r.send.created_at };
          toast(!r.ok ? r.message : result && result.status === 'sent' ? 'Posted on ' + page.name + '.' : result && result.status === 'sending' ? 'On its way to ' + page.name + '.' : 'It did not go through. See the note on the post.');
        } catch (err) { console.error(err); toast('Something went wrong before the post was sent. Try again.'); }
        finally { POSTING.delete(e.id); URL.revokeObjectURL(url); finish(result); }
      })();
    },
  });
}
