// @ts-nocheck: settings objects are loose JSON
import { describe, it, expect } from 'vitest';
import { serviceCheck, checkCounts, passes, gapPlan, checkCsv, servicePlaces, fieldState, notShownWhy } from '../src/studio/servicecheck';

const cfg = (): any => ({
  site: { languages: 'both' },
  media: [{ id: 'm1', kind: 'image', category: 'web' }],
  pages: [
    { id: 'home', title: { en: 'Home' }, sections: [
      { id: 's1', type: 'services', source: 'tree', category: 'dm', title: { en: 'What we do' }, linkTo: 'popup', showText: true, groups: [] },
      { id: 's2', type: 'services', source: 'tree', category: 'print', hidden: true, groups: [] },
    ] },
    { id: 'web-page', title: { en: 'Websites' }, sections: [] },
  ],
  modals: [],
  categories: [
    { id: 'agency', label: { en: 'Agency', ar: 'الوكالة' }, kind: 'service' },
    { id: 'dm', label: { en: 'Digital Marketing', ar: 'التسويق الرقمي' }, parent: 'agency', text: { en: 'Online growth', ar: 'نمو' } },
    { id: 'web', label: { en: 'Websites', ar: 'المواقع' }, parent: 'dm', page: 'web-page', text: { en: 'Sites that sell', ar: 'مواقع تبيع' },
      desc: { en: 'Long words', ar: '' }, ref: { brief: 'Explain the build', briefAr: '' } },
    { id: 'social', label: 'Social media', parent: 'dm', short: { en: 'Social', ar: '' } },
    { id: 'print', label: { en: 'Print', ar: 'الطباعة' }, kind: 'service' },
    { id: 'signs', label: { en: 'Signage', ar: 'اللافتات' }, parent: 'print', off: true },
    { id: 'office', label: 'Office' },
  ],
});

describe('where each service shows', () => {
  it('reads tree sections, their pop-ups and own pages, skipping hidden sections', () => {
    const p = servicePlaces(cfg());
    expect(p.get('web')!.map((x) => x.kind).sort()).toEqual(['card', 'page', 'popup']);
    expect(p.get('dm')!.map((x) => x.kind)).toEqual(['group']);
    expect(p.has('print')).toBe(false); // its section is hidden
    expect(p.has('office')).toBe(false);
    const card = p.get('web')!.find((x) => x.kind === 'card')!;
    expect(card.where).toBe('Page: Home › What we do');
    expect(card.uses).toEqual(['name', 'text']);
    expect(p.get('web')!.find((x) => x.kind === 'popup')!.uses).toEqual(['name', 'desc']);
  });
  it('short names count only where a section uses them', () => {
    const c = cfg(); c.pages[0].sections[0].shortNames = true;
    const p = servicePlaces(c);
    expect(p.get('social')!.find((x) => x.kind === 'card')!.uses[0]).toBe('short');
    expect(p.get('web')!.find((x) => x.kind === 'card')!.uses[0]).toBe('name'); // no short name: its name shows
  });
  it('a service hidden for now shows nowhere', () => {
    const c = cfg(); c.categories.find((x: any) => x.id === 'web').off = true;
    expect(servicePlaces(c).has('web')).toBe(false);
  });
});

describe('the check', () => {
  it('one row per service with each text in English and Arabic', () => {
    const rows = serviceCheck(cfg());
    expect(rows.map((r) => r.id)).toEqual(['agency', 'dm', 'web', 'social', 'print', 'signs']);
    const web = rows.find((r) => r.id === 'web')!;
    expect(web.fields.desc.state).toBe('noAr');
    expect(web.fields.brief.state).toBe('full'); // the brief needs no Arabic
    expect(web.missingEn).toEqual([]);
    expect(web.missingAr).toEqual(['desc']);
    expect(web.fields.desc.shown).toEqual(['its pop-up']);
    expect(web.fields.text.shown).toEqual(['Page: Home › What we do']);
    expect(web.pics).toBe(1);
    const social = rows.find((r) => r.id === 'social')!;
    expect(social.missingEn).toEqual(['text', 'desc']);
    expect(social.missingAr).toEqual(['name', 'text', 'desc']); // short name not used on the site: not needed
    expect(rows.find((r) => r.id === 'signs')!.off).toBe(true);
  });
  it('an English-only site needs no Arabic', () => {
    const c = cfg(); c.site.languages = 'en';
    expect(serviceCheck(c).find((r) => r.id === 'web')!.missingAr).toEqual([]);
    expect(fieldState({ en: 'x', ar: '' }, { arabic: false })).toBe('full');
  });
  it('counts, filters and why a text is not shown', () => {
    const rows = serviceCheck(cfg()), n = checkCounts(rows);
    expect(n.all).toBe(6); expect(n.off).toBe(1); expect(n.notOnSite).toBe(2); // agency, print
    expect(rows.filter((r) => passes(r, 'notOnSite')).map((r) => r.id)).toEqual(['agency', 'print']);
    expect(rows.filter((r) => passes(r, 'off')).map((r) => r.id)).toEqual(['signs']);
    expect(rows.filter((r) => passes(r, 'gaps')).map((r) => r.id)).not.toContain('signs');
    const agency = rows.find((r) => r.id === 'agency')!;
    expect(notShownWhy(agency, 'name')).toMatch(/isn't on the site/);
    const dm = rows.find((r) => r.id === 'dm')!;
    expect(notShownWhy(dm, 'desc')).toBe(''); // not written
  });
  it('fill the gaps: write missing English, translate where only Arabic is missing', () => {
    const plan = gapPlan(serviceCheck(cfg()));
    expect(plan.write.find((x) => x.id === 'social')).toEqual({ id: 'social', want: ['brief', 'desc'] });
    expect(plan.translate).toContainEqual({ id: 'web', key: 'desc' });
    expect(plan.translate).toContainEqual({ id: 'social', key: 'label' });
    expect(plan.translate.find((x) => x.id === 'social' && x.key === 'text')).toBeUndefined(); // written in both
    expect(plan.write.find((x) => x.id === 'signs')).toBeUndefined();
  });
  it('a table to download', () => {
    const c = cfg(), csv = checkCsv(c, serviceCheck(c));
    const lines = csv.split('\r\n');
    expect(lines[0]).toContain('Longer description (AR)');
    expect(lines.length).toBe(7);
    expect(csv).toContain('"    Websites"');
  });
});
