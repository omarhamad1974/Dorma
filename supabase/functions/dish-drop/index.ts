/* Supabase edge function "dish-drop": files from a guest link of the Dish of the Day board (the page #drop/<token>).

   A guest has no account. The link's secret (36 letters and digits) is checked on every call by the database functions
   in 0031_dish_of_the_day.sql, which only this function may call. A guest can add files for one task and nothing else:
   no list of files comes back, and nothing about the board but the task's title and the message written for them.

   Actions (POST JSON):
     open  → { token } the page's words and how much room is left
     start → { token, name, type, size, by } a one-time upload address for one file (Supabase signed upload)
     done  → { token, id } checks what arrived; a file of another kind or size is removed again
   For a signed-in member of the board (0032_board_only_accounts.sql), checked with their own sign-in:
     member-start → { task, name, type, size }    member-done → { id }    member-remove → { id }
   For a signed-in guest (role "guest", until its end date): images or links into a category
     guest-start → { category, name, type, size }   guest-link → { category, url, name }   guest-done → { id } */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const BUCKET = 'media';
type Answer = { ok: boolean; code?: string; id?: string; path?: string; drop?: string };

/** A one-time upload address for the file just noted. */
async function address(db: SupabaseClient, a: Answer): Promise<Response> {
  if (!a.ok || !a.path) return reply(a);
  const { data: up, error } = await db.storage.from(BUCKET).createSignedUploadUrl(a.path);
  if (error || !up) { await db.from('dish_files').delete().eq('id', a.id as string); return reply({ ok: false, code: 'setup' }); }
  return reply({ ok: true, id: a.id, path: up.path, upload: up.token });
}
async function arrived(db: SupabaseClient, a: Answer): Promise<Response> {
  if (a.drop) await db.storage.from(BUCKET).remove([a.drop]);
  return reply({ ok: a.ok, code: a.code });
}

/** Someone signed in: a member of the board (their role must hold Dish of the Day: Edit) or a guest (the database checks the role and its end date). */
async function member(req: Request, body: Record<string, unknown>, url: string, service: string): Promise<Response> {
  const auth = req.headers.get('Authorization') || '', opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const me = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') || '', { ...opts, global: { headers: { Authorization: auth } } });
  const { data: who } = await me.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  if (!who?.user) return reply({ ok: false, code: 'signed_out' });
  const action = String(body.action), guest = action.startsWith('guest-');
  if (!guest) {
    const { data: may } = await me.rpc('can', { p_area: 'dish', p_need: 'edit' });
    if (may !== true) return reply({ ok: false, code: 'not_allowed' });
  }
  const db = createClient(url, service, opts);
  const file = { p_user: who.user.id, p_name: String(body.name || '').slice(0, 200), p_mime: String(body.type || ''), p_bytes: Math.round(Number(body.size) || 0) };
  const { data, error } = action === 'member-start' ? await db.rpc('dish_member_take', { ...file, p_task: String(body.task || '') })
    : action === 'guest-start' ? await db.rpc('dish_guest_take', { ...file, p_category: String(body.category || '') })
    : action === 'guest-link' ? await db.rpc('dish_guest_take', { ...file, p_mime: '', p_bytes: 0, p_category: String(body.category || ''), p_url: String(body.url || ' ').slice(0, 2001) })
    : action === 'member-remove' ? await db.rpc('dish_member_remove', { p_id: String(body.id || '') })
    : /-done$/.test(action) ? await db.rpc('dish_member_done', { p_user: who.user.id, p_id: String(body.id || '') }) : { data: null, error: true };
  if (error) return reply({ ok: false, code: 'setup' });
  return /-start$/.test(action) ? address(db, data as Answer) : arrived(db, data as Answer);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ ok: false, code: 'method' });
  const url = Deno.env.get('SUPABASE_URL') || '', service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!url || !service) return reply({ ok: false, code: 'setup' });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ ok: false, code: 'bad' }); }
  if (/^(member|guest)-/.test(String(body?.action || ''))) return member(req, body, url, service);
  const token = String(body?.token || '');
  if (!/^[0-9a-f]{36}$/.test(token)) return reply({ ok: false, code: 'missing' });
  const db = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

  if (body.action === 'open') {
    const { data, error } = await db.rpc('dish_drop_open', { p_token: token });
    if (error) return reply({ ok: false, code: 'setup' });
    if ((data as Answer).ok) { // tidy up uploads that were started and never finished
      const { data: old } = await db.rpc('dish_drop_sweep');
      if (Array.isArray(old) && old.length) await db.storage.from(BUCKET).remove(old as string[]);
    }
    return reply(data as Answer);
  }
  if (body.action === 'start') {
    const { data, error } = await db.rpc('dish_drop_take', {
      p_token: token, p_name: String(body.name || '').slice(0, 200), p_mime: String(body.type || ''),
      p_bytes: Math.round(Number(body.size) || 0), p_by: String(body.by || '').slice(0, 80),
    });
    return error ? reply({ ok: false, code: 'setup' }) : address(db, data as Answer);
  }
  if (body.action === 'done') {
    const { data, error } = await db.rpc('dish_drop_done', { p_token: token, p_id: String(body.id || '') });
    return error ? reply({ ok: false, code: 'setup' }) : arrived(db, data as Answer);
  }
  return reply({ ok: false, code: 'bad' });
});
