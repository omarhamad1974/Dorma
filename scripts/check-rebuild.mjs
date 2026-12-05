/* Scheduled check (every 15 minutes, .github/workflows/pages.yml): rebuild the static pages when there was a
   Publish since the last build (Dorma's or another site's), or a blog post's "Show from" / "Hide after" time has passed since then.
   Writes build=true|false to $GITHUB_OUTPUT. Run with: npx vite-node scripts/check-rebuild.mjs */
import { appendFileSync } from 'node:fs';
import { fromSupabase, stampOnSite, publishedSites, SITE_URL } from './livedata.mjs';
import { sitesChanged } from '../src/studio/sitekits.js';
import { needsRebuild } from '../src/studio/seo.js';

const out = (v, why) => { console.log((v ? 'Rebuild: ' : 'No rebuild: ') + why); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `build=${v}\n`); };
const deployed = await stampOnSite();
let live = null;
try { live = await fromSupabase(); } catch (e) { console.log('Supabase did not answer: ' + e.message); }
if (!live) out(false, 'Supabase unreachable; the copy on the site stays');
else {
  const r = needsRebuild(deployed, live.updated_at, live.config);
  if (r.yes) out(true, r.why);
  else { // the other sites (Site care → Sites and kits): a Publish, a new site or one taken off line since the last build
    let now = [], built = null;
    try { now = await publishedSites(); } catch (e) { console.log('Sites list did not answer: ' + e.message); }
    try { const res = await fetch(SITE_URL + 'sites.json?t=' + Date.now(), { signal: AbortSignal.timeout(20000) }); built = res.ok ? await res.json() : null; } catch { built = null; }
    const why = sitesChanged(built, now);
    out(!!why, why || r.why);
  }
}
