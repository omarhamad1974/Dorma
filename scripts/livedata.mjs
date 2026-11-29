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

/** { config, updated_at } of the live site in Supabase. */
export async function fromSupabase() {
  if (process.env.PRERENDER_DATA) { const fs = await import('node:fs'); return JSON.parse(fs.readFileSync(process.env.PRERENDER_DATA, 'utf8')); } // local tests
  let last;
  for (let i = 0; i < 3; i++) {
    try {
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
