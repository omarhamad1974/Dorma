import { describe, expect, it } from 'vitest';
import { punctuate, joinDictation, quickCommand, isYes, isNo, checkPlan, needsConfirm, voiceSettings, speechLang, placesFrom, VOICE_DEFAULTS } from '../src/studio/voicemodel';
import { cleanCommand, commandBody, commandUser, readCommand } from '../supabase/functions/ai-write/command';

describe('voice settings', () => {
  it('fills defaults and drops unknown voices', () => {
    const D = { ai: { voice: { arabic: 'xx', speak: true } } };
    const v = voiceSettings(D);
    expect(v.arabic).toBe('ar-AE'); expect(v.speak).toBe(true); expect(v.enabled).toBe(true);
    expect(D.ai.voice).toBe(v);
    expect(voiceSettings({ ai: {} })).toEqual(VOICE_DEFAULTS);
    expect(speechLang('ar', { ...VOICE_DEFAULTS, arabic: 'ar-SA' })).toBe('ar-SA');
    expect(speechLang('en')).toBe('en-US');
  });
});

describe('dictation', () => {
  it('turns spoken punctuation into marks', () => {
    expect(punctuate('hello comma world full stop')).toBe('hello, world.');
    expect(punctuate('is it ready question mark new line yes')).toBe('is it ready?\nyes');
    expect(punctuate('مرحبا فاصلة كيف حالك علامة استفهام', 'ar')).toBe('مرحبا، كيف حالك؟');
    expect(punctuate('السطر الأول سطر جديد الثاني نقطة', 'ar')).toBe('السطر الأول\nالثاني.');
  });
  it('adds a space and a capital where needed', () => {
    expect(joinDictation('', 'hello')).toBe('Hello');
    expect(joinDictation('Done.', 'next one')).toBe(' Next one');
    expect(joinDictation('We print', 'banners')).toBe(' banners');
    expect(joinDictation('We print ', 'banners')).toBe('banners');
    expect(joinDictation('word', ', more')).toBe(', more');
    expect(joinDictation('نص', 'آخر', 'ar')).toBe(' آخر');
  });
});

describe('quick commands', () => {
  it('knows the simple ones in English and Arabic', () => {
    expect(quickCommand('Undo')).toEqual({ do: 'undo' });
    expect(quickCommand('تراجع')).toEqual({ do: 'undo' });
    expect(quickCommand('publish the site')).toEqual({ do: 'publish' });
    expect(quickCommand('انشر')).toEqual({ do: 'publish' });
    expect(quickCommand('open the outline')).toEqual({ do: 'outline' });
    expect(quickCommand('what can I say?')).toEqual({ do: 'help' });
    expect(quickCommand('go to the about page')).toEqual({ do: 'find', query: 'about' });
    expect(quickCommand('افتح صفحة من نحن')).toEqual({ do: 'find', query: 'من نحن' });
    expect(quickCommand('change the title of the hero to print that sells')).toBeNull();
  });
  it('hears yes and no', () => {
    expect(isYes('Yes.')).toBe(true); expect(isYes('نعم')).toBe(true); expect(isYes('yes publish')).toBe(true);
    expect(isNo('no')).toBe(true); expect(isNo('لا')).toBe(true); expect(isYes('maybe')).toBe(false);
  });
});

describe('plans', () => {
  const ctl = new Map<string, any>([
    ['c1', { type: 'text', label: 'Title · English', where: 'Home › Hero', value: 'Old' }],
    ['c2', { type: 'switch', label: 'Autoplay', value: 'on' }],
    ['c3', { type: 'choice', label: 'Layout', value: 'Left', options: ['Left', 'Right'] }],
    ['c4', { type: 'button', label: 'Move section up', where: 'Home' }],
    ['c5', { type: 'button', label: 'Open: Contact', open: true }],
    ['c6', { type: 'slider', label: 'Speed', value: '1', min: 0, max: 3 }],
  ]);
  const places = new Map([['p1', { panel: 'pages', sel: 'about' }]]);
  const tabs = new Map([['theme', 'Colours and type']]);
  it('keeps only steps that point at real controls and checks values', () => {
    const p = checkPlan({ say: 'ok', steps: [
      { do: 'set', id: 'c1', value: 'Print that sells' },
      { do: 'set', id: 'c2', value: 'off' },
      { do: 'set', id: 'c3', value: 'right' },
      { do: 'set', id: 'c3', value: 'Middle' },
      { do: 'set', id: 'c6', value: '9' },
      { do: 'set', id: 'c99', value: 'x' },
      { do: 'click', id: 'c4' },
      { do: 'click', id: 'c1' },
      { do: 'go', id: 'p1', what: 'Open About' },
      { do: 'tab', id: 'theme' },
      { do: 'tab', id: 'nope' },
      { do: 'rm -rf' },
    ] }, { ctl, places, tabs });
    expect(p.steps.map(s => s.do)).toEqual(['set', 'set', 'set', 'set', 'click', 'go', 'tab']);
    expect(p.steps[0].what).toBe('Change “Title · English” (Home › Hero) to “Print that sells”');
    expect(p.steps[1].what).toBe('Turn off “Autoplay”');
    expect(p.steps[2].value).toBe('Right');
    expect(p.steps[3].value).toBe('3');
    expect(p.dropped).toBe(5);
  });
  it('skips a change that is already so', () => {
    expect(checkPlan({ steps: [{ do: 'set', id: 'c2', value: 'on' }] }, { ctl }).steps).toEqual([]);
  });
  it('asks before changes and always before publish', () => {
    const move = checkPlan({ steps: [{ do: 'go', id: 'p1' }, { do: 'click', id: 'c5' }] }, { ctl, places }).steps;
    expect(needsConfirm(move)).toBe(false);
    const change = checkPlan({ steps: [{ do: 'click', id: 'c4' }] }, { ctl }).steps;
    expect(needsConfirm(change)).toBe(true);
    expect(needsConfirm(change, 'never')).toBe(false);
    expect(needsConfirm([{ do: 'publish' }], 'never')).toBe(true);
    expect(needsConfirm([{ do: 'undo' }])).toBe(false);
  });
  it('gives places short ids, without pictures', () => {
    const P = placesFrom([{ label: 'About', kind: 'Page', go: { panel: 'pages', sel: 'about' } }, { label: 'x.jpg', kind: 'Picture', go: { panel: 'media' } }]);
    expect(P.list).toEqual([{ id: 'p1', label: 'About', kind: 'Page', where: '' }]);
    expect(P.map.get('p1')).toEqual({ panel: 'pages', sel: 'about' });
  });
});

describe('ai-write command', () => {
  const body = { action: 'command', said: 'turn off autoplay', lang: 'en', tab: 'carousels', tabs: [{ id: 'pages', label: 'Pages' }],
    controls: [{ id: 'c1', type: 'switch', label: 'Autoplay', value: 'on' }, { id: 'c2', type: 'weird', label: 'x' }, { id: 'c3', type: 'text', label: 'Title', lang: 'ar', value: 'قديم' }],
    places: [{ id: 'p1', label: 'About', kind: 'Page' }] };
  it('checks the request', () => {
    const r = cleanCommand(body);
    if (typeof r === 'string') throw new Error(r);
    expect(r.controls.map(c => c.id)).toEqual(['c1', 'c3']);
    expect(cleanCommand({ ...body, said: '  ' })).toBe('Nothing was heard.');
    expect(commandUser(r)).toContain('[c3] text: Title lang ar = "قديم"');
    const g = commandBody(r, 'gemini-2.5-flash') as any;
    expect(g.generationConfig.responseMimeType).toBe('application/json');
  });
  it('drops steps with ids it did not send', () => {
    const r = cleanCommand(body); if (typeof r === 'string') throw new Error(r);
    const json = { candidates: [{ content: { parts: [{ text: JSON.stringify({ say: 'Turning it off.', steps: [{ do: 'set', id: 'c1', value: 'off', what: 'Autoplay off' }, { do: 'set', id: 'c9', value: 'x' }, { do: 'go', id: 'p1' }, { do: 'delete', id: 'c1' }, { do: 'publish' }], more: true }) }] } }] };
    const p = readCommand(r, json);
    if ('error' in p) throw new Error(p.error);
    expect(p.steps.map(s => s.do)).toEqual(['set', 'go', 'publish']);
    expect(p.more).toBe(true);
    expect(readCommand(r, { candidates: [{ finishReason: 'SAFETY' }] })).toEqual({ error: 'blocked' });
    expect(readCommand(r, { candidates: [{ content: { parts: [{ text: 'not json' }] } }] })).toEqual({ error: 'empty' });
  });
});
