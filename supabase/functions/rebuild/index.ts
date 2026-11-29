/* Supabase edge function "rebuild": studio → Site care → Search and sharing → "Update now", and the quiet call
   the studio makes right after every Publish. It asks GitHub to run the "Test and deploy to GitHub Pages" workflow,
   which rebuilds the static pages with the content just published.

   Optional: without it the workflow still checks for a new Publish every 15 minutes by itself.
   Setup (free): a fine-grained GitHub token with access to only the Dorma repository and the permission
   "Actions: Read and write", saved in Supabase → Edge Functions → Secrets as DORMA_GITHUB_TOKEN.
   DORMA_GITHUB_REPO (default omarhamad1974/Dorma) and DORMA_GITHUB_WORKFLOW (default pages.yml) can override.

   Only signed-in studio editors may call it (public.is_editor(), checked with their own sign-in).
   POST { action: "run" | "status" } → { ok, configured, message? }. Deployed by the "Supabase" workflow. */
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => reply({ ok: false, code, message, ...extra });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('method', 'Use POST.');
  const auth = req.headers.get('Authorization') || '', apikey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!/^Bearer\s+\S+/.test(auth) || !apikey) return fail('signed_out', 'Sign in to the studio first.');
  const sb = createClient(Deno.env.get('SUPABASE_URL') || '', apikey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: editor, error } = await sb.rpc('is_editor');
  if (error || editor !== true) return fail('not_editor', 'Only studio editors can update the static pages.');

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty body: run */ }
  const token = Deno.env.get('DORMA_GITHUB_TOKEN') || '';
  const repo = Deno.env.get('DORMA_GITHUB_REPO') || 'omarhamad1974/Dorma';
  const workflow = Deno.env.get('DORMA_GITHUB_WORKFLOW') || 'pages.yml';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w.-]+$/.test(workflow)) return fail('setup', 'The repository settings of the rebuild service are not valid.');
  if (body.action === 'status') return reply({ ok: true, configured: !!token });
  if (!token) return fail('setup', 'Instant updates are not set up yet. The site checks for a new Publish every 15 minutes by itself.', { configured: false });

  const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'dorma-studio' },
    body: JSON.stringify({ ref: 'main' }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!res) return fail('github_down', "Couldn't reach GitHub. Try again in a moment.", { configured: true });
  if (res.status === 204) return reply({ ok: true, configured: true, message: 'GitHub is rebuilding the static pages. They are live in about 3 minutes.' });
  const text = (await res.text()).slice(0, 200);
  if (res.status === 401 || res.status === 403 || res.status === 404) return fail('token', 'GitHub refused the token (' + res.status + '). Check that DORMA_GITHUB_TOKEN has "Actions: Read and write" on the Dorma repository and has not expired.', { configured: true });
  return fail('github', 'GitHub answered ' + res.status + ': ' + text, { configured: true });
});
