import { describe, expect, it } from 'vitest';
import { apiProblem, cleanKey, createInput, pickChannels, postProblem, readChannels, readCreated, readPost, textLength, uploadHeaders } from '../supabase/functions/social-post/buffer';
import { applySend, canSend, entryProblem, pageRows, postTexts, sendLine, sendState } from '../src/studio/postnow';
import { newEntry } from '../src/studio/social';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const LIST = [
  { id: 'f1', name: 'dorma', displayName: 'Dorma', service: 'facebook', type: 'page', isDisconnected: false, isLocked: false },
  { id: 'i0', name: 'omar', service: 'instagram', type: 'profile' },
  { id: 'i1', name: 'dorma.adv', service: 'instagram', type: 'business' },
  { id: 'l1', name: 'Dorma Advertising', service: 'linkedin', type: 'page', isDisconnected: true },
  { id: 't1', name: 'x', service: 'twitter', type: 'profile' },
];

describe('pages from Buffer', () => {
  const ch = readChannels(LIST);
  it('keeps the three networks and says why a page cannot be used', () => {
    expect(ch.map((c) => c.id)).toEqual(['f1', 'i0', 'i1', 'l1']);
    expect(ch.find((c) => c.id === 'i0')!.why).toMatch(/personal/);
    expect(ch.find((c) => c.id === 'l1')!.ok).toBe(false);
  });
  it('picks the business page, and keeps an earlier choice', () => {
    expect(pickChannels(ch)).toEqual({ facebook: 'f1', instagram: 'i1', linkedin: 'l1' });
    expect(pickChannels(ch, { instagram: 'i0', facebook: 'gone' })).toMatchObject({ instagram: 'i0', facebook: 'f1' });
  });
  it('lists every network on the card, connected or not', () => {
    const rows = pageRows({ channels: ch.slice(0, 1), picks: { facebook: 'f1' } });
    expect(rows.map((r: Any) => r.ok)).toEqual([true, false, false]);
    expect(rows[1].why).toMatch(/Connect channel/);
  });
});

describe('the post sent to Buffer', () => {
  it('publishes now, with what each network needs', () => {
    expect(createInput('instagram', 'i1', 'Hi', 'a1', 'Sign')).toEqual({ channelId: 'i1', text: 'Hi', mode: 'shareNow', schedulingType: 'automatic',
      assets: [{ image: { id: 'a1', metadata: { altText: 'Sign' } } }], metadata: { instagram: { type: 'post', shouldShareToFeed: true } } });
    expect(createInput('facebook', 'f1', '', 'a1', '', true).metadata).toEqual({ facebook: { type: 'story' } });
    expect(createInput('linkedin', 'l1', 'Hi', '', '')).not.toHaveProperty('metadata');
  });
  it('refuses what a network would refuse', () => {
    expect(postProblem('instagram', 'Hi', false)).toMatch(/picture/);
    expect(postProblem('linkedin', '', false)).toMatch(/empty/);
    expect(postProblem('linkedin', 'x'.repeat(3001), true)).toMatch(/too long/);
    expect(textLength('instagram', 'a\nb')).toBe(4);
  });
  it('sends the picture with the length and an encoded name', () => {
    const hd = uploadHeaders('k', 'org', 12, 'post.jpg');
    expect(hd['Upload-Length']).toBe('12');
    expect(hd['Upload-Metadata']).toBe('filename ' + btoa('post.jpg') + ',organizationId ' + btoa('org'));
  });
  it('checks a pasted key', () => {
    expect(cleanKey('  abcdefghijkl \n')).toBe('abcdefghijkl');
    expect(cleanKey('two words here')).toBe('');
  });
});

describe('answers', () => {
  it('a post id is success, a message a refusal, silence is unsure', () => {
    expect(readCreated(200, { data: { createPost: { post: { id: 'p1' } } } })).toMatchObject({ id: 'p1', unsure: false });
    expect(readCreated(200, { data: { createPost: { message: 'Too long' } } })).toMatchObject({ id: '', unsure: false });
    expect(readCreated(0, null).unsure).toBe(true);
    expect(readCreated(502, null).unsure).toBe(true);
    expect(readCreated(401, null).unsure).toBe(false);
  });
  it('reads the state of a post and only links to https', () => {
    expect(readPost({ data: { post: { status: 'sent', externalLink: 'https://fb.com/1' } } })).toEqual({ state: 'sent', url: 'https://fb.com/1', error: '' });
    expect(readPost({ data: { post: { status: 'sent', externalLink: 'javascript:x' } } }).url).toBe('');
    expect(readPost({ data: { post: { status: 'error', error: { message: 'No access' } } } })).toMatchObject({ state: 'failed', error: 'No access' });
    expect(readPost({ data: { post: { status: 'scheduled' } } }).state).toBe('sending');
  });
  it('explains a refused key and too many requests', () => {
    expect(apiProblem(401, null)).toMatch(/did not accept the key/);
    expect(apiProblem(200, { errors: [{ message: 'x', extensions: { code: 'RATE_LIMIT_EXCEEDED' } }] })).toMatch(/too many/);
    expect(apiProblem(200, { data: {} })).toBe('');
  });
});

describe('a calendar entry', () => {
  const entry = (o = {}): Any => ({ ...newEntry({ date: '2026-12-24', platform: 'facebook', en: 'Hello', ar: 'مرحبا' }), ...o });
  it('offers each language, and both together', () => {
    expect(postTexts(entry()).map((t: Any) => t[0])).toEqual(['en', 'ar', 'both']);
    expect(postTexts(entry({ ar: '' })).length).toBe(1);
    expect(postTexts(entry(), ['ar']).map((t: Any) => t[0])).toEqual(['ar']);
  });
  it('goes out once', () => {
    const e = entry();
    expect(canSend(e)).toBe(true);
    applySend(e, { status: 'sent', bufferId: 'p1', url: 'https://fb.com/1', at: '2026-12-24T10:00:00Z' });
    expect(e).toMatchObject({ status: 'posted', externalId: 'p1', url: 'https://fb.com/1', postedAt: '2026-12-24T10:00:00Z' });
    expect(canSend(e)).toBe(false);
    expect(entryProblem(e, 'Hello', null)).toMatch(/already/);
  });
  it('can be tried again after a failure, not while unsure or on its way', () => {
    const e = entry();
    applySend(e, { status: 'failed', error: 'No access' });
    expect(canSend(e)).toBe(true); expect(sendLine(e)).toMatch(/No access/); expect(e.status).toBe('planned');
    applySend(e, { status: 'unsure' }); expect(canSend(e)).toBe(false);
    applySend(e, { status: 'sending' }); expect(canSend(e)).toBe(false); expect(sendState(e)).toBe('sending');
  });
  it('takes pictures, not videos', () => {
    expect(entryProblem(entry(), 'Hi', { kind: 'video' })).toMatch(/Only pictures/);
    expect(entryProblem(entry(), 'Hi', { kind: 'scene' })).toMatch(/placeholder/);
    expect(entryProblem(entry(), 'Hi', { kind: 'image' })).toBe('');
  });
});
