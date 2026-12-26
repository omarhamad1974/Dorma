import { describe, it, expect } from 'vitest';
import { cleanSpec, pour, JOB_IDS, materialOf, redress, shows, keepDesign, myDesigns, renameKept, removeKept, specDrawing, plainAgain, specItems } from '../src/studio/davinci';
import { makeDesigns, makeSpec, haveOf } from '../src/studio/davincirules';
import { gather } from '../src/studio/surprise';
import { layoutFor } from '../src/studio/freelayout';
import { standardAgain } from '../src/studio/styleall';

const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const cfg: any = {
  theme: { ink: '#002a52', panel: '#06386a', accent: '#ffd23f', fg: '#e6f0fa', heading: '#ffffff', light: { ink: '#ffffff', panel: '#f4f8fd', accent: '#9a5f00', heading: '#00508f', fg: '#14213d' } },
  site: { contact: { phone: '+97140000000', whatsapp: '+971500000000' } }, modals: [], blocks: [], icons: [],
  categories: [{ id: 'print', label: { en: 'Print & Production', ar: 'الطباعة والإنتاج' }, text: { en: 'Everything we print, from a business card to a building wrap.', ar: 'كل ما نطبعه، من بطاقة العمل إلى تغليف المباني.' }, kind: 'service' },
    ...['Large format printing', 'Signage', 'Exhibition stands', 'Packaging', 'Vehicle branding'].map((en, i) => ({ id: 'k' + i, parent: 'print', label: { en, ar: 'خدمة رقم ' + i }, text: { en: 'A short line that says what this service is good for, in plain words.', ar: 'سطر قصير يوضح فائدة هذه الخدمة بكلمات بسيطة.' }, cover: 'm' + i }))],
  media: Array.from({ length: 10 }, (_, i) => ({ id: 'm' + i, kind: 'image', url: 'x' + i + '.jpg', category: 'print', added: '2026-01-0' + (i % 9 + 1) })), pages: [],
};
const hit = (a: any, b: any) => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h;
/** Words and buttons never share a cell; words touch a picture only on a card; nothing leaves the grid. */
function check(sec: any, note = '') {
  (['desk', 'tab', 'phone'] as const).forEach((screen) => {
    const cols = { desk: 12, tab: 6, phone: 4 }[screen], l = layoutFor(sec.boxes, screen), say = (x: any) => x.box.slot + (x.box.i ?? '') + JSON.stringify(x.p);
    l.forEach((x: any) => { expect(x.p.c + x.p.w - 1, note + screen).toBeLessThanOrEqual(cols); });
    const top = l.filter((x: any) => x.box.kind === 'text' || x.box.kind === 'button'), pics = l.filter((x: any) => x.box.kind === 'picture'), cards = l.filter((x: any) => x.box.panel);
    top.forEach((a: any, i: number) => top.slice(i + 1).forEach((b: any) => { if (hit(a.p, b.p)) throw new Error(`${note} ${screen}: ${say(a)} over ${say(b)}`); }));
    top.forEach((a: any) => pics.forEach((b: any) => { if (hit(a.p, b.p) && !a.box.chip && a.box.kind === 'text' && !cards.some((c: any) => hit(a.p, c.p))) throw new Error(`${note} ${screen}: ${say(a)} on picture ${say(b)}`); }));
    if (screen !== 'desk') pics.forEach((a: any, i: number) => pics.slice(i + 1).forEach((b: any) => { if (screen === 'phone' && hit(a.p, b.p)) throw new Error(`${note} ${screen}: pictures ${say(a)} ${say(b)}`); }));
  });
}

describe('Da Vinci: the free maker', () => {
  it('makes three different designs for every job, and every one is sound on all screens', () => {
    const M: any = gather(cfg, { category: 'print' }), have = haveOf(M);
    expect(have.items).toBe(5);
    JOB_IDS.forEach((job: string) => {
      for (let s = 1; s < 60; s++) {
        const three = makeDesigns(job, have, { rng: seeded(s * 7919) });
        expect(three).toHaveLength(3); expect(new Set(three.map((d: any) => d.name)).size).toBe(3);
        three.forEach((d: any) => check(pour(cfg, d.spec, M), `${job} seed ${s} ${d.name}`));
      }
    });
  });
  it('fits any number of services, and leaves out what there is nothing for', () => {
    const M: any = gather(cfg, { category: 'print' });
    for (let s = 1; s < 40; s++) {
      const d: any = makeSpec('services', { pics: 5, items: 3, itemPics: true }, seeded(s * 104729));
      [2, 3, 4, 5, 8].forEach((n) => {
        const items = Array.from({ length: n }, (_, i) => ({ ...M.items[i % 5] })), sec: any = pour(cfg, d.spec, { ...M, items, text: '' });
        expect(sec.boxes.filter((b: any) => b.slot === 'itemTitle')).toHaveLength(n); expect(sec.boxes.some((b: any) => b.slot === 'text')).toBe(false);
        check(sec, `n ${n} seed ${s} ${d.name}`);
      });
    }
  });
  it('gives long titles room in both languages', () => {
    const M: any = { ...gather(cfg, { category: 'print' }), title: { en: 'Signage, exhibition stands and vehicle branding made under one roof in Dubai', ar: 'لوحات وأجنحة معارض وعلامات مركبات نصنعها كلها تحت سقف واحد في دبي' } };
    for (let s = 1; s < 40; s++) makeDesigns('open', haveOf(M), { rng: seeded(s * 31) }).forEach((d: any) => check(pour(cfg, d.spec, M), d.name));
  });
  it('never invents: words come from the category, buttons only when they go somewhere', () => {
    const M: any = gather(cfg, { category: 'print' }), d: any = makeSpec('contact', haveOf(M), seeded(5)), sec: any = pour(cfg, d.spec, M);
    expect(sec.boxes.find((b: any) => b.slot === 'title').text).toEqual(cfg.categories[0].label);
    sec.boxes.filter((b: any) => b.kind === 'button').forEach((b: any) => expect(['whatsapp', 'call']).toContain(b.button.action.type));
  });
});

describe('Da Vinci: answers from outside', () => {
  it('puts faults right and refuses what is no design', () => {
    expect(cleanSpec(null)).toBeNull(); expect(cleanSpec({ boxes: [{ slot: 'title', d: [1, 1, 5, 2] }] })).toBeNull();
    const s: any = cleanSpec({ job: 'open', ground: 'hotpink', boxes: [{ slot: 'pic', i: 3, d: [1, 1, 12, 9], frame: 'star' }, { slot: 'title', d: [2, 3, 30, 2], size: 'huge' }, { slot: 'text', d: [2, 4, 5, 2] }, { slot: 'script', d: [1, 1, 1, 1] }, { slot: 'button', d: [2, 5, 3, 1] }] });
    expect(s.ground).toBe(''); expect(s.boxes.map((b: any) => b.slot)).not.toContain('script');
    expect(s.boxes[0]).toMatchObject({ slot: 'pic', i: 0 }); expect(s.boxes[0].frame).toBeUndefined();
    expect(s.boxes.find((b: any) => b.slot === 'title').chip).toBe('panel');
    check(pour(cfg, s, gather(cfg, { category: 'print' })));
  });
  it('survives random boxes', () => {
    const r = seeded(99), slots = ['small', 'title', 'text', 'button', 'button2', 'pic', 'itemPic', 'itemTitle', 'itemText', 'itemNo', 'shape', 'panel', 'card'], M: any = gather(cfg, { category: 'print' });
    let made = 0;
    for (let k = 0; k < 250; k++) {
      const boxes = Array.from({ length: 6 + Math.floor(r() * 16) }, () => ({ slot: slots[Math.floor(r() * slots.length)], i: Math.floor(r() * 4), d: [1 + r() * 13, 1 + r() * 14, r() * 13, r() * 9] }));
      const s = cleanSpec({ job: 'open', boxes }); if (!s) continue; made++;
      const sec = pour(cfg, s, M); expect(sec.boxes.length).toBeGreaterThan(1);
      expect(JSON.stringify(cleanSpec(s))).toBe(JSON.stringify(s));
    }
    expect(made).toBeGreaterThan(50);
  });
});

describe('Da Vinci: on a section that exists, and the library', () => {
  const cards = { id: 's1', type: 'cards', eyebrow: 'What we do', title: { en: 'Our work', ar: 'أعمالنا' }, text: '', items: [1, 2, 3].map((n) => ({ title: 'Card ' + n, text: 'Line ' + n, media: 'm' + n, button: { label: '', action: { type: 'page', target: 'p' + n } } })) };
  it('moves everything along, or does not offer it', () => {
    const M: any = materialOf(cards); expect(M.items).toHaveLength(3);
    const three = makeDesigns('services', haveOf(M), { rng: seeded(3), ok: (d: any) => shows(d.spec, M) }); expect(three).toHaveLength(3);
    const out: any = redress(cfg, cards, three[0].spec, undefined as any);
    expect(out.id).toBe('s1'); expect(out.std.type).toBe('cards'); expect(out.std.id).toBeUndefined();
    ['Card 1', 'Card 2', 'Card 3', 'Line 1', 'Line 3', 'What we do'].forEach((w) => expect(JSON.stringify(out.boxes)).toContain(w));
    ['m1', 'm2', 'm3'].forEach((m) => expect(out.boxes.some((b: any) => b.media === m)).toBe(true));
    expect(out.boxes.find((b: any) => b.slot === 'itemTitle').action).toEqual({ type: 'page', target: 'p1' });
    expect(materialOf({ ...cards, items: [...cards.items, { title: 'x', icon: 'star' }] })).toBeNull();
    expect(materialOf({ type: 'video', title: 'x' })).toBeNull();
  });
  it('goes back to the ordinary section with the words as they are now', () => {
    const d: any = makeDesigns('services', haveOf(materialOf(cards)), { n: 1, rng: seeded(8), ok: (x: any) => shows(x.spec, materialOf(cards)) })[0], out: any = redress(cfg, cards, d.spec, undefined as any);
    out.boxes.find((b: any) => b.slot === 'title').text = 'New title';
    expect(plainAgain(out)!.title).toBe('New title');
    const back: any = standardAgain(out); expect(back.type).toBe('cards'); expect(back.title).toBe('New title'); expect(back.items).toEqual(cards.items);
  });
  it('keeps, renames and removes', () => {
    const c: any = { ...cfg }, d: any = makeSpec('services', { pics: 4, items: 3 }, seeded(2));
    const e = keepDesign(c, d, (p: string) => p + '1'); expect(keepDesign(c, d, (p: string) => p + '2')).toBe(e);
    expect(myDesigns(c)).toHaveLength(1); expect(specItems(myDesigns(c)[0].spec)).toBe(3);
    expect(renameKept(c, 'dv1', ' My  cards ')).toBe(true); expect(myDesigns(c)[0].name).toBe('My cards');
    expect(specDrawing(d.spec, cfg.theme)).toMatch(/^<svg/);
    expect(removeKept(c, 'dv1')).toBe(true); expect(myDesigns(c)).toHaveLength(0);
  });
});
