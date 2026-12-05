/* Supabase edge function "deliver": studio → Site care → Client hosting (owner only).
   The "Basic build" for a client's own hosting. It starts the GitHub workflow "Deliver to client hosting"
   (.github/workflows/deliver.yml) and keeps each client's FTP/SFTP login as an encrypted GitHub Actions secret
   (DELIVER_<ID>), so the password never sits in Supabase, the studio or the repository.

   Uses the same token as the "rebuild" function: Supabase secret DORMA_GITHUB_TOKEN, a fine-grained GitHub token for
   the Dorma repository with "Actions: Read and write" (to start builds) and, for uploads, "Secrets: Read and write"
   (to save logins). DORMA_GITHUB_REPO (default omarhamad1974/Dorma) can override the repository.

   POST JSON { action, ... } → { ok, code?, message?, ... }
     status                                  { configured, secretsOk, logins: { DELIVER_X: updated_at } }
     run    { id, url, upload, clean }       starts the workflow (upload: zip | ftp | ftps | sftp)
     login  { id, method, host, port, user, password, dir, verify }   saves the login secret
     forget { id }                           deletes the login secret
   Deployed by the "Supabase" GitHub workflow on merge to main. */
import { createClient } from 'npm:@supabase/supabase-js@2';
// @ts-types="npm:@types/libsodium-wrappers@0.7.14"
import sodium from 'npm:libsodium-wrappers@0.7.15';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => reply({ ok: false, code, message, ...extra });

const METHODS = ['zip', 'ftp', 'ftps', 'sftp'];
const siteOk = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(v) && !['dorma', 'live', 'draft', 'admin'].includes(v);
const idOk = (v: unknown): v is string => typeof v === 'string' && /^[a-z][a-z0-9-]{1,29}$/.test(v) && !v.endsWith('-') && !v.includes('--');
const urlOk = (v: unknown): v is string => typeof v === 'string' && v.length <= 200 && /^https?:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]+)?(\/[A-Za-z0-9._~%/-]*)?$/.test(v);
const secretName = (id: string) => 'DELIVER_' + id.toUpperCase().replace(/-/g, '_');
const dirOk = (d: string) => /^[A-Za-z0-9_.@+ /-]*$/.test(d) && !d.includes('..');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('method', 'Use POST.');
  const auth = req.headers.get('Authorization') || '', apikey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!/^Bearer\s+\S+/.test(auth) || !apikey) return fail('signed_out', 'Sign in to the studio first.');
  const sb = createClient(Deno.env.get('SUPABASE_URL') || '', apikey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: owner, error } = await sb.rpc('is_owner');
  if (error || owner !== true) return fail('not_owner', 'Only the studio owner can deliver the site to client hosting.');

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const token = Deno.env.get('DORMA_GITHUB_TOKEN') || '';
  const repo = Deno.env.get('DORMA_GITHUB_REPO') || 'omarhamad1974/Dorma';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return fail('setup', 'The repository setting of the delivery service is not valid.');
  const gh = (path: string, init: RequestInit = {}) => fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'dorma-studio', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const refused = (res: Response, what: string) => res.status === 401 || res.status === 403 || res.status === 404
    ? fail('token', `GitHub refused the token (${res.status}). ${what}`, { configured: true })
    : fail('github', `GitHub answered ${res.status}.`, { configured: true });
  const down = () => fail('github_down', "Couldn't reach GitHub. Try again in a moment.", { configured: true });

  if (!token) return fail('setup', 'Client hosting needs a one-time GitHub token setup (see the steps in the studio).', { configured: false });
  const action = body.action;

  if (action === 'status') {
    const res = await gh('/actions/secrets?per_page=100');
    if (!res) return reply({ ok: true, configured: true, secretsOk: false, logins: {} });
    if (!res.ok) return reply({ ok: true, configured: true, secretsOk: false, logins: {} });
    const d = await res.json() as { secrets?: Array<{ name: string; updated_at: string }> };
    const logins: Record<string, string> = {};
    for (const s of d.secrets || []) if (s.name.startsWith('DELIVER_')) logins[s.name] = s.updated_at;
    return reply({ ok: true, configured: true, secretsOk: true, logins });
  }

  if (action === 'run') {
    const { id, url, upload } = body;
    if (!idOk(id)) return fail('input', 'The client id is not valid.');
    if (!urlOk(url)) return fail('input', "The client's address must look like https://www.client.com/");
    if (typeof upload !== 'string' || !METHODS.includes(upload)) return fail('input', 'Choose how to deliver.');
    const site = body.site ? String(body.site) : '';
    if (site && !siteOk(site)) return fail('input', 'That site name is not valid.');
    const res = await gh('/actions/workflows/deliver.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { target: id, site_url: url, upload, clean: body.clean === true, site } }) });
    if (!res) return down();
    if (res.status === 204) return reply({ ok: true, configured: true, message: upload === 'zip' ? 'GitHub is building the site. The ZIP is ready in about 4 minutes.' : 'GitHub is building and uploading the site. It is on the client\'s hosting in about 5 minutes.' });
    if (res.status === 422) return fail('github', 'GitHub did not start it (' + (await res.text()).slice(0, 160) + '). Is the "Deliver to client hosting" workflow on the main branch?', { configured: true });
    return refused(res, 'Check that DORMA_GITHUB_TOKEN has "Actions: Read and write" on the Dorma repository and has not expired.');
  }

  if (action === 'login') {
    const { id, method, host, user, password } = body;
    const port = Number(body.port) || 0, dir = typeof body.dir === 'string' ? body.dir.trim().replace(/^\/+|\/+$/g, '') || '.' : '.';
    if (!idOk(id)) return fail('input', 'The client id is not valid.');
    if (typeof method !== 'string' || !['ftp', 'ftps', 'sftp'].includes(method)) return fail('input', 'Choose FTP, FTPS or SFTP.');
    if (typeof host !== 'string' || !/^[A-Za-z0-9.-]+\.[A-Za-z0-9-]+$/.test(host.trim())) return fail('input', 'The server name is not valid.');
    if (typeof user !== 'string' || !/^[A-Za-z0-9_.@+=-]+$/.test(user.trim())) return fail('input', 'The user name is not valid.');
    if (typeof password !== 'string' || !password || password.length > 200) return fail('input', 'Type the password.');
    if (port < 0 || port > 65535 || !dirOk(dir)) return fail('input', 'The port or folder is not valid.');
    const keyRes = await gh('/actions/secrets/public-key');
    if (!keyRes) return down();
    if (!keyRes.ok) return refused(keyRes, 'Saving upload logins needs the token permission "Secrets: Read and write" as well.');
    const { key, key_id } = await keyRes.json() as { key: string; key_id: string };
    await sodium.ready;
    const value = JSON.stringify({ method, host: host.trim(), port, user: user.trim(), password, dir, verify: body.verify !== false });
    const sealed = sodium.crypto_box_seal(sodium.from_string(value), sodium.from_base64(key, sodium.base64_variants.ORIGINAL));
    const res = await gh('/actions/secrets/' + secretName(id), { method: 'PUT', body: JSON.stringify({ encrypted_value: sodium.to_base64(sealed, sodium.base64_variants.ORIGINAL), key_id }) });
    if (!res) return down();
    if (res.status === 201 || res.status === 204) return reply({ ok: true, configured: true, message: 'Login saved on GitHub, encrypted. Only the delivery workflow can read it.' });
    return refused(res, 'Saving upload logins needs the token permission "Secrets: Read and write" as well.');
  }

  if (action === 'forget') {
    if (!idOk(body.id)) return fail('input', 'The client id is not valid.');
    const res = await gh('/actions/secrets/' + secretName(body.id), { method: 'DELETE' });
    if (!res) return down();
    if (res.status === 204 || res.status === 404) return reply({ ok: true, configured: true, message: 'Login removed from GitHub.' });
    return refused(res, 'Removing upload logins needs the token permission "Secrets: Read and write".');
  }

  return fail('input', 'Unknown action.');
});
