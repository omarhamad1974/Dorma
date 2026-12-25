import { describe, it, expect } from 'vitest';
import { canTake, stateOf, dueWords, plateView, whereNow, safeUrl, readLink, linkParts, guestItems, linkState, newsSince, newsWords, moveWords, dayOf } from '../src/studio/dish.js';

const today = '2026-12-25';
const t = (id: string, o: any = {}) => ({ id, plate_id: 'a', kind: 'task', title: id, status: 'new', due: null, category: '', pos: 0, created_at: '2026-12-01T00:00:00Z', created_by: 'me', author: 'Me', ...o });

describe('Dish of the Day', () => {
  it('a task is late only when its date passed and it is not served', () => {
    expect(stateOf(t('x', { due: '2026-12-24' }), today)).toBe('late');
    expect(stateOf(t('x', { due: '2026-12-24', status: 'served' }), today)).toBe('served');
    expect(stateOf(t('x', { due: today, status: 'cooking' }), today)).toBe('cooking');
    expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('says dates in English and Arabic', () => {
    expect(dueWords(today, today, 'en')).toBe('Today');
    expect(dueWords('2026-12-24', today, 'en')).toBe('1 day late');
    expect(dueWords('2026-12-28', today, 'en')).toBe('In 3 days');
    expect(dueWords('2026-12-23', today, 'ar')).toBe('متأخرة يومين');
    expect(dueWords('2026-12-28', today, 'ar')).toBe('بعد 3 أيام');
    expect(dueWords(null, today, 'en')).toBe('');
  });
  it('puts the most pressing task in the middle of the plate, and its state on the rim', () => {
    const rows = [t('calm'), t('stuck', { status: 'help' }), t('old', { due: '2026-12-01' }), t('done', { status: 'served' }), t('idea', { kind: 'idea' }), t('other', { plate_id: 'b' })];
    const v = plateView({ id: 'a' }, rows, today);
    expect(v.dish!.id).toBe('old'); expect(v.sides.map((x: any) => x.id)).toEqual(['stuck', 'calm']);
    expect(v.state).toBe('late'); expect(v.done).toBe(1); expect(v.napkin.map((x: any) => x.id)).toEqual(['idea']);
    const u = plateView({ id: 'a' }, [...rows, t('hot', { priority: 2 }), t('warm', { priority: 1 })], today); // priority chooses the dish, the rim still warns
    expect([u.dish!.id, ...u.sides.map((x: any) => x.id)]).toEqual(['hot', 'warm', 'old', 'stuck', 'calm']); expect(u.state).toBe('late');
    expect(plateView({ id: 'c' }, rows, today).state).toBe('empty');
    expect(plateView({ id: 'a' }, [t('x', { status: 'served' })], today).state).toBe('served');
  });
  it('every task is on exactly one plate', () => {
    const rows = [t('x'), t('y', { plate_id: 'b' })], ids = ['a', 'b'].flatMap((id) => plateView({ id }, rows, today).tasks.map((x: any) => x.id));
    expect(ids.sort()).toEqual(['x', 'y']);
  });
  it('counts where we are now without notes and ideas', () => {
    const w = whereNow([t('a', { status: 'served' }), t('b', { due: '2026-01-01' }), t('c', { kind: 'note' })], today);
    expect(w).toMatchObject({ total: 2, pct: 50 }); expect(w.by).toMatchObject({ served: 1, late: 1, new: 0 });
  });
  it('opens web addresses only', () => {
    expect(safeUrl('dorma-adv.com/x')).toBe('https://dorma-adv.com/x');
    expect(safeUrl('javascript:alert(1)')).toBe(''); expect(safeUrl('data:text/html,x')).toBe(''); expect(safeUrl('hello')).toBe('');
    expect(readLink('Drive folder https://drive.google.com/a')).toEqual({ url: 'https://drive.google.com/a', label: 'Drive folder' });
    expect(readLink('www.site.com')!.label).toBe('site.com'); expect(readLink('no link here')).toBeNull();
    expect(linkParts('see https://a.com/b, ok')).toEqual([{ text: 'see ' }, { text: 'https://a.com/b', url: 'https://a.com/b' }, { text: ', ok' }]);
  });
  it('guest files go hidden into the task\'s folder, once', () => {
    const f = { id: '11111111-2222-3333-4444-555555555555', task_id: 'x', guest: true, ready: true, lib_id: null, path: 'guest/a.jpg', name: 'Shop_front.jpg', mime: 'image/jpeg', bytes: 9, created_at: 'z' };
    const cfg = { categories: [{ id: 'unclassified' }, { id: 'signs' }], media: [] as any[] };
    const [g] = guestItems(cfg, [f, { ...f, ready: false }, { ...f, lib_id: 'm' }], [t('x', { category: 'signs' })], (p: string) => 'u/' + p);
    expect(g.item).toMatchObject({ kind: 'image', category: 'signs', hidden: true, url: 'u/guest/a.jpg', label: 'Shop front' });
    cfg.media.push(g.item); expect(guestItems(cfg, [f], [t('x')], String)[0].item).toBeNull();
    expect(guestItems({ categories: cfg.categories, media: [] }, [f], [t('x', { category: 'gone' })], String)[0].item!.category).toBe('unclassified');
  });
  it('knows open, switched off and ended links', () => {
    const now = Date.parse('2026-12-25T00:00:00Z');
    expect(linkState({ off: false, expires_at: '2026-12-26T00:00:00Z' }, now)).toBe('open');
    expect(linkState({ off: true, expires_at: '2026-12-26T00:00:00Z' }, now)).toBe('off');
    expect(linkState({ off: false, expires_at: '2026-12-24T00:00:00Z' }, now)).toBe('over');
  });
  it('tells what others did, never your own changes', () => {
    const D = { plates: [{ id: 'a', user_id: 'me' }], tasks: [t('x'), t('y', { created_by: 'you', author: 'You', created_at: '2026-12-25T10:00:00Z' })],
      notes: [{ id: 1, task_id: 'x', kind: 'say', text: 'hi', user_id: 'you', author: 'You', created_at: '2026-12-25T09:00:00Z' }, { id: 2, task_id: 'x', kind: 'say', text: 'mine', user_id: 'me', author: 'Me', created_at: '2026-12-25T09:30:00Z' }], files: [] };
    const n = newsSince(D, 'me', '2026-12-25T08:00:00Z');
    expect(n.map((x: any) => x.type)).toEqual(['add', 'say']); expect(n[0].mine).toBe(true);
    expect(newsWords(n[1], 'en')).toBe('You wrote on “x”: hi');
    expect(newsSince(D, 'me', '2026-12-25T11:00:00Z')).toEqual([]);
  });
  it('says a pass in the board language', () => {
    const plates = [{ name: 'Omar', name_ar: 'عمر' }, { name: 'Ahmed', name_ar: '' }];
    expect(moveWords('Omar → Ahmed', plates, 'ar')).toBe('عمر ← Ahmed');
    expect(moveWords('Omar → Ahmed', plates, 'en')).toBe('Omar → Ahmed');
  });
  it('files what guests send, and a team file only when someone chose the Library; leaves links alone', () => {
    const cfg = { categories: [{ id: 'unclassified' }, { id: 'signs' }], media: [] as any[] };
    const f = { id: 'a1b2c3d4-0000-4000-8000-000000000001', task_id: null, category: 'signs', guest: true, ready: true, lib_id: null, path: 'guest/a.webp', name: 'a.webp', mime: 'image/webp', bytes: 5, created_at: '2026-12-25T10:00:00Z', author: 'Sam' };
    const out = guestItems(cfg, [f, { ...f, id: 'b', guest: false, task_id: 'x' }, { ...f, id: 'stays', guest: false, task_id: 'x', category: '' }, { ...f, id: 'd', task_id: 'x', category: '' }, { ...f, id: 'c', path: '', mime: '', url: 'https://x.com' }], [t('x', { category: 'signs' })], String);
    expect(out.map((o) => [o.file, o.item!.category, o.item!.hidden, o.item!.fromGuest])).toEqual([[f.id, 'signs', true, true], ['b', 'signs', true, true], ['d', 'signs', true, true]]);
    const [n] = newsSince({ files: [f] } as any, 'me', '2026-12-25T09:00:00Z');
    expect(newsWords(n, 'en')).toBe('Sam added to the Library: a.webp');
  });
  it('lets the others take a task that needs help', () => {
    const task = t('x', { plate_id: 'a', status: 'help' });
    expect(canTake(task, { id: 'b' })).toBe(true);
    expect([canTake(task, { id: 'a' }), canTake(task, undefined), canTake({ ...task, status: 'cooking' }, { id: 'b' }), canTake({ ...task, kind: 'idea' }, { id: 'b' })]).toEqual([false, false, false, false]);
  });
});
