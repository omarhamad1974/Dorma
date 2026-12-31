/* ================= SOCIAL › A POST AND ITS CALENDAR ENTRIES =================
   A post made in Make a post (or in Swipe pictures) remembers the calendar entries it was planned as, one per network, so
   planning it again changes those entries instead of adding new ones, and opening an entry brings back its own words.
   state = the post in progress: { captions, date, time, status, nets, links: { <network>: { id, en, ar } }, linked }.
   A link keeps the caption as it was when the two last agreed; linked = the day, time and status then. That tells a
   change made here from one made in the calendar. Pure: tests/planlink.test.ts. */
const LANGS = ['en', 'ar'];
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v) => (typeof v === 'string' ? v : '');
/** Already posted, or being sent: its entry is a record, so it is never changed from here. */
export const isOut = (e) => !!e && (e.status === 'posted' || !!e.externalId || !!(e.send && ['sending', 'sent', 'unsure'].includes(e.send.status)));

/** The links of a saved post, cleaned. */
export function cleanLinks(p) {
  const links = {}; Object.entries(isObj(p) && isObj(p.links) ? p.links : {}).forEach(([n, l]) => { if (isObj(l) && str(l.id)) links[n] = { id: l.id, en: str(l.en), ar: str(l.ar) }; });
  const w = isObj(p) && isObj(p.linked) ? p.linked : null;
  return { links, linked: w && Object.keys(links).length ? { date: str(w.date), time: str(w.time), status: str(w.status) } : null };
}
export const isLinked = (state) => Object.keys((state && state.links) || {}).length > 0;
export function unlink(state) { state.links = {}; state.linked = null; return state; }

/** Every entry of the same post: planned together (group), or for older ones the same thing on the same day, one per network. */
export function entryGroup(posts, e) {
  const out = [e], nets = new Set([e.platform]);
  (posts || []).forEach((x) => { if (!x || x === e || nets.has(x.platform) || isOut(x)) return;
    if (e.group ? x.group === e.group : !x.group && x.source === e.source && x.label === e.label && x.date === e.date) { nets.add(x.platform); out.push(x); } });
  return out;
}
/** Ties the post to these entries and takes their captions, day, time and status. Entries that went out give words only. */
export function linkTo(state, entries, nets = []) {
  unlink(state); state.captions = {}; state.nets = {}; const first = entries[0];
  nets.forEach((n) => { state.nets[n] = entries.some((e) => e.platform === n); });
  entries.forEach((e) => { const c = {}; LANGS.forEach((l) => { if (typeof e[l] === 'string') c[l] = e[l]; }); state.captions[e.platform] = c;
    if (!isOut(e)) state.links[e.platform] = { id: e.id, en: str(e.en), ar: str(e.ar) }; });
  state.date = str(first.date); state.time = str(first.time); state.status = isOut(first) ? 'drafted' : first.status || 'planned';
  state.linked = isLinked(state) ? { date: state.date, time: state.time, status: state.status } : null;
  return state;
}
/** Brings in what changed in the calendar since the two last agreed. What was changed here stays; a deleted entry is let go. */
export function syncLinks(state, posts) {
  if (!state.links) state.links = {}; let first = null;
  Object.entries(state.links).forEach(([n, l]) => {
    const e = (posts || []).find((x) => x && x.id === l.id && x.platform === n && !isOut(x)); if (!e) { delete state.links[n]; return; }
    first = first || e;
    LANGS.forEach((k) => { if (str(e[k]) !== l[k]) { (state.captions[n] = state.captions[n] || {})[k] = str(e[k]); l[k] = str(e[k]); } });
  });
  if (!first) { state.linked = null; return state; }
  const w = state.linked || (state.linked = { date: '', time: '', status: '' });
  ['date', 'time', 'status'].forEach((k) => { if (str(state[k]) === w[k]) state[k] = str(first[k]); w[k] = str(first[k]); });
  return state;
}
/**
 * Puts one network's post in the calendar: its own entry is changed when there is one, else `make()` gives a new one.
 * now = { en, ar, date, time, status, source, label, topic, image, format, slides }. Gives { entry, isNew }.
 */
export function putEntry(state, posts, net, now, make) {
  const l = (state.links || {})[net], was = l && posts.find((x) => x && x.id === l.id && !isOut(x)), w = state.linked || {};
  let e = was;
  if (!e) { e = make(); posts.push(e); }
  else {
    LANGS.forEach((k) => { if (now[k] != null) e[k] = now[k]; });
    ['date', 'time', 'status'].forEach((k) => { if (str(now[k]) !== str(w[k])) e[k] = str(now[k]); }); // one network moved on its own in the calendar stays there
    if (now.image) { e.image = now.image; if (now.format) e.format = now.format; }
    if (now.slides) e.slides = now.slides;
    if (now.source && now.source !== 'own') { e.source = now.source; e.label = now.label; e.topic = now.topic; }
  }
  (state.links = state.links || {})[net] = { id: e.id, en: str(e.en), ar: str(e.ar) };
  return { entry: e, isNew: !was };
}
