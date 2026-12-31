import { describe, it, expect } from 'vitest';
import { normalizeSocial, newEntry } from '../src/studio/social';
import { entryGroup, linkTo, syncLinks, putEntry, unlink, isLinked } from '../src/studio/planlink';
import { normalizeCompose, startFrom, isEdited, keepPost, bringBackPost, emptyPost, fromEntries } from '../src/studio/onepost';
import { normalizeCarousel, keepSwipe, putSwipe, emptySwipe, bringBackSwipe } from '../src/studio/carousel';
import { normalizeMaker } from '../src/studio/maker';
import { makeDraftHistory, replaceInPlace, undoScope, undoTargets, planBefore } from '../src/studio/history';
import { filtersOn, clearFilters } from '../src/studio/libcount';
import { isBlankJob, JOB_BLANK, usualMargin } from '../src/studio/printcost';
import { campaignVideo, briefEmpty } from '../src/studio/campaign';

type Any = any;
const T = (en: string, ar = '') => ({ en, ar });
const cfg: Any = { categories: [], pages: [], posts: [], flows: [], media: [], site: { languages: 'both' } };
const src = (key: string, title: string): Any => ({ key, type: 'service', group: 'Services', topic: 'x', cats: [], label: title, title: T(title), summary: T(title + ' text.'), points: [], slides: [], image: 'p-' + title, link: '', page: null });
const entry = (o: Any = {}) => newEntry({ date: '2027-01-04', platform: 'instagram', source: 'a', label: 'A', en: 'Mine', ar: 'لي', ...o } as Any) as Any;

describe('a post and its calendar entries', () => {
  it('groups the entries of one post, one per network, and never one that went out', () => {
    const e = entry(), fb = entry({ platform: 'facebook' }), again = entry({ platform: 'facebook' }), other = entry({ platform: 'linkedin', date: '2027-01-05' }), gone = { ...entry({ platform: 'linkedin' }), status: 'posted' };
    expect(entryGroup([e, fb, again, other, gone], e)).toEqual([e, fb]);
    const g = [{ ...entry(), group: 'g1' }, { ...entry({ platform: 'facebook', date: '2027-02-01' }), group: 'g1' }, entry({ platform: 'linkedin' })];
    expect(entryGroup(g, g[0])).toEqual([g[0], g[1]]);
  });
  it('opens with the calendar words and changes the same entry when planned again', () => {
    const posts = [entry(), entry({ platform: 'facebook', en: 'FB' })];
    const P: Any = fromEntries(normalizeCompose(null), cfg, src('a', 'A'), posts, { nets: ['linkedin', 'facebook', 'instagram'], picture: 'pic' } as Any);
    expect([P.captions.instagram.en, P.captions.facebook.en, P.image, P.date, P.nets]).toEqual(['Mine', 'FB', 'pic', '2027-01-04', { linkedin: false, facebook: true, instagram: true }]);
    const again: Any = normalizeCompose(JSON.parse(JSON.stringify(P))); expect(again.links).toEqual(P.links); // kept when the plan is saved and loaded
    const r = putEntry(again, posts, 'instagram', { en: 'New', ar: 'لي', date: '2027-01-04', time: '', status: 'planned', source: 'a', label: 'A', topic: 'x', image: 'made', format: 'square' }, () => entry());
    expect(r.isNew).toBe(false); expect(posts).toHaveLength(2); expect(posts[0]).toMatchObject({ en: 'New', image: 'made' });
    unlink(again); expect(isLinked(again)).toBe(false);
    expect(putEntry(again, posts, 'instagram', {}, () => entry()).isNew).toBe(true); expect(posts).toHaveLength(3);
  });
  it('takes what changed in the calendar, keeps what changed here, and lets a deleted entry go', () => {
    const posts = [entry(), entry({ platform: 'facebook' })], S: Any = linkTo({}, posts, ['instagram', 'facebook']);
    posts[0].en = 'Changed there'; S.captions.facebook.en = 'Changed here'; posts[0].date = '2027-01-09'; S.time = '10:00';
    syncLinks(S, posts); expect([S.captions.instagram.en, S.captions.facebook.en, S.date, S.time]).toEqual(['Changed there', 'Changed here', '2027-01-09', '10:00']);
    posts.shift(); syncLinks(S, posts); expect(Object.keys(S.links)).toEqual(['facebook']);
    posts[0].status = 'posted'; syncLinks(S, posts); expect(S.links).toEqual({}); expect(S.linked).toBe(null);
  });
  it('leaves one network on the day it was moved to in the calendar', () => {
    const posts = [entry(), entry({ platform: 'facebook' })], S: Any = linkTo({}, posts, []); posts[1].date = '2027-01-20';
    const now = { en: 'x', ar: '', date: S.date, time: S.time, status: S.status };
    posts.forEach((e) => putEntry(S, posts, e.platform, now, () => entry())); expect(posts.map((e) => e.date)).toEqual(['2027-01-04', '2027-01-20']);
  });
});

describe('starting another post or other swipe pictures', () => {
  it('keeps a post somebody worked on, not an untouched one, and swaps the two', () => {
    const plan: Any = normalizeSocial({}), P: Any = startFrom(normalizeCompose(null), cfg, src('a', 'A')); expect(isEdited(P, cfg, src('a', 'A'))).toBe(false);
    P.words.title.en = 'Typed'; expect(keepPost(plan, P, cfg, src('a', 'A'))).toBe(true);
    startFrom(P, cfg, src('b', 'B')); expect(keepPost(plan, P, cfg, src('b', 'B'))).toBe(false);
    expect((normalizeSocial(plan) as Any).lastPost.words.title.en).toBe('Typed');
    P.words.title.en = 'Second'; const back: Any = bringBackPost(plan, P, cfg, src('b', 'B')); expect(back.words.title.en).toBe('Typed'); expect(plan.lastPost.words.title.en).toBe('Second');
    const look = back.style; emptyPost(back); expect([back.source, back.words.title.en, back.image, back.style]).toEqual(['own', '', '', look]);
    expect(bringBackPost({}, back, cfg, null)).toBe(null);
  });
  it('does the same for swipe pictures, in the same object', () => {
    const M: Any = normalizeMaker({}), plan: Any = normalizeSocial({}), C: Any = normalizeCarousel({ name: 'One', dots: false, slides: [{ title: T('Mine') }] });
    expect(keepSwipe(M, plan, C, undefined)).toBe(true); emptySwipe(C); expect([C.slides, C.dots]).toEqual([[], false]);
    expect((normalizeMaker(M) as Any).lastCarousel.name).toBe('One');
    putSwipe(C, { name: 'Two', slides: [{ title: T('Other') }] }); expect(bringBackSwipe(M, plan, C, undefined)).toBe(true);
    expect([C.name, C.slides[0].title.en, M.lastCarousel.name]).toEqual(['One', 'Mine', 'Two']);
  });
});

describe('what Undo takes back', () => {
  const setup = () => { let t = 1000; const now = () => t, D: Any = { v: 1 }, S: Any = { posts: [], v: 1 };
    const site = makeDraftHistory({ read: () => D, write: (v) => replaceInPlace(D, v), now }), plan = makeDraftHistory({ read: () => S, write: (v) => replaceInPlace(S, planBefore(v, S)), now }); site.reset(); plan.reset();
    return { D, S, site, plan, at: (x: number) => { t = x; } }; };
  it('follows the open tab', () => {
    expect(['pages', 'social', 'socialCal', 'campaigns', 'contentPlan', 'carouselLib'].map(undoScope)).toEqual(['site', 'plan', 'plan', 'both', '', 'site']);
    const { D, S, site, plan } = setup(); D.v = 2; site.commit();
    expect(undoTargets('plan', { site, plan })).toEqual([]); S.v = 2; plan.commit(); expect(undoTargets('plan', { site, plan })).toEqual([plan]); expect(undoTargets('site', { site, plan })).toEqual([site]); expect(undoTargets('', { site, plan })).toEqual([]);
  });
  it('takes back both halves of one action on Campaigns, and nothing from before the tab was opened', () => {
    const { D, S, site, plan, at } = setup(); D.v = 2; site.commit(); at(9000); D.v = 3; site.commit(); at(9100); S.v = 2; plan.commit();
    const go = () => undoTargets('both', { site, plan }, -1, 5000); expect(go()).toEqual([site, plan]); go().forEach((x) => x.undo()); expect([D.v, S.v]).toEqual([2, 1]); expect(go()).toEqual([]);
    const re = undoTargets('both', { site, plan }, 1, 5000); expect(re).toEqual([site, plan]); re.forEach((x) => x.redo()); expect([D.v, S.v]).toEqual([3, 2]);
  });
  it('never unsays that a post went out', () => {
    const { S, plan } = setup(); S.posts.push({ id: 'e', en: 'a', status: 'planned' }); plan.commit(); S.posts[0].en = 'b'; plan.commit();
    Object.assign(S.posts[0], { status: 'posted', send: { status: 'sent' }, externalId: '9' }); plan.settle();
    plan.undo(); expect(S.posts[0]).toMatchObject({ en: 'a', status: 'posted', externalId: '9' }); plan.settle(); plan.undo(); expect(S.posts).toHaveLength(1);
  });
});

describe('smaller ones', () => {
  it('counts and clears the Library filters', () => { const L: Any = { cat: 'x', q: 'a', hidden: true, kind: '', sort: 'size', sel: 1 }; expect(filtersOn(L)).toBe(3); clearFilters(L); expect([filtersOn(L), L.sort, L.sel]).toEqual([0, 'size', 1]); });
  it('knows the usual margin of a kind of job, also while costs are missing', () => { const c: Any = { rules: { margin: 40, mLarge: 55 } }; expect([usualMargin(c, 'sheet'), usualMargin(c, 'large'), usualMargin({} as Any, 'sheet')]).toEqual([40, 55, null]); });
  it('knows a job nobody typed into', () => { expect(isBlankJob({ ...JOB_BLANK(), paper: 'p1' })).toBe(true); expect(isBlankJob({ ...JOB_BLANK(), margin: 5 })).toBe(false); });
  it('makes a campaign video about its own service', () => {
    const c: Any = { categories: [{ id: 'co', kind: 'service', label: T('Print') }, { id: 'sg', parent: 'co', label: T('Signs') }], media: [], pages: [] };
    expect(campaignVideo(c, { name: 'Spring', brief: { service: 'sg' } })).toMatchObject({ name: 'Spring', scope: 'one', one: 'sg' });
    expect([briefEmpty({ start: '2027-01-01' }), briefEmpty({ name: 'x' })]).toEqual([true, false]);
    expect((normalizeSocial({ brief: { name: 'x' } }) as Any).brief.name).toBe('x');
  });
});
