/* Supabase edge function "team": studio → Team (owner only).
   Creating a sign-in account, setting a password, turning an account off or on needs the service role key,
   which Supabase gives every edge function as SUPABASE_SERVICE_ROLE_KEY. It never reaches the browser or the repo.
   Every call first checks, with the caller's own sign-in, that the caller is an active owner (public.is_owner()).
   Roles and what each role may do are enforced by the database (migration 0010), not here.

   Actions (POST JSON { action, ... }):
     list                                   members with their sign-in email, role, last sign-in, on/off
     add      { email, name, role, password?, invite? }   new studio member (or an existing account gets studio access)
     update   { user_id, role?, name?, disabled? }         change a member; disabled also blocks their sign-in
     password { user_id, password }                        set a new password
     login    { user_id, email }                           change what they sign in with (a username is <name>@team.invalid)
     remove   { user_id }                                  takes studio access away (the sign-in account stays, turned off)
   Deployed by the "Supabase" GitHub workflow on merge to main. */
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (code: string, message: string) => reply({ ok: false, code, message });
const emailOk = (e: unknown) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim()) && e.length <= 200;
const passOk = (p: unknown) => typeof p === 'string' && p.length >= 10 && p.length <= 72;
const idOk = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v);
const roleOk = (v: unknown) => typeof v === 'string' && /^[a-z][a-z0-9-]{1,30}$/.test(v);
const untilOk = (v: unknown) => typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v); // a guest's end date (the database keeps it to guests)
const FOREVER = '876000h'; // 100 years: how Supabase turns a sign-in off

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('method', 'Use POST.');
  const url = Deno.env.get('SUPABASE_URL') || '', service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const auth = req.headers.get('Authorization') || '', apikey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!url || !service) return fail('setup', 'The team service is missing its Supabase settings.');
  if (!/^Bearer\s+\S+/.test(auth) || !apikey) return fail('signed_out', 'Sign in to the studio first.');

  /* who is asking: an active owner? (checked with their own sign-in) */
  const me = createClient(url, apikey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: who } = await me.auth.getUser();
  const { data: owner, error: ownerErr } = await me.rpc('is_owner');
  if (ownerErr || owner !== true || !who?.user) return fail('not_owner', 'Only the owner can manage the team.');
  const myId = who.user.id;

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail('bad_request', 'The request was not readable.'); }
  const action = String(body.action || '');

  if (action === 'list') {
    const { data: rows, error } = await admin.from('editors').select('user_id, email, name, role, disabled, added_at, expires_at').order('added_at');
    if (error) return fail('db', error.message);
    const out = [];
    for (const r of rows || []) {
      const { data: u } = await admin.auth.admin.getUserById(r.user_id);
      out.push({ ...r, email: u?.user?.email || r.email, last_sign_in_at: u?.user?.last_sign_in_at || null, created_at: u?.user?.created_at || r.added_at, me: r.user_id === myId });
    }
    return reply({ ok: true, members: out });
  }

  if (action === 'add') {
    const email = String(body.email || '').trim().toLowerCase(), name = String(body.name || '').trim().slice(0, 80), role = body.role;
    if (!emailOk(email)) return fail('bad_email', 'That email address doesn\'t look right.');
    if (!roleOk(role)) return fail('bad_role', 'Pick a role.');
    const { data: r } = await admin.from('studio_roles').select('id').eq('id', role).maybeSingle();
    if (!r) return fail('bad_role', 'That role no longer exists.');
    const invite = body.invite === true, password = body.password;
    if (!invite && !passOk(password)) return fail('bad_password', 'The password needs 10 to 72 characters.');
    /* an account with this email already? (for example a member removed earlier) */
    let userId = '';
    for (let page = 1; page <= 20 && !userId; page++) {
      const { data: l, error: le } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (le) return fail('auth', le.message);
      const hit = l.users.find((u) => (u.email || '').toLowerCase() === email); if (hit) userId = hit.id;
      if (l.users.length < 200) break;
    }
    if (!userId) {
      if (invite) {
        const redirectTo = typeof body.redirect === 'string' && /^https:\/\//.test(body.redirect) ? body.redirect : undefined;
        const { data: c, error: ce } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo, data: { name } });
        if (ce) return fail('auth', /rate|limit/i.test(ce.message) ? 'Supabase\'s free email sending is busy (a few emails an hour). Set a password instead and send it yourself.' : ce.message);
        userId = c.user.id;
      } else {
        const { data: c, error: ce } = await admin.auth.admin.createUser({ email, password: password as string, email_confirm: true, user_metadata: { name } });
        if (ce) return fail('auth', ce.message);
        userId = c.user.id;
      }
    } else {
      const patch: Record<string, unknown> = { ban_duration: 'none' };
      if (!invite && passOk(password)) patch.password = password;
      await admin.auth.admin.updateUserById(userId, patch);
    }
    const { error: ie } = await admin.from('editors').upsert({ user_id: userId, role, email, name, disabled: false, added_by: myId, ...(untilOk(body.until) ? { expires_at: body.until } : {}) });
    if (ie) return fail('db', ie.message);
    return reply({ ok: true, user_id: userId, invited: invite });
  }

  const target = body.user_id;
  if (!idOk(target)) return fail('bad_request', 'Which member?');
  const { data: row } = await admin.from('editors').select('user_id, role, disabled').eq('user_id', target).maybeSingle();
  if (!row) return fail('missing', 'That member is no longer on the team.');
  const otherOwners = async () => {
    const { count } = await admin.from('editors').select('user_id', { count: 'exact', head: true }).eq('role', 'owner').eq('disabled', false).neq('user_id', target);
    return count || 0;
  };

  if (action === 'update') {
    const patch: Record<string, unknown> = {};
    if (body.role !== undefined) { if (!roleOk(body.role)) return fail('bad_role', 'Pick a role.'); patch.role = body.role; }
    if (body.name !== undefined) patch.name = String(body.name).trim().slice(0, 80);
    if (untilOk(body.until)) patch.expires_at = body.until;
    if (body.disabled !== undefined) patch.disabled = body.disabled === true;
    if (target === myId && (patch.disabled === true || (patch.role && patch.role !== 'owner'))) return fail('self', 'You can\'t turn off or demote your own account.');
    if (row.role === 'owner' && (patch.disabled === true || (patch.role && patch.role !== 'owner')) && !(await otherOwners())) return fail('last_owner', 'The team needs at least one owner.');
    const { error } = await admin.from('editors').update(patch).eq('user_id', target);
    if (error) return fail('db', error.message);
    if (patch.disabled !== undefined) await admin.auth.admin.updateUserById(target as string, { ban_duration: patch.disabled ? FOREVER : 'none' });
    return reply({ ok: true });
  }

  if (action === 'password') {
    if (!passOk(body.password)) return fail('bad_password', 'The password needs 10 to 72 characters.');
    const { error } = await admin.auth.admin.updateUserById(target as string, { password: body.password as string });
    return error ? fail('auth', error.message) : reply({ ok: true });
  }

  if (action === 'login') {
    if (target === myId) return fail('self', 'You can\'t change your own sign-in here.');
    const email = String(body.email || '').trim().toLowerCase();
    if (!emailOk(email)) return fail('bad_email', 'That email or username doesn\'t look right.');
    const { error } = await admin.auth.admin.updateUserById(target as string, { email, email_confirm: true });
    if (error) return fail('auth', /already|exists|registered/i.test(error.message) ? 'Another account already uses that email or username.' : error.message);
    const { error: de } = await admin.from('editors').update({ email }).eq('user_id', target);
    return de ? fail('db', de.message) : reply({ ok: true });
  }

  if (action === 'remove') {
    if (target === myId) return fail('self', 'You can\'t remove yourself.');
    if (row.role === 'owner' && !(await otherOwners())) return fail('last_owner', 'The team needs at least one owner.');
    const { error } = await admin.from('editors').delete().eq('user_id', target);
    if (error) return fail('db', error.message);
    await admin.auth.admin.updateUserById(target as string, { ban_duration: FOREVER });
    return reply({ ok: true });
  }

  return fail('bad_request', 'Unknown action.');
});
