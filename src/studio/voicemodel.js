/* ================= VOICE CONTROL · MODEL =================
   Pure helpers for the studio's voice control (voice.js): settings, spoken punctuation for dictation,
   the quick commands the studio understands by itself (no AI use), yes / no answers, and checking and
   describing the steps Gemini plans. No DOM here, so tests/voice.test.ts runs it in Node. */

import { MAGIC_DEFAULT, tidyMagic } from './magicword';

/** Settings, kept in the draft under ai.voice (Writing help → AI writer → Voice control). */
export const VOICE_DEFAULTS = { enabled: true, commands: true, confirm: 'changes', speak: false, arabic: 'ar-AE', english: 'en-US', magic: MAGIC_DEFAULT, magicListen: false };
export const ARABIC_VOICES = [['ar-AE', 'Arabic (UAE)'], ['ar-SA', 'Arabic (Saudi Arabia)'], ['ar-EG', 'Arabic (Egypt)'], ['ar-JO', 'Arabic (Jordan)'], ['ar-LB', 'Arabic (Lebanon)'], ['ar-KW', 'Arabic (Kuwait)'], ['ar-QA', 'Arabic (Qatar)']];
export const ENGLISH_VOICES = [['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['en-IN', 'English (India)'], ['en-AU', 'English (Australia)']];
export const CONFIRM_OPTIONS = [['changes', 'Ask before every change (recommended)'], ['never', 'Only ask before Publish']];

export function voiceSettings(D) {
  const ai = D && D.ai; if (!ai) return { ...VOICE_DEFAULTS };
  const v = ai.voice && typeof ai.voice === 'object' && !Array.isArray(ai.voice) ? ai.voice : {};
  ai.voice = { ...VOICE_DEFAULTS, ...v };
  ai.voice.magic = tidyMagic(ai.voice.magic);
  if (!ARABIC_VOICES.some(x => x[0] === ai.voice.arabic)) ai.voice.arabic = VOICE_DEFAULTS.arabic;
  if (!ENGLISH_VOICES.some(x => x[0] === ai.voice.english)) ai.voice.english = VOICE_DEFAULTS.english;
  if (!CONFIRM_OPTIONS.some(x => x[0] === ai.voice.confirm)) ai.voice.confirm = VOICE_DEFAULTS.confirm;
  return ai.voice;
}
/** The recognition language for 'en' or 'ar'. */
export const speechLang = (lang, v = VOICE_DEFAULTS) => lang === 'ar' ? (v.arabic || 'ar-AE') : (v.english || 'en-US');

/* ---------- dictation: spoken punctuation ---------- */
const EN_MARKS = [
  [/\s*\b(new paragraph)\b\s*/gi, '\n\n'], [/\s*\b(new line|next line)\b\s*/gi, '\n'],
  [/\s*\b(full stop|period)\b/gi, '.'], [/\s*\bcomma\b/gi, ','], [/\s*\bquestion mark\b/gi, '?'],
  [/\s*\bexclamation (mark|point)\b/gi, '!'], [/\s*\bcolon\b/gi, ':'], [/\s*\bsemicolon\b/gi, ';'],
  [/\s*\b(dash|hyphen)\b\s*/gi, ' - '],
];
const AR_MARKS = [
  [/\s*(فقرة جديدة)\s*/g, '\n\n'], [/\s*(سطر جديد)\s*/g, '\n'],
  [/\s*(علامة استفهام)/g, '؟'], [/\s*(علامة تعجب)/g, '!'], [/\s*(فاصلة منقوطة)/g, '؛'],
  [/\s*(فاصلة)/g, '،'], [/\s*(نقطتان)/g, ':'], [/\s*(نقطة)(?=\s|$)/g, '.'],
];
/** Turns spoken punctuation ("comma", "new line", "فاصلة"…) into marks. */
export function punctuate(text, lang = 'en') {
  let s = String(text || '');
  for (const [re, mark] of lang === 'ar' ? AR_MARKS : EN_MARKS) s = s.replace(re, mark);
  return s.replace(/[ \t]+([.,?!:;،؟؛])/g, '$1').replace(/([.,?!:;،؟؛])(?=[^\s\n.,?!:;،؟؛)\]"'])/g, '$1 ').replace(/ *\n */g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
}
/** The words to insert after `before` (the text left of the cursor): a space when needed, a capital after a sentence ends. */
export function joinDictation(before, add, lang = 'en') {
  let a = String(add || ''); if (!a) return '';
  const b = String(before || '');
  const startsMark = /^[.,?!:;،؟؛\n]/.test(a);
  if (lang !== 'ar' && (b === '' || /[.?!]\s*$|\n\s*$/.test(b))) a = a.charAt(0).toUpperCase() + a.slice(1);
  if (b && !/[\s\n]$/.test(b) && !startsMark) a = ' ' + a;
  return a;
}

/* ---------- quick commands (understood here, no AI needed) ---------- */
const norm = s => String(s || '').toLowerCase().replace(/[.,!?؟،]/g, ' ').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
const PHRASES = [
  ['undo', /^(undo|undo that|go back|take that back|تراجع|تراجع عن ذلك|الغاء اخر تغيير)$/],
  ['redo', /^(redo|redo that|اعادة|اعد|اعادة التغيير)$/],
  ['publish', /^(publish|publish (it|now|the site|the changes|changes)|انشر|نشر|انشر الان|انشر الموقع|انشر التغييرات)$/],
  ['preview', /^(preview|((open|show) )?(the )?full page( preview)?|preview (the )?draft|show (the )?draft|معاينة|معاينة المسودة|الصفحة كاملة|اعرض المسودة)$/],
  ['livePreview', /^((open |show |close |hide )?(the )?live preview|المعاينة المباشرة|افتح المعاينة المباشرة)$/],
  ['outline', /^((open |show |go to )?(the )?outline|المخطط|افتح المخطط)$/],
  ['help', /^(help|what can i say|what can you do|مساعدة|ماذا اقول|ماذا يمكنني ان اقول)$/],
  ['stop', /^(stop|stop listening|cancel|never mind|nevermind|close|توقف|الغاء|الغ|اغلق|خلاص)$/],
];
const GO = /^(?:please )?(?:go to|open|show me|show|take me to|jump to|افتح|اذهب الي|اذهب ل|انتقل الي|روح علي|اعرض)\s+(?:the\s+)?(.+?)(?:\s+(?:page|tab|section|صفحة|تبويب|قسم))?$/;
/** A command the studio can do by itself, or null (then Gemini plans it). */
export function quickCommand(said) {
  const t = norm(said); if (!t) return null;
  for (const [k, re] of PHRASES) if (re.test(t)) return { do: k };
  const g = t.match(GO);
  if (g && g[1] && g[1].split(' ').length <= 5) return { do: 'find', query: g[1].replace(/^(ال)?صفحة\s+/, '').trim() };
  return null;
}
const YES = /^(yes|yeah|yep|yes please|ok|okay|sure|do it|go ahead|confirm|apply|publish|yes publish|نعم|ايوه|اي|اكيد|تمام|موافق|نفذ|طبق|انشر|نعم انشر|اوكي|اوك)$/;
const NO = /^(no|nope|cancel|stop|don'?t|do not|never mind|nevermind|لا|الغاء|الغ|توقف|لا تنفذ|خلاص)$/;
export const isYes = said => YES.test(norm(said));
export const isNo = said => NO.test(norm(said));

/* ---------- the places Gemini can send the editor to ---------- */
/** Short ids (p1, p2…) for the entries of the studio search index (navmodel.js searchIndex), pictures left out. */
export function placesFrom(index, max = 300) {
  const out = [], map = new Map();
  (index || []).filter(e => e && e.go && e.kind !== 'Picture' && e.kind !== 'Video' && e.kind !== 'PDF').slice(0, max).forEach((e, i) => {
    const id = 'p' + (i + 1); map.set(id, e.go);
    out.push({ id, label: String(e.label || '').slice(0, 120), kind: e.kind || '', where: e.where || '' });
  });
  return { list: out, map };
}

/* ---------- checking and describing a plan ---------- */
const clip = (s, n = 70) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const SIMPLE = { undo: 'Undo the last change', redo: 'Redo', preview: 'Show the draft full page', livePreview: 'Open or close the live preview', outline: 'Open Outline', publish: 'Publish the draft to the live site' };
/** Steps that only move around the studio, so they can run without asking. */
export const isMove = s => ['go', 'tab', 'outline', 'livePreview', 'preview', 'find'].includes(s.do) || (s.do === 'click' && s.open === true);

/**
 * Keeps only steps that point at something that exists now, and describes each one.
 * ctl: Map id → control { type, label, where, value, options, min, max, open }
 * places: Map id → go target; tabs: Map id → label
 */
export function checkPlan(plan, { ctl = new Map(), places = new Map(), tabs = new Map() } = {}) {
  const steps = [], dropped = [];
  for (const s of (plan && Array.isArray(plan.steps) ? plan.steps : [])) {
    const k = s && s.do;
    if (k === 'set') {
      const c = ctl.get(s.id); if (!c || c.type === 'button') { dropped.push(s); continue; }
      let v = String(s.value ?? '');
      if (c.type === 'switch') { const on = /^(on|true|yes|1|شغل|تشغيل)$/i.test(v.trim()); v = on ? 'on' : 'off'; }
      else if (c.type === 'choice') { const o = (c.options || []).find(x => x === v) || (c.options || []).find(x => x.toLowerCase() === v.toLowerCase()); if (!o) { dropped.push(s); continue; } v = o; }
      else if (c.type === 'slider') { const n = parseFloat(v); if (!isFinite(n)) { dropped.push(s); continue; } v = String(Math.min(c.max ?? n, Math.max(c.min ?? n, n))); }
      else if (c.type === 'colour') { if (!/^#[0-9a-f]{6}$/i.test(v.trim())) { dropped.push(s); continue; } v = v.trim().toLowerCase(); }
      if (c.value != null && String(c.value) === v) continue; // already like that
      steps.push({ do: 'set', id: s.id, value: v, what: describeSet(c, v) });
    } else if (k === 'click') {
      const c = ctl.get(s.id); if (!c || c.type !== 'button') { dropped.push(s); continue; }
      steps.push({ do: 'click', id: s.id, open: !!c.open, what: 'Press “' + clip(c.label, 50) + '”' + (c.where ? ' in ' + clip(c.where, 50) : '') });
    } else if (k === 'go') {
      const g = places.get(s.id); if (!g) { dropped.push(s); continue; }
      steps.push({ do: 'go', id: s.id, go: g, what: s.what ? clip(s.what, 90) : 'Open it in the studio' });
    } else if (k === 'tab') {
      if (!tabs.has(s.id)) { dropped.push(s); continue; }
      steps.push({ do: 'tab', id: s.id, what: 'Open the ' + tabs.get(s.id) + ' tab' });
    } else if (SIMPLE[k]) steps.push({ do: k, what: SIMPLE[k] });
    else dropped.push(s);
  }
  return { say: plan && plan.say ? String(plan.say) : '', steps, dropped: dropped.length, more: !!(plan && plan.more) && steps.length > 0 };
}
export function describeSet(c, v) {
  const where = c.where ? ' (' + clip(c.where, 50) + ')' : '';
  const name = '“' + clip(c.label, 50) + '”' + where;
  if (c.type === 'switch') return (v === 'on' ? 'Turn on ' : 'Turn off ') + name;
  if (c.type === 'choice') return 'Set ' + name + ' to ' + v;
  if (c.type === 'slider') return 'Set ' + name + ' to ' + v;
  if (c.type === 'colour') return 'Set the colour ' + name + ' to ' + v;
  if (!v) return 'Empty ' + name;
  return 'Change ' + name + ' to “' + clip(v, 90) + '”';
}
/** Does this plan need a yes first? Publish always does; changes do unless the editor turned that off. */
export function needsConfirm(steps, confirm = 'changes') {
  if (steps.some(s => s.do === 'publish')) return true;
  if (confirm === 'never') return false;
  return steps.some(s => !isMove(s) && s.do !== 'undo' && s.do !== 'redo');
}
