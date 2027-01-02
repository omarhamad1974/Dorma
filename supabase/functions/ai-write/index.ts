/* Supabase edge function "ai-write": the studio's "Write with AI".
   The AI keys live only here, as edge function secrets (never in the repo or the browser).
   Gemini answers first; when it is busy, the same request goes to Groq, OpenRouter, then Mistral (free plans only, providers.ts).
   Only signed-in studio editors can use it, with a daily and per-minute limit per editor (public.ai_take, migration 0003).

   Secrets (Supabase dashboard → Edge Functions → Secrets):
     GEMINI_API_KEY     from Google AI Studio (free)
     GROQ_API_KEY       optional backup, from console.groq.com (free plan)
     OPENROUTER_API_KEY optional backup, from openrouter.ai (free models only)
     MISTRAL_API_KEY    optional backup, from console.mistral.ai (free plan)
     GEMINI_MODEL / GROQ_MODEL / OPENROUTER_MODEL / MISTRAL_MODEL  optional model names to try first
     AI_DAILY_LIMIT     optional, uses per editor per day (default 150)
     AI_MINUTE_LIMIT    optional, uses per editor per minute (default 8)
   Deployed by the "Supabase" GitHub workflow on merge to main. */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { MODELS, cleanRequest, geminiBody, readReply, cleanBatch, batchBody, readBatch, cleanFill, fillBody, readFill, cleanUrls } from './prompt.ts';
import { readRefs, readOutline, checkPages } from './fetchref.ts';
import { cleanPlan, planBody, readPlanIdeas } from './planideas.ts';
import { cleanFindRefs, findRefsBody, readFindRefs, MAX_FIND } from './findrefs.ts';
import { cleanGlossary, glossaryPrompt } from './glossary.ts';
import { cleanCommand, commandBody, readCommand } from './command.ts';
import { cleanDesignRef, designRefBody, readDesignRef } from './designref.ts';
import { cleanService, serviceBody, readService } from './servicewrite.ts';
import { cleanArticle, articleBody, readArticle, cleanTopics, topicsBody, readTopics } from './articlewrite.ts';
import { cleanDaVinci, daVinciBody, readDaVinci } from './davinci.ts';
import { cleanCompany } from './company.ts';
import { cleanSlideIdeas, slideIdeasBody, readSlideIdeas } from './slideideas.ts';

import { PROVIDER_ENV, PROVIDER_IDS, PROVIDER_NAME, CHAT_URL, WAIT_S, providerOrder, modelsFor, chatBody, fromChat, hasImage, outcomeOf, viaLine,
  type ProviderId, type Outcome } from './providers.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => reply({ ok: false, code, message, ...extra });
const num = (v: string | undefined, d: number) => (v && /^\d+$/.test(v) ? +v : d);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('method', 'Use POST.');

  const auth = req.headers.get('Authorization') || '';
  const apikey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!/^Bearer\s+\S+/.test(auth) || !apikey) return fail('signed_out', 'Sign in to the studio to use AI writing.');
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, apikey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail('bad_request', 'The request was not readable.'); }

  const dayLimit = num(Deno.env.get('AI_DAILY_LIMIT'), 150), minuteLimit = num(Deno.env.get('AI_MINUTE_LIMIT'), 8);
  const keys = Object.fromEntries(PROVIDER_IDS.map((p) => [p, (Deno.env.get(PROVIDER_ENV[p].key) || '').trim()])) as Record<ProviderId, string>;
  const have = Object.fromEntries(PROVIDER_IDS.map((p) => [p, !!keys[p]])) as Record<ProviderId, boolean>;

  /* status: is the key there, and how much of today's allowance is used (does not count as a use) */
  if (body?.action === 'status') {
    const { data, error } = await sb.rpc('ai_today');
    if (error) return fail(/function|schema/i.test(error.message) ? 'no_table' : 'signed_out', error.message);
    const t = data as { editor?: boolean; used?: number };
    if (!t?.editor) return fail('not_editor', 'Only studio editors can use AI writing.');
    return reply({ ok: true, ready: PROVIDER_IDS.some((p) => have[p]), providers: have, used: t.used || 0, limit: dayLimit });
  }

  /* checkRefs: opens links brought in from a file, to say which ones can be read; no AI, so it does not count as a use */
  if (body?.action === 'checkRefs') {
    const { data, error } = await sb.rpc('ai_today');
    if (error) return fail('signed_out', 'Your sign-in could not be checked. Sign in again and retry.');
    if (!(data as { editor?: boolean })?.editor) return fail('not_editor', 'Only studio editors can use this.');
    const urls = cleanUrls(body.urls, MAX_FIND);
    return reply({ ok: true, pages: await checkPages(urls.map((url) => ({ url, title: '', why: '', publisher: '' }))) });
  }

  /* translateBatch: many boxes of one page or modal into Arabic at once (studio → Translate this page); one use per batch */
  const batch = body?.action === 'translateBatch' ? cleanBatch(body) : null;
  if (typeof batch === 'string') return fail('bad_request', batch);
  /* command: a spoken instruction in the studio (voice control) turned into checked steps; one use per command */
  const cmd = body?.action === 'command' ? cleanCommand(body) : null;
  if (typeof cmd === 'string') return fail('bad_request', cmd);
  /* writeBatch: the empty English boxes of one page, section or pop-up (studio → Fill missing content); one use per batch */
  const fill = body?.action === 'writeBatch' ? cleanFill(body) : null;
  if (typeof fill === 'string') return fail('bad_request', fill);
  /* designRef: a site or screenshot the editor likes, read as a direction for Da Vinci (layout and feel only); one use */
  const ref = body?.action === 'designRef' ? cleanDesignRef(body) : null;
  if (typeof ref === 'string') return fail('bad_request', ref);
  /* serviceWrite: one service's short name, short and longer description in English and Arabic (Writing help → Service references); one use */
  const svc = body?.action === 'serviceWrite' ? cleanService(body) : null;
  if (typeof svc === 'string') return fail('bad_request', svc);
  /* articleWrite: one news or blog article (title, short text, paragraphs) from a type, tone, length, category reference and links, or its English put into Arabic (studio → News and articles → Create an article); one use */
  const art = body?.action === 'articleWrite' ? cleanArticle(body) : null;
  if (typeof art === 'string') return fail('bad_request', art);
  /* articleTopics: a few article ideas for a service that the site hasn't covered yet (the same card); one use */
  const top = body?.action === 'articleTopics' ? cleanTopics(body) : null;
  if (typeof top === 'string') return fail('bad_request', top);
  /* slideIdeas: a few new slides for a hero carousel about the services picked (studio → a carousel → Slide ideas); one use */
  const sld = body?.action === 'slideIdeas' ? cleanSlideIdeas(body) : null;
  if (typeof sld === 'string') return fail('bad_request', sld);
  /* davinci: new section layouts or page styles for the templates library, from an idea, a picture or a link the editor likes (Design → Da Vinci); places and looks only, never words; one use */
  const dv = body?.action === 'davinci' ? cleanDaVinci(body) : null;
  if (typeof dv === 'string') return fail('bad_request', dv);
  /* findRefs: reference pages for one service or folder, each one opened before it is shown (Service facts for AI → Find references); one use */
  const fnd = body?.action === 'findRefs' ? cleanFindRefs(body) : null;
  if (typeof fnd === 'string') return fail('bad_request', fnd);
  /* planIdeas: content pillars for a company, or topics for one pillar, in both languages (Social → Content plan); one use */
  const pln = body?.action === 'planIdeas' ? cleanPlan(body) : null;
  if (typeof pln === 'string') return fail('bad_request', pln);
  const r = batch || cmd || fill || ref || svc || art || top || sld || dv || fnd || pln ? null : cleanRequest(body);
  if (typeof r === 'string') return fail('bad_request', r);

  /* whose website this is: the site's own fact sheet, so every text is written as that company */
  const company = cleanCompany(body.company);
  for (const x of [batch, cmd, fill, svc, art, top, sld, fnd, pln, r]) if (x && typeof x === 'object') x.company = company;

  /* Content → AI glossary: approved names, words to avoid, closing lines and tone notes go into the rules */
  if (body.glossary && (batch || fill || svc || art || sld || pln || r)) {
    const g = glossaryPrompt(cleanGlossary(body.glossary), batch || svc || pln ? ['en', 'ar'] : sld ? (sld.arabic ? ['en', 'ar'] : ['en']) : fill ? ['en'] : art ? [art.lang] : r!.langs);
    if (batch) batch.glossary = g; else if (fill) fill.glossary = g; else if (svc) svc.glossary = g; else if (art) art.glossary = g; else if (sld) sld.glossary = g; else if (pln) pln.glossary = g; else r!.glossary = g;
  }

  /* who is asking, and are they within the limits? (counts one use) */
  const { data: take, error: takeErr } = await sb.rpc('ai_take', { p_day_limit: dayLimit, p_minute_limit: minuteLimit });
  if (takeErr) return fail('signed_out', 'Your sign-in could not be checked. Sign in again and retry.');
  const t = take as { ok: boolean; code?: string; used?: number; limit?: number };
  if (!t?.ok) {
    if (t?.code === 'not_editor') return fail('not_editor', 'Only studio editors can use AI writing.');
    if (t?.code === 'minute_limit') return fail('minute_limit', 'That was a lot of requests in a minute. Wait a moment and try again.');
    return fail('day_limit', `You have used all ${dayLimit} AI requests for today. It resets at midnight (UTC).`, { used: t?.used, limit: dayLimit });
  }
  if (!PROVIDER_IDS.some((p) => have[p])) return fail('no_key', 'No AI key has been added yet. See Content → AI writing.');

  const end = Date.now() + 140_000; // Supabase stops a function at about 150 s; reading reference pages counts too
  /* reference websites: read them now (public pages only); a page that can't be read is reported, not fatal */
  let notes: string[] = [];
  const reads = r || fill || svc || art;
  if (reads?.refUrls?.length) { const got = await readRefs(reads.refUrls); reads.refs = got.pages; notes = got.notes; }
  const like = ref || dv;
  if (like?.url) {
    const u = cleanUrls([like.url])[0];
    const got = u ? await readOutline(u) : { note: 'That link is not a public web page.' };
    if ('outline' in got) like.outline = got.outline; else notes.push(got.note);
    if (!like.outline && !like.image) return fail('ref_unreadable', `The page could not be read (${notes[0] || 'no answer'}). Try a picture of it instead.`, { notes });
  }

  const choice = typeof body.model === 'string' && MODELS[body.model] ? body.model : 'flash';
  const geminiModels = Deno.env.get('GEMINI_MODEL') ? [Deno.env.get('GEMINI_MODEL')!, ...MODELS[choice]] : [...MODELS[choice]];
  /* articles and slide ideas ask for Flash; its free uses are counted apart from Flash-Lite's, so Lite is tried before the other services */
  if ((art || top || sld || dv || pln) && choice === 'flash') geminiModels.push(...MODELS.lite);
  const gBody = (model: string) => batch ? batchBody(batch, model) : fill ? fillBody(fill, model) : cmd ? commandBody(cmd, model) : svc ? serviceBody(svc, model) : art ? articleBody(art, model) : top ? topicsBody(top, model) : fnd ? findRefsBody(fnd, model) : pln ? planBody(pln, model) : sld ? slideIdeasBody(sld, model) : ref ? designRefBody(ref, model) : dv ? daVinciBody(dv, model) : geminiBody(r!, model);
  const image = hasImage(gBody('x') as Parameters<typeof hasImage>[0]);
  const order = providerOrder(body.order, have, { image });
  if (!order.length) return fail('no_key', image
    ? 'Describing pictures needs the Gemini or OpenRouter key (the others are not used for pictures). See Content → AI writing.'
    : 'None of the AI services chosen in Content → AI writing has a key yet.');

  const skipped: Array<{ p: ProviderId; why: Outcome | 'timeout' | 'empty' }> = [];
  for (const p of order) {
    const models = p === 'gemini' ? geminiModels : modelsFor(p, Deno.env.get(PROVIDER_ENV[p].model));
    let why: Outcome | 'timeout' | 'empty' = 'error';
    for (const model of models) {
      const left = end - Date.now();
      if (left < 5_000) { why = 'timeout'; break; }
      const signal = AbortSignal.timeout(Math.min(WAIT_S[p] * 1000, left));
      let res: Response;
      try {
        res = p === 'gemini'
          ? await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': keys.gemini }, body: JSON.stringify(gBody(model)), signal })
          : await fetch(CHAT_URL[p], {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${keys[p]}`, ...(p === 'openrouter' ? { 'X-Title': 'Website studio' } : {}) },
            body: JSON.stringify(chatBody(gBody(model) as Parameters<typeof chatBody>[0], p, model)), signal });
      } catch { why = 'timeout'; break; }
      const raw = await res.json().catch(() => null);
      const o = outcomeOf(res.status, raw);
      if (o === 'next_model') { why = 'error'; continue; }
      if (o === 'busy' && p === 'gemini' && (art || top || sld || dv || pln) && model !== models[models.length - 1]) { why = o; continue; }
      if (o !== 'ok') { why = o; console.warn(`ai-write: ${p} ${model} → ${res.status} ${o}`); break; }
      const json = p === 'gemini' ? raw : fromChat(raw);
      const who = PROVIDER_NAME[p], via = viaLine(p, skipped), extra = { provider: p, providerName: who, model, via, used: t.used, limit: dayLimit };
      if (cmd) {
        const plan = readCommand(cmd, json);
        if ('error' in plan) { if (plan.error === 'blocked') return fail('blocked', `${who} declined this instruction. Try saying it another way.`); why = 'empty'; break; }
        return reply({ ok: true, ...plan, ...extra });
      }
      if (ref) {
        const got = readDesignRef(ref, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to look at this reference.`); why = 'empty'; break; }
        return reply({ ok: true, ...got, notes, ...extra });
      }
      if (batch) {
        const got = readBatch(batch, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to translate this batch.`); why = 'empty'; break; }
        return reply({ ok: true, items: got.items, ...extra });
      }
      if (fill) {
        const got = readFill(fill, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to write these boxes.`); why = 'empty'; break; }
        return reply({ ok: true, items: got.items, ...extra, refs: (fill.refs || []).map((x) => ({ url: x.url, title: x.title })), notes });
      }
      if (svc) {
        const got = readService(svc, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to write this service.`); why = 'empty'; break; }
        return reply({ ok: true, fields: got.fields, ...extra, refs: (svc.refs || []).map((x) => ({ url: x.url, title: x.title })), notes });
      }
      if (art) {
        const got = readArticle(art, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to write this article. Try another topic or wording.`); why = 'empty'; break; }
        return reply({ ok: true, article: got.article, ...extra, refs: (art.refs || []).map((x) => ({ url: x.url, title: x.title })), notes });
      }
      if (top) {
        const got = readTopics(top, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to suggest topics. Try another service or hint.`); why = 'empty'; break; }
        return reply({ ok: true, topics: got.topics, ...extra });
      }
      if (pln) {
        const got = readPlanIdeas(pln, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to suggest these. Try other words.`); why = 'empty'; break; }
        return reply({ ok: true, ideas: got.ideas, ...extra });
      }
      if (fnd) {
        const got = readFindRefs(fnd, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to look for references. Try another service.`); why = 'empty'; break; }
        return reply({ ok: true, pages: await checkPages(got.pages, got.terms), ...extra });
      }
      if (sld) {
        const got = readSlideIdeas(sld, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined to write these slides. Try another service or angle.`); why = 'empty'; break; }
        return reply({ ok: true, slides: got.slides, ...extra });
      }
      if (dv) {
        const got = readDaVinci(dv, json);
        if ('error' in got) { if (got.error === 'blocked') return fail('blocked', `${who} declined this idea. Try other words or another picture.`); why = 'empty'; break; }
        return reply({ ok: true, designs: got.designs, ...extra });
      }
      const out = readReply(r!, json);
      if ('error' in out) { if (out.error === 'blocked') return fail('blocked', `${who} declined to write this. Try rewording the brief.`); why = 'empty'; break; }
      return reply({ ok: true, text: out.text, ...extra, refs: (r!.refs || []).map((x) => ({ url: x.url, title: x.title })), notes });
    }
    skipped.push({ p, why });
  }

  /* nobody could answer */
  const names = skipped.map((s) => PROVIDER_NAME[s.p]).join(', ');
  if (skipped.length && skipped.every((s) => s.why === 'busy' || s.why === 'timeout'))
    return fail('quota', `${names} ${skipped.length > 1 ? 'are' : 'is'} busy or out of free uses right now. Wait a minute and try again. The free daily allowances reset overnight.`, { tried: skipped });
  const badKey = skipped.find((s) => s.why === 'bad_key');
  if (badKey && skipped.length === 1)
    return fail('bad_key', `${PROVIDER_NAME[badKey.p]} did not accept the key. Check ${PROVIDER_ENV[badKey.p].key} in Supabase (Edge Functions → Secrets).`, { tried: skipped });
  return fail('ai_error', `No AI service could write this one (tried ${names}). Try again in a moment.` +
    (badKey ? ` ${PROVIDER_NAME[badKey.p]} did not accept its key: check ${PROVIDER_ENV[badKey.p].key} in Supabase.` : ''), { tried: skipped });
});
