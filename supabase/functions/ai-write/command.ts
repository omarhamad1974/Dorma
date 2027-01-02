/* Voice commands for the studio (action "command" of the ai-write function).
   The studio sends what the editor said, plus a short map of the tab they are on: the controls it shows
   (each with a short id, its label, where it is and its value) and the places they can go to (pages, sections, modals…).
   Gemini answers with a short plan of steps using only those ids. The studio checks every step again,
   shows it to the editor and only acts after a tap or a spoken "yes". Publish is never done without its own confirm.
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */
// @ts-ignore (Deno wants the extension)
import { arabicStyle } from './arabicstyle.ts';
// @ts-ignore (Deno wants the extension)
import { whoIs, arabicName, type Company } from './company.ts';

export const STEP_KINDS = ['set', 'click', 'go', 'tab', 'undo', 'redo', 'publish', 'preview', 'livePreview', 'outline', 'none'] as const;
export type StepKind = typeof STEP_KINDS[number];

export interface Control { id: string; type: 'text' | 'choice' | 'switch' | 'slider' | 'colour' | 'button'; label: string; where?: string; value?: string; options?: string[]; lang?: string; min?: number; max?: number }
export interface Place { id: string; label: string; kind: string; where?: string }
export interface CommandRequest {
  action: 'command';
  said: string;
  lang: 'en' | 'ar';
  tab: string;
  tabs: Array<{ id: string; label: string }>;
  controls: Control[];
  places: Place[];
  /** steps already done for this command (when the studio asks again after opening a tab or a part) */
  done: string[];
  brand: string; company?: Company;
}
export interface Step { do: StepKind; id?: string; value?: string; what?: string }
export interface Plan { say: string; steps: Step[]; more: boolean }

export const COMMAND_LIMITS = { said: 600, controls: 220, places: 320, chars: 60000, value: 400, steps: 12 };
const cut = (v: unknown, n: number) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, n);
const TYPES = ['text', 'choice', 'switch', 'slider', 'colour', 'button'];

export function cleanCommand(body: unknown): CommandRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'command') return 'Unknown action.';
  const said = cut(b.said, COMMAND_LIMITS.said).trim();
  if (!said) return 'Nothing was heard.';
  const controls: Control[] = [];
  let total = 0;
  for (const x of (Array.isArray(b.controls) ? b.controls : []).slice(0, COMMAND_LIMITS.controls)) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const id = cut(o.id, 12), type = String(o.type || '');
    if (!id || !TYPES.includes(type)) continue;
    const c: Control = { id, type: type as Control['type'], label: cut(o.label, 160) || 'Untitled' };
    if (o.where) c.where = cut(o.where, 200);
    if (o.value != null && o.value !== '') c.value = cut(o.value, COMMAND_LIMITS.value);
    if (Array.isArray(o.options)) c.options = o.options.slice(0, 40).map((v) => cut(v, 80));
    if (o.lang === 'ar' || o.lang === 'en') c.lang = o.lang;
    if (typeof o.min === 'number') c.min = o.min;
    if (typeof o.max === 'number') c.max = o.max;
    total += JSON.stringify(c).length;
    if (total > COMMAND_LIMITS.chars) break;
    controls.push(c);
  }
  const places: Place[] = [];
  for (const x of (Array.isArray(b.places) ? b.places : []).slice(0, COMMAND_LIMITS.places)) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const id = cut(o.id, 12); if (!id) continue;
    places.push({ id, label: cut(o.label, 120) || id, kind: cut(o.kind, 40), ...(o.where ? { where: cut(o.where, 120) } : {}) });
  }
  const tabs = (Array.isArray(b.tabs) ? b.tabs : []).slice(0, 60).map((t) => {
    const o = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
    return { id: cut(o.id, 30), label: cut(o.label, 60) };
  }).filter((t) => t.id);
  const done = (Array.isArray(b.done) ? b.done : []).slice(0, 20).map((d) => cut(d, 200));
  return { action: 'command', said, lang: b.lang === 'ar' ? 'ar' : 'en', tab: cut(b.tab, 30), tabs, controls, places, done, brand: cut(b.brand, 1500) };
}

export function commandSystem(r: CommandRequest): string {
  return [
    `You turn a spoken instruction into steps in a website editing studio. The website is that of ${whoIs(r.company)}.`,
    'The editor spoke in ' + (r.lang === 'ar' ? 'Arabic' : 'English') + '. Speech recognition may have small mistakes: read for the meaning.',
    'You get the CONTROLS on the screen now (each with an id), the PLACES the editor can go to and the TABS. Use only those ids. Never invent an id.',
    'STEPS you can use:',
    '- {"do":"set","id":"<control id>","value":"…"}: type a text box (value is the whole new text), pick a choice (value is exactly one of its options), turn a switch on or off (value "on" or "off"), move a slider (a number), set a colour (value "#rrggbb").',
    '- {"do":"click","id":"<button id>"}: press a button (open or close a part, move up or down, duplicate, hide or show, add…).',
    '- {"do":"go","id":"<place id>"}: open a page, section, modal, flow, post or picture in the studio.',
    '- {"do":"tab","id":"<tab id>"}: open a studio tab.',
    '- {"do":"undo"}, {"do":"redo"}, {"do":"preview"} (Preview draft), {"do":"livePreview"} (the small live preview window), {"do":"outline"}.',
    '- {"do":"publish"}: only when the editor clearly asks to publish. The studio always asks them to confirm.',
    'Each step has "what": a short plain description of the step for the editor, in the language they spoke.',
    'If what they want is not on the screen yet, first go to the place or tab, or click to open the part, and set "more": true. The studio does those steps, then asks you again with the new controls. Do not guess controls you cannot see.',
    'When writing text for a box: write it as finished website copy in the language of that box (a box with lang "ar" gets Arabic, written as a native copywriter would). Keep the facts the editor gave; never invent clients, numbers or results. When they dictate exact words, use their words.',
    'For Arabic text you write for a box: ' + arabicStyle(),
    'When the instruction is unclear, or nothing on the screen fits, return no steps and ask a short question in "say".',
    '"say" is one short sentence for the editor in the language they spoke: what you will do, or your question.',
    'Never remove or delete anything unless the editor clearly asked for it.',
    arabicName(r.company),
    r.brand ? '\nABOUT THE COMPANY (for wording only):\n' + r.brand : '',
    '\nAnswer with JSON only: {"say":"…","steps":[…],"more":false}',
  ].filter(Boolean).join('\n');
}

const line = (c: Control) => {
  const bits = [`[${c.id}] ${c.type}: ${c.label}`];
  if (c.where) bits.push(`(in ${c.where})`);
  if (c.lang) bits.push(`lang ${c.lang}`);
  if (c.type === 'slider' && (c.min != null || c.max != null)) bits.push(`range ${c.min ?? ''}–${c.max ?? ''}`);
  if (c.options?.length) bits.push(`options: ${c.options.map((o) => JSON.stringify(o)).join(', ')}`);
  if (c.value != null) bits.push(`= ${JSON.stringify(c.value)}`);
  return bits.join(' ');
};

export function commandUser(r: CommandRequest): string {
  const out = [`SAID: ${r.said}`, '', `TAB NOW: ${r.tab}`];
  if (r.done.length) out.push('', 'ALREADY DONE FOR THIS INSTRUCTION:', ...r.done.map((d) => '- ' + d));
  out.push('', 'TABS: ' + r.tabs.map((t) => `${t.id} (${t.label})`).join(', '));
  out.push('', `CONTROLS ON THE SCREEN (${r.controls.length}):`, ...r.controls.map(line));
  out.push('', `PLACES (${r.places.length}):`, ...r.places.map((p) => `[${p.id}] ${p.kind}: ${p.label}${p.where ? ' (' + p.where + ')' : ''}`));
  return out.join('\n');
}

export function commandBody(r: CommandRequest, model: string): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: 4096,
    responseMimeType: 'application/json',
    responseSchema: {
      type: 'OBJECT',
      properties: {
        say: { type: 'STRING' },
        steps: { type: 'ARRAY', items: { type: 'OBJECT', properties: { do: { type: 'STRING', enum: [...STEP_KINDS] }, id: { type: 'STRING' }, value: { type: 'STRING' }, what: { type: 'STRING' } }, required: ['do'] } },
        more: { type: 'BOOLEAN' },
      },
      required: ['say', 'steps'],
    },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: commandSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: commandUser(r) }] }], generationConfig };
}

/** Reads Gemini's plan. Steps with an id the studio didn't send, or an unknown kind, are dropped here (the studio checks again). */
export function readCommand(r: CommandRequest, json: unknown): Plan | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  let p: { say?: unknown; steps?: unknown; more?: unknown } | null = null;
  try { p = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  if (!p) return { error: 'empty' };
  const ctl = new Set(r.controls.map((x) => x.id)), plc = new Set(r.places.map((x) => x.id)), tabs = new Set(r.tabs.map((x) => x.id));
  const steps: Step[] = [];
  for (const s of (Array.isArray(p.steps) ? p.steps : []).slice(0, COMMAND_LIMITS.steps)) {
    const o = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    const k = String(o.do || '') as StepKind;
    if (!STEP_KINDS.includes(k) || k === 'none') continue;
    const id = o.id == null ? '' : String(o.id);
    if ((k === 'set' || k === 'click') && !ctl.has(id)) continue;
    if (k === 'go' && !plc.has(id)) continue;
    if (k === 'tab' && !tabs.has(id)) continue;
    const step: Step = { do: k };
    if (id) step.id = id;
    if (k === 'set') step.value = cut(o.value, 20000);
    if (o.what) step.what = cut(o.what, 200);
    steps.push(step);
  }
  return { say: cut(p.say, 400), steps, more: p.more === true && steps.length > 0 };
}
