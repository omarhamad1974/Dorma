import { describe, expect, it } from 'vitest';
import { cleanPlan, planBody, readPlanIdeas, type PlanRequest } from '../supabase/functions/ai-write/planideas';
import { cleanCompany } from '../supabase/functions/ai-write/company';
import { ownSetup, cleanSetup, withSheet, startSetup, READY_PILLARS, addPillars, parsePillars, copyPlan, planRequest, topicsFromIdeas, cleanTopic, pieceIssues, newPiece, parsePlanFile, writeTopic } from '../src/studio/contentplan';
import { generatorFile, pillarsFile } from '../src/studio/contentbrief';
import { postFromPiece } from '../src/studio/contentsend';

const cfg = (): any => ({ site: { brand: { en: 'Northlight Foods', ar: 'نورثلايت' } }, company: { short: { en: 'Northlight', ar: '' }, what: { en: 'a bakery', ar: '' }, audience: 'Hotels', tone: 'Warm', facts: ['Bakes daily'], never: 'Prices', cta: 'Call us' },
  categories: [{ id: 'bread', kind: 'service', label: { en: 'Bread', ar: 'خبز' }, ref: { brief: 'Explain sourdough.', links: [], notes: '' } }], posts: [{ title: { en: 'Old article', ar: '' } }], ai: { avoid: 'best' } });
const mine = (v: any = null) => cleanSetup(v, ownSetup(cfg(), 'northlight'));
const ans = (o: unknown) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(o) }] } }] });
const ok = (b: any): PlanRequest => { const r = cleanPlan(b); if (typeof r === 'string') throw new Error(r); r.company = cleanCompany({ name: 'Northlight Foods' }); return r; };

describe('a plan for each company', () => {
  it('another company starts alone, with nothing of Dorma, and saves as it is', () => {
    const s = mine(); expect(s.divisions).toHaveLength(1); expect(s.divisions[0]).toMatchObject({ id: 'company', site: 'northlight', pillars: [] }); expect(JSON.stringify(s)).not.toMatch(/dorma|دورما/i);
    addPillars(s, 'company', READY_PILLARS); expect(mine(s)).toEqual(s); expect(cleanSetup(null).divisions.map((d: any) => d.id)).toEqual(['print', 'agency']); expect(cleanSetup(null).us).toBeUndefined();
  });
  it('empty boxes follow the fact sheet, written ones stay', () => {
    const s = mine(); s.divisions[0].voice = 'Short'; const d = withSheet(s, cfg()).divisions[0];
    expect(d).toMatchObject({ readers: 'Hotels', voice: 'Short', never: 'Prices', cta: 'Call us', may: 'Bakes daily' }); expect(s.divisions[0].readers).toBe('');
    const D = startSetup(); expect(withSheet(D, cfg())).toBe(D);
  });
  it('both files for the AI speak of this company only, and the answer reads back', () => {
    const s = mine(); addPillars(s, 'company', READY_PILLARS); const f = generatorFile(cfg(), s, [], {});
    expect(f).not.toMatch(/dorma|دورما/i); expect(f).toContain('[Northlight to add:'); expect(f).toContain('# TOPIC p-work-01'); expect(f).toContain('Division: company'); expect(f).toContain('Hotels'); expect(f).not.toContain('Working together');
    expect(parsePlanFile(f).problems[0]).toMatch(/file for the AI/);
    const p = pillarsFile(cfg(), mine(), 'company'); expect(p).not.toMatch(/dorma/i); expect(p).toContain('a bakery'); expect(parsePillars(p)).toEqual([]);
    expect(generatorFile(cfg(), cleanSetup(null), [], {})).toContain('write `[Dorma to add: what is needed]`');
  });
  it('old and new names of the fields are both read', () => {
    const t = writeTopic(cleanTopic({ division: 'print', pillar: 'pp-quality', needs: 'Photos', title: { en: 'A', ar: 'ب' } }, 'pp-quality-01'));
    expect(t).toContain('Needs from the company: Photos'); expect(parsePlanFile(t).topics[0].needs).toBe('Photos'); expect(parsePlanFile(t.replace('the company', 'Dorma')).topics[0].needs).toBe('Photos');
    const p: any = newPiece('company', 'linkedin'); p.data.text = { en: 'With [Northlight to add: number]', ar: 'مع [تضيفه نورثلايت: رقم]' }; expect(pieceIssues(p).stop).toHaveLength(2);
  });
});

describe('pillars', () => {
  it('reads an answer, adds each once and makes the shares add up', () => {
    const l = parsePillars('Sure!\n```\n# PILLAR\nName EN: From the Oven\nName AR: من الفرن\nShare: 30\nAbout: How bread is made\nSeries: Oven Notes; Loaf of the Week\n# PILLAR 2\n**Name EN:** For Hotels\nName AR: للفنادق\nShare: 30%\n```\n## Notes\nName EN: x');
    expect(l).toHaveLength(2); expect(l[0]).toMatchObject({ share: 30, series: ['Oven Notes', 'Loaf of the Week'] });
    const s = mine(); expect(addPillars(s, 'company', [...l, l[0]])).toBe(2); expect(s.divisions[0].pillars.map((p: any) => [p.id, p.share])).toEqual([['p-from-the-oven', 50], ['p-for-hotels', 50]]);
    addPillars(s, 'company', [{ name: { en: 'From the oven again', ar: '' }, share: 5 }]); expect(s.divisions[0].pillars[2]).toMatchObject({ id: 'p-from-the-oven-2', share: 5 });
  });
  it('takes one division of another plan over, without what was sent or what belongs to others', () => {
    const t = cleanTopic({ division: 'agency', also: ['print'], pillar: 'ag-media', services: ['bread', 'film'], title: { en: 'T', ar: '' }, pieces: [{ div: 'agency', kind: 'linkedin', status: 'approved', data: { text: { en: 'a', ar: 'b' } }, sent: { ref: 'x', at: '2027-01-01' } }, { div: 'print', kind: 'linkedin', data: {} }] }, 'ag-media-01');
    const from = { setup: cleanSetup(null), topics: [t, cleanTopic({ division: 'print', pillar: 'pp-quality' }, 'pp-quality-01')] }, c = copyPlan(from, 'agency', mine(), ['bread']);
    expect(c.topics).toHaveLength(1); expect(c.topics[0]).toMatchObject({ also: [], services: ['bread'] }); expect(c.topics[0].pieces).toHaveLength(1); expect(c.topics[0].pieces[0]).not.toHaveProperty('sent'); expect(c.topics[0].pieces[0].status).toBe('approved');
    const s = mine(c.setup); expect(s.divisions[0]).toMatchObject({ id: 'agency', site: 'northlight', name: { en: 'Northlight Foods' } }); expect(s.divisions[0].pillars).toHaveLength(8); expect(t.pieces[0]).toHaveProperty('sent');
  });
});

describe('ideas from the free AI', () => {
  it('asks with the company\'s own voice and what is there already', () => {
    const s = mine(); addPillars(s, 'company', READY_PILLARS); const t = cleanTopic({ division: 'company', title: { en: 'Kept', ar: '' } }, 'p-work-01');
    const r = ok(planRequest(cfg(), s, [t], 'company', 'topics', { pillar: 'p-work', services: [{ id: 'bread', name: 'Bread', brief: 'Sourdough' }], general: false }));
    expect(r).toMatchObject({ readers: 'Hotels', have: ['Kept', 'Old article'], general: false }); const b = JSON.stringify(planBody(r, 'm'));
    expect(b).toContain('How We Work'); expect(b).toContain('- bread: Bread (Sourdough)'); expect(b).toContain('Northlight Foods'); expect(b).not.toMatch(/dorma/i); expect(b).toContain('Use only facts');
    expect(cleanPlan({ action: 'planIdeas', what: 'topics' })).toMatch(/pillar/);
  });
  it('reads topics with known services only, none twice, and numbers them on', () => {
    const r = ok({ action: 'planIdeas', what: 'topics', pillar: { en: 'X' }, services: [{ id: 'bread', name: 'Bread' }], have: ['Kept'] });
    const got = readPlanIdeas(r, ans({ ideas: [{ titleEn: 'kept!', titleAr: 'x' }, { titleEn: 'New one.', titleAr: 'جديد', briefEn: 'b', briefAr: 'ب', services: ['bread', 'made-up'], series: 'S', goal: 'Money' }, { titleEn: 'new ONE' }] }));
    if ('error' in got) throw new Error('x'); expect(got.ideas).toHaveLength(1); expect(got.ideas[0]).toMatchObject({ title: { en: 'New one', ar: 'جديد' }, services: ['bread'], goal: '' });
    const l = topicsFromIdeas([cleanTopic({}, 'p-work-04')], 'company', 'p-work', [...got.ideas, ...got.ideas]); expect(l.map((x: any) => [x.id, x.status, x.pillar])).toEqual([['p-work-05', 'idea', 'p-work'], ['p-work-06', 'idea', 'p-work']]);
    expect(readPlanIdeas(r, ans({}))).toEqual({ error: 'empty' });
  });
});
it('a plan article keeps its service', () => {
  const p: any = newPiece('company', 'article'), t = cleanTopic({ services: ['gone', 'bread'] }, 'p-work-01'); p.data.title = { en: 'Hi', ar: '' };
  expect(postFromPiece(cfg(), t, p, { id: 'p1', today: '2027-01-02' }).category).toBe('bread');
});
