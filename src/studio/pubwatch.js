/* Follows one Publish until its static pages are on the site (pubsteps.js has the rules). */
import { h } from './core';
import { publishedStamp } from './store';
import { REPO_URL } from '../config';
import { pubState, pubLine } from './pubsteps';

const RUNS = REPO_URL.replace('https://github.com/', 'https://api.github.com/repos/') + '/actions/workflows/pages.yml/runs?per_page=1&branch=main';
const EVERY = 30000; // GitHub allows 60 unsigned requests an hour
let W = null;

const json = async (url, opts) => { try { const r = await fetch(url, opts); return r.ok ? await r.json() : null; } catch { return null; } };

export async function watchPublish(redraw) {
  if (W) clearTimeout(W.timer);
  const w = W = { at: Date.now(), state: 'building', timer: 0 };
  redraw();
  const at = await publishedStamp();
  if (W !== w) return;
  if (at) w.at = at;
  const tick = async () => {
    const stamp = await json(new URL('prerender.json', document.baseURI).href + '?t=' + Date.now(), { cache: 'no-store' });
    const runs = await json(RUNS, { headers: { Accept: 'application/vnd.github+json' } });
    if (W !== w) return;
    w.state = pubState({ at: w.at, stamp, run: runs && runs.workflow_runs && runs.workflow_runs[0], now: Date.now() });
    redraw();
    // A failed build is retried by the 15-minute check, so keep watching after a failure; stop when live or after 40 minutes.
    if (w.state !== 'live' && Date.now() - w.at < 40 * 60000) w.timer = setTimeout(tick, w.state === 'building' ? EVERY : 4 * EVERY);
  };
  w.timer = setTimeout(tick, EVERY);
}

export function publishRow(redraw) {
  if (!W) return null;
  return h('div', { class: 'adm-notice' + (W.state === 'failed' || W.state === 'slow' ? ' warn' : ' info'), role: 'status' },
    h('span', { text: pubLine(W.state) }),
    W.state === 'failed' || W.state === 'slow' ? h('a', { class: 'btn sm', href: REPO_URL + '/actions/workflows/pages.yml', target: '_blank', rel: 'noopener', text: 'Open builds' }) : null,
    h('button', { class: 'btn sm', type: 'button', text: 'Hide', onclick: () => { clearTimeout(W.timer); W = null; redraw(); } }));
}
