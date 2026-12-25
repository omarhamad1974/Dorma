/* Supabase edge function "dish-drop": files from a guest link of the Dish of the Day board (the page #drop/<token>).

   A guest has no account. The link's secret (36 letters and digits) is checked on every call by the database functions
   in 0031_dish_of_the_day.sql, which only this function may call. A guest can add files for one task and nothing else:
   no list of files comes back, and nothing about the board but the task's title and the message written for them.

   Actions (POST JSON):
     open  → { token } the page's words and how much room is left
     start → { token, name, type, size, by } a one-time upload address for one file (Supabase signed upload)
     done  → { token, id } checks what arrived; a file of another kind or size is removed again */
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const BUCKET = 'media';
type Answer = { ok: boolean; code?: string; id?: string; path?: string; drop?: string };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ ok: false, code: 'method' });
  const url = Deno.env.get('SUPABASE_URL') || '', service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!url || !service) return reply({ ok: false, code: 'setup' });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ ok: false, code: 'bad' }); }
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
    if (error) return reply({ ok: false, code: 'setup' });
    const a = data as Answer;
    if (!a.ok || !a.path) return reply(a);
    const { data: up, error: bad } = await db.storage.from(BUCKET).createSignedUploadUrl(a.path);
    if (bad || !up) { await db.from('dish_files').delete().eq('id', a.id as string); return reply({ ok: false, code: 'setup' }); }
    return reply({ ok: true, id: a.id, path: up.path, upload: up.token });
  }
  if (body.action === 'done') {
    const { data, error } = await db.rpc('dish_drop_done', { p_token: token, p_id: String(body.id || '') });
    if (error) return reply({ ok: false, code: 'setup' });
    const a = data as Answer;
    if (a.drop) await db.storage.from(BUCKET).remove([a.drop]);
    return reply({ ok: a.ok, code: a.code });
  }
  return reply({ ok: false, code: 'bad' });
});
