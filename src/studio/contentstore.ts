/* Content plan: reading and saving (0036_content_plan.sql; rules in contentplan.js). Saves on its own, never with the
   draft: the site settings are public. Each row carries a revision, so a second device never writes over the first.
   Without a database it stays in this browser. */
import { Store, db } from './store';
import { cleanSetup, cleanTopic, ownSetup } from './contentplan';

type Setup = ReturnType<typeof cleanSetup>; type Topic = ReturnType<typeof cleanTopic>;
type Row = { id: string; data: unknown; rev: number };
export const Plan = {
  setup: cleanSetup(null) as Setup, topics: [] as Topic[], where: 'local' as 'db' | 'local', loaded: false, missing: false, error: '',
  status: 'saved' as 'saved' | 'saving' | 'error', message: '', listeners: [] as Array<() => void>,
};
const keyOf = (site: string): string => 'dorma.contentPlan' + (site ? '.' + site : ''), revs: Record<string, number> = {}, timers: Record<string, ReturnType<typeof setTimeout>> = {};
const tell = (s: typeof Plan.status, m = ''): void => { Plan.status = s; Plan.message = m; Plan.listeners.forEach((f) => f()); };
const keep = (): void => { try { localStorage.setItem(keyOf(Store.siteId), JSON.stringify({ setup: Plan.setup, topics: Plan.topics })); } catch { /* storage blocked */ } };
const why = (e: { code?: string; message?: string }): string => (e.message === 'changed' ? 'Someone else changed this at the same time. Reload the Content plan to see the latest, then change it again.'
  : e.code === '42501' || /not allowed|row-level/i.test(e.message || '') ? 'Your role can\'t do this. Approving needs the Publish level for Social.' : 'Not saved. Check the connection and try again.');

/** Dorma's own plan starts with its two divisions; another site's with its own company (Dorma X phase 5). */
const setupOf = (v: unknown): Setup => cleanSetup(v, Store.siteId ? ownSetup(Store.draft, Store.siteId) : null) as Setup;

/** Reads the plan again. False = it could not be read; what was there stays. Changes still waiting are saved first. */
export async function loadPlan(): Promise<boolean> {
  await flushPlan();
  if (Store.mode !== 'db') {
    if (!Plan.loaded) { let v: { setup?: unknown; topics?: unknown[] } = {}; try { v = JSON.parse(localStorage.getItem(keyOf(Store.siteId)) || '{}'); } catch { /* unreadable */ } Plan.setup = setupOf(v.setup); Plan.topics = (v.topics || []).map((t) => cleanTopic(t, '')); }
    Plan.where = 'local'; Plan.loaded = true; return true;
  }
  const rows: Row[] = [], step = 500;
  const s = await db().from('content_setup').select('id, data, rev').eq('site', Store.siteId).maybeSingle(); let error = s.error;
  for (let at = 0; !error; at += step) { const r = await db().from('content_topics').select('id, data, rev').eq('site', Store.siteId).order('id').range(at, at + step - 1); error = r.error; if (r.data) rows.push(...(r.data as Row[])); if (!r.data || r.data.length < step) break; }
  if (error) { Plan.missing = /does not exist|relation|schema cache/i.test(error.message || ''); Plan.error = error.message || 'error'; return false; }
  for (const k of Object.keys(revs)) delete revs[k];
  if (s.data) revs.main = (s.data as Row).rev; rows.forEach((r) => { revs[r.id] = r.rev; });
  Object.assign(Plan, { setup: setupOf(s.data && (s.data as Row).data), topics: rows.map((r) => cleanTopic(r.data, r.id)), where: 'db', loaded: true, missing: false, error: '' });
  tell('saved'); return true;
}

/* one save at a time per row: the next one waits for the revision of the one before */
const busy: Record<string, Promise<boolean> | undefined> = {};
async function write(table: 'content_setup' | 'content_topics', id: string, get: () => unknown): Promise<boolean> {
  clearTimeout(timers[id]); delete timers[id];
  if (Plan.where === 'local') { keep(); tell('saved'); return true; }
  const before = busy[id];
  const run = (async () => {
    if (before) await before; tell('saving');
    try {
      const data = JSON.parse(JSON.stringify(get())), q = db().from(table);
      const r = revs[id] == null ? await q.insert({ id, data, site: Store.siteId }).select('rev') : await q.update({ data }).eq('site', Store.siteId).eq('id', id).eq('rev', revs[id]).select('rev');
      if (r.error) throw r.error.code === '23505' ? { message: 'changed' } : r.error;
      if (!r.data || !r.data.length) throw { message: 'changed' };
      revs[id] = (r.data[0] as { rev: number }).rev; tell('saved'); return true;
    } catch (e) { tell('error', why(e as { code?: string; message?: string })); return false; }
  })();
  busy[id] = run; const ok = await run; if (busy[id] === run) delete busy[id]; return ok;
}
export const saveTopic = (t: Topic): Promise<boolean> => write('content_topics', t.id, () => t);
export const saveSetup = (): Promise<boolean> => write('content_setup', 'main', () => Plan.setup);
const waiting: Record<string, () => Promise<boolean>> = {};
const later = (id: string, go: () => Promise<boolean>): void => { clearTimeout(timers[id]); tell('saving'); waiting[id] = go; timers[id] = setTimeout(() => { delete waiting[id]; void go(); }, 800); };
export const topicLater = (t: Topic): void => later(t.id, () => saveTopic(t));
export const setupLater = (): void => later('main', saveSetup);
/** Saves what is still waiting for its moment. */
export async function flushPlan(): Promise<void> { const all = Object.keys(waiting).map((id) => { const go = waiting[id]; delete waiting[id]; return go(); }); await Promise.all(all); await Promise.all(Object.values(busy)); }

/** Puts topics in the plan (new ones, or the changed copy of one that is there). Returns how many were saved; the rest stay as they were. */
export async function putTopics(list: Topic[]): Promise<number> {
  let n = 0;
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(async (t) => {
    const at = Plan.topics.findIndex((x) => x.id === t.id), old = at >= 0 ? Plan.topics[at] : null;
    if (at >= 0) Plan.topics[at] = t; else Plan.topics.push(t);
    if (await saveTopic(t)) n++; else if (old) Plan.topics[Plan.topics.indexOf(t)] = old; else Plan.topics.splice(Plan.topics.indexOf(t), 1);
  }));
  return n;
}
export async function removeTopic(t: Topic): Promise<boolean> {
  clearTimeout(timers[t.id]); delete timers[t.id]; delete waiting[t.id]; await busy[t.id];
  if (Plan.where === 'db') { const { data, error } = await db().from('content_topics').delete().eq('site', Store.siteId).eq('id', t.id).select('id'); if (error || !data || !data.length) { tell('error', why(error || { message: 'changed' })); return false; } delete revs[t.id]; }
  Plan.topics = Plan.topics.filter((x) => x !== t); if (Plan.where === 'local') keep(); return true;
}
/** Another company's plan, only read ('' = Dorma's). Null when it can't be read. */
export async function readPlan(site: string): Promise<{ setup: Setup; topics: Topic[] } | null> {
  const base = site ? ownSetup(null, site) : null;
  if (Store.mode !== 'db') { try { const v = JSON.parse(localStorage.getItem(keyOf(site)) || '{}'); return { setup: cleanSetup(v.setup, base) as Setup, topics: (v.topics || []).map((t: unknown) => cleanTopic(t, '')) }; } catch { return null; } }
  const [s, t] = await Promise.all([db().from('content_setup').select('data').eq('site', site).maybeSingle(), db().from('content_topics').select('id, data').eq('site', site).order('id').limit(1000)]);
  if (s.error || t.error) return null;
  return { setup: cleanSetup(s.data && (s.data as { data: unknown }).data, base) as Setup, topics: (t.data || []).map((r) => cleanTopic(r.data, r.id)) };
}
