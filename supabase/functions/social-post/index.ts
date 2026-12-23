/* Supabase edge function "social-post": studio → Social → Post now, through Buffer's free plan.

   The owner pastes a Buffer key once (Social settings → Connections). It is kept in public.social_connection, which
   no studio account can read; the browser never gets it back. Migration 0029.

   Actions (POST JSON, signed-in studio accounts only):
     status      → is Buffer connected, which pages, may this account post           (Social: view)
     connect     → { key } checks the key with Buffer, saves it with the pages       (owner)
     refresh     → reads the pages again; posts nothing                              (Social: publish)
     pick        → { platform, channelId } which page to use when there are several  (owner)
     disconnect  → forgets the key                                                   (owner)
     send        → { entryId, platform, text, image?, alt?, story? } posts it NOW    (Social: publish)
     check       → { entryId } what became of it                                     (Social: view)
     release     → { entryId } "I looked, it did not go out": allows another try      (Social: publish)

   A calendar entry goes out once: the row in social_sends is made first, and a unique index refuses a second one.
   When Buffer gives no clear answer the row becomes "unsure" and nothing is sent again until a person has looked. */
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  API_URL, UPLOAD_URL, Q_ACCOUNT, Q_CHANNELS, Q_POST, M_CREATE, NAME, PLATFORMS, type Channel, type Platform,
  apiProblem, cleanKey, createInput, pickChannels, postProblem, readChannels, readCreated, readPost, uploadHeaders,
} from './buffer.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => reply({ ok: false, code, message, ...extra });
const MAX_IMAGE = 8 * 1024 * 1024;
const STUCK_MS = 3 * 60_000;
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Answer = { status: number; body: unknown }; // status 0: no answer at all
async function ask(key: string, query: string, input?: unknown, ms = 20_000): Promise<Answer> {
  try {
    const res = await fetch(API_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ query, variables: input ? { input } : {} }), signal: AbortSignal.timeout(ms),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  } catch { return { status: 0, body: null }; }
}
const data = (a: Answer, k: string): unknown => (a.body as { data?: Record<string, unknown> } | null)?.data?.[k];

/** The organisation with pages on it, and its pages. */
async function readPages(key: string, wantOrg = ''): Promise<{ org?: { id: string; name: string }; channels: Channel[]; error: string }> {
  const acc = await ask(key, Q_ACCOUNT), bad = apiProblem(acc.status, acc.body);
  if (bad) return { channels: [], error: bad };
  const orgs = ((data(acc, 'account') as { organizations?: { id: string; name?: string }[] })?.organizations || []).filter((o) => o?.id);
  orgs.sort((a, b) => Number(b.id === wantOrg) - Number(a.id === wantOrg));
  let first: { id: string; name: string } | undefined;
  for (const o of orgs.slice(0, 5)) {
    const org = { id: o.id, name: o.name || '' };
    first = first || org;
    const ch = await ask(key, Q_CHANNELS, { organizationId: o.id }), no = apiProblem(ch.status, ch.body);
    if (no) return { channels: [], error: no };
    const channels = readChannels(data(ch, 'channels'));
    if (channels.length) return { org, channels, error: '' };
  }
  return first ? { org: first, channels: [], error: '' } : { channels: [], error: 'This Buffer account has no organisation yet. Finish setting up Buffer first.' };
}

/** Sends the picture to Buffer's own storage; returns its asset id. */
async function uploadPicture(key: string, orgId: string, bytes: Uint8Array): Promise<{ id: string; error: string }> {
  try {
    const res = await fetch(UPLOAD_URL, { method: 'POST', headers: uploadHeaders(key, orgId, bytes.length, 'post.jpg'), body: bytes as unknown as BodyInit, signal: AbortSignal.timeout(60_000) });
    const body = await res.json().catch(() => null);
    const id = (body as { id?: string } | null)?.id || '';
    return id && res.ok ? { id, error: '' } : { id: '', error: apiProblem(res.status, body, 'upload') || 'Buffer took the picture but gave nothing back. Try again.' };
  } catch { return { id: '', error: 'The picture did not reach Buffer. Try again.' }; }
}

const decode = (v: unknown): Uint8Array | null => {
  if (typeof v !== 'string' || !v) return null;
  try { return Uint8Array.from(atob(v), (c) => c.charCodeAt(0)); } catch { return null; }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('method', 'Use POST.');
  const url = Deno.env.get('SUPABASE_URL') || '', service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const auth = req.headers.get('Authorization') || '', apikey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!url || !service) return fail('setup', 'The posting service is missing its Supabase settings.');
  if (!/^Bearer\s+\S+/.test(auth) || !apikey) return fail('signed_out', 'Sign in to the studio first.');

  /* who is asking, checked with their own sign-in */
  const me = createClient(url, apikey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const [{ data: view, error: viewErr }, { data: publish }, { data: owner }, { data: who }] = await Promise.all([
    me.rpc('can', { p_area: 'social', p_need: 'view' }), me.rpc('can', { p_area: 'social', p_need: 'publish' }), me.rpc('is_owner'), me.auth.getUser(),
  ]);
  if (viewErr || view !== true || !who?.user) return fail('not_allowed', 'Your account does not have access to Social.');
  const canPost = publish === true, isOwner = owner === true, uid = who.user.id;

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail('bad_request', 'The request was not readable.'); }
  const action = String(body.action || '');
  const db = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: con, error: conErr } = await db.from('social_connection').select('*').eq('id', 'buffer').maybeSingle();
  if (conErr) return fail('no_table', 'The database part of posting is not set up yet.');

  type Con = { org_name: string; channels: Channel[]; picks: Partial<Record<Platform, string>>; updated_at: string };
  const show = (c: Con | null) => ({
    ok: true, connected: !!c, canPost, owner: isOwner, orgName: c?.org_name || '', checkedAt: c?.updated_at || '',
    channels: c ? c.channels : [], picks: c ? c.picks : {},
  });

  if (action === 'status') return reply(show(con as Con | null));

  if (action === 'connect') {
    if (!isOwner) return fail('not_owner', 'Only the owner can connect Buffer.');
    const key = cleanKey(body.key);
    if (!key) return fail('bad_key', 'That does not look like a Buffer key. Copy the whole key and paste it again.');
    const got = await readPages(key);
    if (got.error || !got.org) return fail('buffer', got.error);
    const row = { id: 'buffer', secret: key, org_id: got.org.id, org_name: got.org.name, channels: got.channels, picks: pickChannels(got.channels, con?.picks), updated_at: new Date().toISOString(), updated_by: uid };
    const { error } = await db.from('social_connection').upsert(row);
    return error ? fail('db', 'The connection could not be saved. Try again.') : reply(show(row));
  }

  if (action === 'disconnect') {
    if (!isOwner) return fail('not_owner', 'Only the owner can disconnect Buffer.');
    const { error } = await db.from('social_connection').delete().eq('id', 'buffer');
    return error ? fail('db', 'Could not disconnect. Try again.') : reply(show(null));
  }

  const entryId = String(body.entryId || '');
  const okEntry = /^[\w:.-]{1,80}$/.test(entryId);
  const lastSend = async () => (await db.from('social_sends').select('*').eq('entry_id', entryId).order('created_at', { ascending: false }).limit(1).maybeSingle()).data;
  const update = async (id: string, v: Record<string, unknown>) => (await db.from('social_sends').update({ ...v, updated_at: new Date().toISOString() }).eq('id', id).select('*').maybeSingle()).data;
  // deno-lint-ignore no-explicit-any
  const send = (r: any) => reply({ ok: true, send: r ? { status: r.status, url: r.url, error: r.error, bufferId: r.buffer_id, at: r.created_at } : null });

  if (action === 'release') {
    if (!canPost) return fail('not_allowed', 'Your role may not post publicly.');
    if (!okEntry) return fail('bad_request', 'Which post?');
    const r = await lastSend();
    return send(r && r.status === 'unsure' ? await update(r.id, { status: 'failed', error: 'Checked by hand: it did not go out.' }) : r);
  }

  if (action === 'check') {
    if (!okEntry) return fail('bad_request', 'Which post?');
    let r = await lastSend();
    if (r && r.status === 'sending') {
      if (r.buffer_id && con) {
        const a = await ask(con.secret, Q_POST, { id: r.buffer_id });
        if (!apiProblem(a.status, a.body)) { const p = readPost(a.body); if (p.state !== 'sending') r = await update(r.id, { status: p.state, url: p.url, error: p.error }) || r; }
      } else if (Date.now() - Date.parse(r.created_at) > STUCK_MS) r = await update(r.id, { status: 'unsure', error: 'No answer came back from Buffer.' }) || r;
    }
    return send(r);
  }

  if (!con) return fail('not_connected', 'Buffer is not connected yet. The owner connects it in Social settings → Connections.');

  if (action === 'pick') {
    if (!isOwner) return fail('not_owner', 'Only the owner can choose the page.');
    const c = (con.channels as Channel[]).find((x) => x.id === body.channelId && x.platform === body.platform);
    if (!c) return fail('bad_request', 'That page is not in the list any more. Check the pages again.');
    const picks = { ...con.picks, [c.platform]: c.id };
    const { error } = await db.from('social_connection').update({ picks }).eq('id', 'buffer');
    return error ? fail('db', 'Could not save the choice. Try again.') : reply(show({ ...con, picks }));
  }

  if (!canPost) return fail('not_allowed', 'Your role may not post publicly. The owner can allow it in Team → Roles (Social: Publish).');

  if (action === 'refresh') {
    const got = await readPages(con.secret, con.org_id);
    if (got.error || !got.org) return fail('buffer', got.error);
    const v = { org_id: got.org.id, org_name: got.org.name, channels: got.channels, picks: pickChannels(got.channels, con.picks), updated_at: new Date().toISOString() };
    const { error } = await db.from('social_connection').update(v).eq('id', 'buffer');
    return error ? fail('db', 'Could not save the pages. Try again.') : reply(show({ ...con, ...v }));
  }

  if (action === 'send') {
    const platform = String(body.platform || '') as Platform, text = String(body.text || '').trim(), story = body.story === true;
    if (!okEntry || !PLATFORMS.includes(platform)) return fail('bad_request', 'The post was not readable.');
    const bytes = decode(body.image);
    if (body.image && (!bytes || bytes[0] !== 0xff || bytes[1] !== 0xd8)) return fail('bad_picture', 'The picture was not readable.');
    if (bytes && bytes.length > MAX_IMAGE) return fail('bad_picture', 'The picture is larger than 8 MB.');
    const wrong = postProblem(platform, text, !!bytes, story);
    if (wrong) return fail('bad_post', wrong);
    const ch = (con.channels as Channel[]).find((c) => c.id === con.picks[platform]);
    if (!ch) return fail('no_page', `No ${NAME[platform]} page is connected in Buffer yet.`);
    if (!ch.ok) return fail('no_page', ch.why);

    /* claim the entry first: a second press, tab or device stops here */
    const { data: row, error } = await db.from('social_sends').insert({ entry_id: entryId, platform, created_by: uid }).select('*').single();
    if (error) return error.code === '23505' ? fail('already', 'This post has already been sent, or is on its way.', { send: await lastSend() }) : fail('db', 'The post could not be started. Nothing was sent.');

    let asset = '';
    if (bytes) {
      const up = await uploadPicture(con.secret, con.org_id, bytes);
      if (up.error) return send(await update(row.id, { status: 'failed', error: up.error }));
      asset = up.id;
    }
    const a = await ask(con.secret, M_CREATE, createInput(platform, ch.id, text, asset, String(body.alt || '').slice(0, 400), story), 45_000);
    const made = readCreated(a.status, a.body);
    if (!made.id) return send(await update(row.id, { status: made.unsure ? 'unsure' : 'failed', error: made.error }));
    let r = await update(row.id, { buffer_id: made.id });
    for (const ms of [2500, 4000, 6000]) { // most posts are public within seconds
      await nap(ms);
      const q = await ask(con.secret, Q_POST, { id: made.id }, 10_000);
      if (apiProblem(q.status, q.body)) continue;
      const p = readPost(q.body);
      if (p.state !== 'sending') { r = await update(row.id, { status: p.state, url: p.url, error: p.error }); break; }
    }
    return send(r);
  }
  return fail('bad_request', 'Unknown action.');
});
