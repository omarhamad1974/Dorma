/* ================= SOCIAL › POST NOW · MODEL =================
   Pure rules for posting a calendar entry through Buffer (no DOM, tests/socialpost.test.ts). The server part is the
   edge function supabase/functions/social-post; its rules about text length are the same file, so both agree. */
import { postProblem, textLength, MAX_TEXT, NAME } from '../../supabase/functions/social-post/buffer.ts';
export { textLength, MAX_TEXT, NAME };

const has = v => typeof v === 'string' && v.trim() !== '';

/** The texts an entry can go out with: [key, label, text]. Both languages in one post comes last. */
export function postTexts(e, langs = ['en', 'ar']) {
  const out = [];
  if (langs.includes('en') && has(e.en)) out.push(['en', 'English', e.en.trim()]);
  if (langs.includes('ar') && has(e.ar)) out.push(['ar', 'العربية', e.ar.trim()]);
  if (out.length === 2) out.push(['both', 'Both in one post', e.en.trim() + '\n\n' + e.ar.trim()]);
  return out;
}

/** Stories are a picture only: the networks show no caption there. */
export const isStory = e => e.format === 'story' && e.platform !== 'linkedin';

/** '' when this entry can go out now, else why not. m = its Library picture (or null). */
export function entryProblem(e, text, m) {
  if (!NAME[e.platform]) return 'This platform can\'t be posted to from here.';
  if (e.externalId || (e.send && e.send.status === 'sent')) return 'This post has already been sent.';
  if (m && m.kind === 'scene') return 'This is a placeholder picture. Pick a real one from the Library first.';
  if (m && m.kind !== 'image') return 'Only pictures can be posted from here for now. Videos come in a later step.';
  return postProblem(e.platform, text || '', !!m, isStory(e));
}

/** Where an entry stands: '' (never sent), sending, sent, failed, unsure. */
export const sendState = e => (e.send && e.send.status) || (e.externalId ? 'sent' : '');
export const canSend = e => !e.externalId && ['', 'failed'].includes(sendState(e)) && e.status !== 'posted';

/** What the server said about a send, written on the entry. Returns true when something changed. */
export function applySend(e, s) {
  if (!s || !s.status) return false;
  const before = JSON.stringify([e.send, e.status, e.url, e.externalId]);
  e.send = { status: s.status, error: s.error || '', at: s.at || '' };
  if (s.status === 'sent') {
    e.status = 'posted'; e.externalId = s.bufferId || 'buffer'; e.postedAt = e.postedAt || s.at || new Date().toISOString();
    if (s.url) e.url = s.url;
  }
  return JSON.stringify([e.send, e.status, e.url, e.externalId]) !== before;
}

/** One line in plain words under the entry; '' when there is nothing to say. */
export function sendLine(e) {
  const n = NAME[e.platform] || 'the page', s = e.send || {};
  switch (sendState(e)) {
    case 'sending': return `On its way to ${n}. Press Check to see if it is public.`;
    case 'sent': return `Posted on ${n}.`;
    case 'failed': return `It did not go out: ${s.error || 'no reason was given.'}`;
    case 'unsure': return `No clear answer came back, so it may be public already. Look at your ${n} page before trying again.`;
    default: return '';
  }
}

/** The page used per network, for the Connections card: [{platform, name, page, ok, why, choices}]. */
export function pageRows(con) {
  return ['facebook', 'instagram', 'linkedin'].map(p => {
    const choices = ((con && con.channels) || []).filter(c => c.platform === p), c = choices.find(x => x.id === ((con && con.picks) || {})[p]);
    return { platform: p, name: NAME[p], page: c ? c.name : '', id: c ? c.id : '', ok: !!(c && c.ok), choices,
      why: c ? c.why : `No ${NAME[p]} page in Buffer yet. In Buffer, press Connect channel and sign in to ${NAME[p]}.` };
  });
}
