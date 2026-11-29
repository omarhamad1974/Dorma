/* Scheduled check (every 15 minutes, .github/workflows/pages.yml): rebuild the static pages when there was a
   Publish since the last build, or a blog post's "Show from" / "Hide after" time has passed since then.
   Writes build=true|false to $GITHUB_OUTPUT. Run with: npx vite-node scripts/check-rebuild.mjs */
import { appendFileSync } from 'node:fs';
import { fromSupabase, stampOnSite } from './livedata.mjs';
import { needsRebuild } from '../src/studio/seo.js';

const out = (v, why) => { console.log((v ? 'Rebuild: ' : 'No rebuild: ') + why); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `build=${v}\n`); };
const deployed = await stampOnSite();
let live = null;
try { live = await fromSupabase(); } catch (e) { console.log('Supabase did not answer: ' + e.message); }
if (!live) out(false, 'Supabase unreachable; the copy on the site stays');
else { const r = needsRebuild(deployed, live.updated_at, live.config); out(r.yes, r.why); }
