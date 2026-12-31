import { describe, it, expect } from 'vitest';
import { normalizeBrief, briefIssues, makeCampaign, keepPiece, dropPiece, dropCampaign, livePieces, campaignCounts, ctaAction } from '../src/studio/campaign.js';

let n = 0; const uid = (p: string) => p + '-' + (++n);
const cfg = (): any => ({
  site: { brand: 'Dorma' }, pages: [{ id: 'home', sections: [] }], posts: [], modals: [{ id: 'md-quote', sections: [{ type: 'quote' }] }],
  categories: [
    { id: 'svc', kind: 'service', label: { en: 'Print', ar: 'طباعة' }, text: { en: 'Print work', ar: 'أعمال الطباعة' }, desc: { en: 'Long print text', ar: 'نص طويل' }, cover: 'm1' },
    { id: 'k1', parent: 'svc', label: { en: 'Banners', ar: 'لافتات' }, text: { en: 'Big', ar: 'كبيرة' } },
  ],
});
const brief = { name: 'Spring print', service: 'svc', message: { en: 'Spring printing', ar: 'طباعة الربيع' }, offer: { en: 'Ask for a quote', ar: 'اطلب عرض سعر' }, start: '2027-03-01', end: '2027-03-31' };

describe('Campaign builder', () => {
  it('lists what is missing in plain words', () => {
    expect(briefIssues(cfg(), normalizeBrief({}))).toEqual(['a name for the campaign', 'the service it is about', 'the main message']);
    expect(briefIssues(cfg(), normalizeBrief({ ...brief, end: '2027-01-01' }))).toEqual(['an end date after the start date']);
  });
  it('makes a page, an article and social entries, all tagged and as drafts', () => {
    const c = cfg();
    const r = (makeCampaign as any)(c, brief, { uid, today: '2027-02-01' });
    const camp = r.campaign!;
    expect(c.campaigns).toHaveLength(1);
    const page = c.pages.find((p: any) => p.campaign === camp.id);
    expect(page.nav).toBe(false);
    expect(page.title.en).toBe('Spring printing');
    const cta = page.sections.find((s: any) => s.type === 'cta');
    expect(cta.button.action).toEqual({ type: 'modal', target: 'md-quote' });
    const post = c.posts[0];
    expect(post.published).toBe(false);
    expect(post.campaign).toBe(camp.id);
    expect(post.publishAt).toBe('2027-03-01');
    expect(post.hideAt).toBe('2027-03-31');
    expect(r.entries.length).toBe(5); // 3 networks + carousel + video
    expect(r.entries.every((e: any) => e.campaign === camp.id && e.status === 'planned')).toBe(true);
    expect(r.entries.find((e: any) => e.label.endsWith('swipe pictures')).date).toBe('2027-03-03');
    expect(r.entries[0].en.length).toBeGreaterThan(0);
    expect(camp.pieces.every((p: any) => p.status === 'draft')).toBe(true);
  });
  it('keeps and drops pieces, and drops the whole campaign', () => {
    const c = cfg(); const r = (makeCampaign as any)(c, { ...brief, pieces: ['page', 'article', 'posts'], platforms: ['linkedin'] }, { uid, today: '2027-02-01' });
    const camp = r.campaign!, entries = r.entries.slice();
    expect(keepPiece(camp, camp.page!)).toBe(true);
    expect(campaignCounts(c, camp, entries)).toEqual({ all: 3, kept: 1, draft: 2 });
    const art = camp.pieces.find((p: any) => p.kind === 'article')!;
    dropPiece(c, camp, art.ref, entries);
    expect(c.posts).toHaveLength(0);
    expect(livePieces(c, camp, entries)).toHaveLength(2);
    dropCampaign(c, camp.id, entries);
    expect(c.campaigns).toHaveLength(0);
    expect(entries).toHaveLength(0);
    expect(c.pages.map((p: any) => p.id)).toEqual(['home']);
  });
  it('points the button at WhatsApp, a call or the service page', () => {
    const c = cfg(); c.categories[0].page = 'print';
    expect(ctaAction(c, normalizeBrief({ cta: 'whatsapp' }), 'x')).toEqual({ type: 'whatsapp', target: '' });
    expect(ctaAction(c, normalizeBrief({ cta: 'page', service: 'svc' }), 'x')).toEqual({ type: 'page', target: 'print' });
  });
});
