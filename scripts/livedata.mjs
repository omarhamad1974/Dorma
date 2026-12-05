import { readFileSync } from 'node:fs';
/* Where the pre-render step gets the published site: the live row in Supabase (public key, read only),
   or, when Supabase can't be reached (paused, down), the copy already on the site (site-data.json). */
export const SUPABASE_URL = process.env.SUPABASE_URL || 'https://uhytsroauemdkuanwdoh.supabase.co';
export const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_16UMrxNPt2ZofQxJ0Z-zvw_7pdzdwWs';
export const SITE_URL = (process.env.SITE_URL || 'https://omarhamad1974.github.io/Dorma/').replace(/\/?$/, '/');

async function getJson(url, headers = {}, ms = 30000) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(url + ' answered ' + res.status);
  return res.json();
}

const AUTH = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' };
async function rpc(name, args = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: AUTH, body: JSON.stringify(args), signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(name + ' answered ' + res.status);
  return res.json();
}
/** The other published sites (Site care → Sites and kits): [{ id, published_at }]. [] before migration 0017. */
export async function publishedSites() {
  if (process.env.SITES_DATA) { return JSON.parse(readFileSync(process.env.SITES_DATA, 'utf8')).map(({ id, published_at }) => ({ id, published_at })); } // local tests
  try { const rows = await rpc('site_addresses'); return Array.isArray(rows) ? rows.filter((r) => r && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(r.id)) : []; }
  catch (e) { if (/ 404$/.test(e.message)) return []; throw e; }
}

/** { config, updated_at } of the live site in Supabase (PRERENDER_SITE=<id>: another site's live copy). */
export async function fromSupabase() {
  const site = process.env.PRERENDER_SITE || '';
  if (site && process.env.SITES_DATA) { const r = JSON.parse(readFileSync(process.env.SITES_DATA, 'utf8')).find((x) => x.id === site); if (!r) throw new Error('No site ' + site); return { config: r.config, updated_at: r.published_at }; }
  if (!site && process.env.PRERENDER_DATA) { return JSON.parse(readFileSync(process.env.PRERENDER_DATA, 'utf8')); } // local tests
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      if (site) { const d = await rpc('site_live', { p_id: site }); if (!d || !d.config) throw new Error('Site ' + site + ' is not published'); return { config: d.config, updated_at: d.updated_at }; }
      const rows = await getJson(`${SUPABASE_URL}/rest/v1/site_config?id=eq.live&select=config,updated_at`, { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` });
      if (!Array.isArray(rows) || !rows[0] || !rows[0].config) throw new Error('No live row');
      return { config: rows[0].config, updated_at: rows[0].updated_at };
    } catch (e) { last = e; await new Promise(r => setTimeout(r, 5000 * (i + 1))); }
  }
  throw last;
}

/** The copy on the site now, or null. */
export async function fromSite() {
  try { const d = await getJson(SITE_URL + 'site-data.json?t=' + Date.now()); return d && d.config ? d : null; } catch { return null; }
}

/** The stamp of the last build on the site (prerender.json: { built_at, updated_at, … }), or null. */
export async function stampOnSite() {
  try { return await getJson(SITE_URL + 'prerender.json?t=' + Date.now()); } catch { return null; }
}
