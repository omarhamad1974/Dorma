/* planIdeas: content pillars for a company, or topics for one of its pillars (Social → Content plan). The editor ticks what to
   keep; nothing is saved by itself. Both languages in one answer. Pure, so tests/planideas.test.ts can check it. */
// @ts-ignore (Deno wants the extension)
import { arabicStyle } from './arabicstyle.ts';
// @ts-ignore (Deno wants the extension)
import { cut, factsRule, generalRule, LIMITS, GAP, GAP_AR } from './prompt.ts';
// @ts-ignore (Deno wants the extension)
import { whoFor, arabicName, sheetBlock, type Company } from './company.ts';

export interface PlanService { id: string; name: string; brief: string }
export interface PlanRequest {
  action: 'planIdeas'; what: 'pillars' | 'topics'; count: number; services: PlanService[]; have: string[]; hint: string; general: boolean;
  pillar: { en: string; ar: string; about: string; series: string[] };
  readers: string; voice: string; never: string; rules: string; brand: string; avoid: string; glossary?: string; company?: Company;
}
type Two = { en: string; ar: string };
export interface PillarIdea { name: Two; share: number; about: string; series: string[] }
export interface TopicPlan { title: Two; brief: Two; services: string[]; series: string[]; audience: string; need: string; goal: string; needs: string }

const one = (v: unknown, n: number) => cut(v, n).replace(/\s+/g, ' ').trim();
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const names = (v: unknown, n: number, max: number) => arr(v).map((x) => one(x, n)).filter(Boolean).slice(0, max);

export function cleanPlan(body: unknown): PlanRequest | string {
  const b = obj(body); if (b.action !== 'planIdeas') return 'Unknown action.';
  const what = b.what === 'topics' ? 'topics' : 'pillars', p = obj(b.pillar);
  const pillar = { en: one(p.en, 120), ar: one(p.ar, 120), about: one(p.about, 600), series: names(p.series, 80, 8) };
  if (what === 'topics' && !pillar.en && !pillar.ar) return 'Choose a pillar first.';
  const services = arr(b.services).map(obj).map((s) => ({ id: one(s.id, 80), name: one(s.name, 160), brief: one(s.brief, 400) })).filter((s) => s.id && s.name).slice(0, 60);
  return { action: 'planIdeas', what, count: what === 'pillars' ? 7 : Math.max(3, Math.min(8, Math.round(Number(b.count)) || 6)), services, have: names(b.have, 200, 150), hint: one(b.hint, 400), general: b.general === true, pillar,
    readers: one(b.readers, 600), voice: one(b.voice, 600), never: one(b.never, 600), rules: cut(b.rules, 2000).trim(), brand: cut(b.brand, LIMITS.brand), avoid: cut(b.avoid, LIMITS.short) };
}

export function planBody(r: PlanRequest, model: string): Record<string, unknown> {
  const P = r.what === 'pillars', rules = [`You plan the content (articles and social posts) of ${whoFor(r.company)}.`];
  if (P) rules.push(`Suggest ${r.count} content pillars: lasting themes it can write about all year, each clearly different. A pillar is a theme, never a service.`,
    'Between them they help buyers decide, teach something useful, show how the work is done, and show real work. "share" is the percentage of all topics that belong to the pillar; the shares add up to 100.',
    '"about" is one short English sentence on what belongs in it. "series" is 2 or 3 short English names for recurring formats.');
  else rules.push(`Suggest ${r.count} different master topics for one content pillar. Each answers a real question or situation of its readers, specific enough to write about, 5 to 14 words, no clickbait and no quotation marks.`,
    '"briefEn" and "briefAr" are two sentences: what the piece explains, and what the reader can decide after it. "services" holds 1 to 3 service ids from the list, spelled exactly as given, the main one first; use different services across the topics.',
    '"goal" is Awareness, Trust or Enquiries. "series" is one of the pillar\'s series when one fits. "needs" lists the photos, facts or permissions the company must supply, or is empty.');
  rules.push('Write every title and name in English and in natural, professional Modern Standard Arabic with the same meaning, not word for word.', arabicStyle(), arabicName(r.company),
    r.general ? generalRule(r.company) : factsRule('the brand notes, the services and their notes'),
    `Never make up a project, client, result or event. A topic about real work says in "needs" what must be supplied. Never write ${GAP} or ${GAP_AR} in a title.`,
    'Do not repeat or reword anything from the list of what is already there.');
  if (r.readers) rules.push('READERS: ' + r.readers); if (r.voice) rules.push('VOICE: ' + r.voice); if (r.never) rules.push('NEVER CLAIM: ' + r.never);
  if (r.rules) rules.push('HOUSE RULES:', r.rules); if (r.avoid) rules.push('AVOID these words and phrases: ' + r.avoid); if (r.glossary) rules.push('', r.glossary);
  const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
  if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  rules.push('', 'Answer with JSON only.');
  const user: string[] = [];
  if (!P) user.push(`PILLAR: ${[r.pillar.en, r.pillar.ar].filter(Boolean).join(' | ')}`, ...(r.pillar.about ? ['ABOUT IT: ' + r.pillar.about] : []), ...(r.pillar.series.length ? ['SERIES: ' + r.pillar.series.join('; ')] : []));
  if (r.services.length) user.push('SERVICES (id: name, notes):', ...r.services.map((s) => `- ${s.id}: ${s.name}${s.brief && !P ? ' (' + s.brief + ')' : ''}`));
  if (r.hint) user.push('THE EDITOR HAS IN MIND: ' + r.hint);
  if (r.have.length) user.push(P ? 'PILLARS ALREADY THERE:' : 'TOPICS AND ARTICLES ALREADY THERE:', ...r.have.map((x) => '- ' + x));
  const S = { type: 'STRING' }, L = { type: 'ARRAY', items: S };
  const props: Record<string, unknown> = P ? { nameEn: S, nameAr: S, share: { type: 'INTEGER' }, about: S, series: L }
    : { titleEn: S, titleAr: S, briefEn: S, briefAr: S, services: L, series: S, audience: S, need: S, goal: { type: 'STRING', enum: ['Awareness', 'Trust', 'Enquiries'] }, needs: S };
  const generationConfig: Record<string, unknown> = { temperature: 0.8, maxOutputTokens: 6000, responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', required: ['ideas'], properties: { ideas: { type: 'ARRAY', items: { type: 'OBJECT', required: Object.keys(props), properties: props } } } } };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  user.push('', 'Answer as {"ideas": [{' + Object.keys(props).map((k) => `"${k}"`).join(', ') + '}, …]}.');
  return { systemInstruction: { parts: [{ text: rules.join('\n') }] }, contents: [{ role: 'user', parts: [{ text: user.join('\n') }] }], generationConfig };
}

const key = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function readPlanIdeas(r: PlanRequest, json: unknown): { ideas: Array<PillarIdea | TopicPlan> } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } }, c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  let p: Record<string, unknown> = {};
  try { p = obj(JSON.parse((c?.content?.parts || []).map((x) => x.text || '').join('').trim().replace(/^```(?:json)?\s*|\s*```$/g, ''))); } catch { /* not JSON */ }
  const seen = new Set(r.have.map(key)), known = new Set(r.services.map((s) => s.id)), title = (v: unknown) => one(v, 300).replace(/[.。]+$/, '');
  const ideas: Array<PillarIdea | TopicPlan> = [];
  arr(p.ideas).map(obj).forEach((o) => {
    const P = r.what === 'pillars', name = { en: title(P ? o.nameEn : o.titleEn), ar: title(P ? o.nameAr : o.titleAr) };
    if (!name.en || seen.has(key(name.en)) || ideas.length >= r.count) return; seen.add(key(name.en));
    if (P) ideas.push({ name, share: Math.max(0, Math.min(100, Math.round(Number(o.share)) || 0)), about: one(o.about, 400), series: names(o.series, 80, 4) });
    else ideas.push({ title: name, brief: { en: one(o.briefEn, 900), ar: one(o.briefAr, 900) }, services: names(o.services, 80, 6).filter((s) => known.has(s)).slice(0, 3), series: one(o.series, 80) ? [one(o.series, 80)] : [],
      audience: one(o.audience, 300), need: one(o.need, 400), goal: ['Awareness', 'Trust', 'Enquiries'].includes(String(o.goal)) ? String(o.goal) : '', needs: one(o.needs, 800) });
  });
  return ideas.length ? { ideas } : { error: 'empty' };
}
