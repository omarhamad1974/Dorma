import { describe, it, expect } from 'vitest';
import { startSetup, cleanSetup, spread, pillarMix, cleanTopic, newPiece, nextId, filterTopics, flagWords, pieceIssues, parsePlanFile, planImport, countRows, applyImport, exportPlan, pillarOf } from '../src/studio/contentplan.js';
import { generatorFile, planServices } from '../src/studio/contentbrief.js';

const setup = cleanSetup(null);
const TOPIC = `Here are your topics:

\`\`\`md
# TOPIC pp-education-01
Division: print
Also for: agency
Pillar: pp-education
Series: Selection Guides; This or That
Services: post-print, made-up-service
Title EN: How to choose the right print finish
Title AR: كيف تختار التقفيل المناسب؟
Brief EN: First sentence.
Second line of the same brief.
Brief AR: نفس الفكرة.
Audience: Corporate marketing teams
Industry: Any
Client need: Choosing a finish
Goal: Enquiries
Formats: article, linkedin, carousel, video
Season: Any
Needs from Dorma: Photos
Sources:

## **TOPIC ag-digital-02**
**Division:** agency
**Pillar:** ag-digital
**Title EN:** Better landing pages
**Title AR:** صفحات هبوط أفضل
**Services:** \`web\`
\`\`\``;
const CONTENT = `# CONTENT pp-education-01
Division: print

[[ARTICLE EN]]
Title: Choosing a finish
Summary: Short.
Tags: print, finish
Body:
Opening: a line with a colon.

## Title: not a field

- One
- Two
[[END]]
[[ARTICLE AR]]
Title: اختيار التقفيل
Summary: قصير.
Tags: طباعة
Body:
مقدمة.
[[END]]
[[LINKEDIN EN]]
A post.

#Print #Finish
[[END]]
[[LINKEDIN AR]]
منشور.
[[END]]
[[CAROUSEL]]
**Slide 1**
Title EN: One
Title AR: واحد
Text EN: Text
Text AR: نص
Picture: A stack of cards
Slide 2
Title EN: Two
Title AR: اثنان
[[END]]
[[VIDEO]]
Scene 1
Seconds: 5 seconds
On screen EN: Matt or gloss
On screen AR: مطفي أم لامع
Voice EN: Listen.
Voice AR: استمع.
Picture: Hands
[[END]]
[[CALL TO ACTION]]
Button EN: Request a quote
Button AR: اطلب عرض سعر
Opens: quote
[[END]]
[[CHECK]]
Facts Dorma must confirm: None
Photos or videos needed: Samples
Sources used:
[[END]]`;
const SVC = { services: ['post-print', 'web'] };

describe('content plan: divisions and pillars', () => {
  it('starts with 16 pillars whose shares make 100 in each division', () => {
    startSetup().divisions.forEach((d) => { expect(d.pillars.length).toBe(8); expect(d.pillars.reduce((a, p) => a + p.share, 0)).toBe(100); });
  });
  it('keeps what was saved, empty words included, and fills what is missing', () => {
    const s = cleanSetup({ rules: '', divisions: [{ id: 'agency', site: 'x', targets: { topics: 6 }, pillars: [{ id: 'ag-one', name: 'One', share: '40' }] }, { id: 'other' }] });
    expect(s.rules).toBe(''); expect(s.divisions.map((d: any) => d.id)).toEqual(['print', 'agency']);
    expect(s.divisions[1]).toMatchObject({ site: 'x', targets: { topics: 6, articles: 1 } }); expect(s.divisions[1].pillars).toEqual([{ id: 'ag-one', name: { en: 'One', ar: '' }, share: 40, about: '', series: [], hidden: false }]);
    expect(cleanSetup(s)).toEqual(s);
  });
  it('spreads three months of topics over the shares, never losing one', () => {
    expect(spread([20, 25, 15, 15, 10, 5, 5, 5], 24)).toEqual([5, 6, 4, 4, 2, 1, 1, 1]);
    expect(spread([15, 15, 20, 15, 15, 10, 5, 5], 12).reduce((a: number, b: number) => a + b)).toBe(12); expect(spread([0, 0], 4)).toEqual([0, 0]);
    const m = pillarMix(setup, [cleanTopic({ pillar: 'pp-solutions', status: 'approved' }, 'a1'), cleanTopic({ pillar: 'pp-solutions' }, 'a2'), cleanTopic({ pillar: 'pp-solutions', status: 'parked' }, 'a3')], 'print')[1];
    expect(m).toMatchObject({ want: 6, ideas: 1, approved: 1 });
  });
});

describe('content plan: reading a file', () => {
  const t = parsePlanFile(TOPIC).topics, c = parsePlanFile(CONTENT).contents[0];
  it('reads topics through code fences, bold names, other headings and long lines', () => {
    expect(t.map((x) => x.id)).toEqual(['pp-education-01', 'ag-digital-02']);
    expect(t[0]).toMatchObject({ also: ['agency'], series: ['Selection Guides', 'This or That'], formats: ['article', 'linkedin', 'carousel', 'video'], need: 'Choosing a finish', sources: '' });
    expect(t[0].brief.en).toBe('First sentence.\nSecond line of the same brief.'); expect(t[1]).toMatchObject({ division: 'agency', services: ['web'], title: { en: 'Better landing pages' } });
  });
  it('reads every kind of content, and keeps an article as it was written', () => {
    expect(c.pieces.map((p: { kind: string }) => p.kind)).toEqual(['article', 'linkedin', 'carousel', 'video']);
    expect(c.pieces[0].data.body!.en).toBe('Opening: a line with a colon.\n\n## Title: not a field\n\n- One\n- Two');
    expect(c.pieces[1].data.text!.en).toContain('#Print #Finish'); expect(c.pieces[2].data.slides!.length).toBe(2); expect(c.pieces[3].data.scenes![0]).toMatchObject({ secs: 5, screen: { en: 'Matt or gloss' } });
    expect(c.extra).toMatchObject({ opens: 'quote', button: { en: 'Request a quote' }, photos: 'Samples' }); expect(c.notes).toEqual([]);
  });
  it('says so when an answer was cut short or has nothing to read', () => {
    const cutOff = parsePlanFile('# CONTENT pp-education-01\n[[LINKEDIN EN]]\nHalf a po').contents[0];
    expect(cutOff.pieces.length).toBe(1); expect(cutOff.notes[0]).toMatch(/cut short/); expect(parsePlanFile('Sorry, I cannot').problems.length).toBe(1);
  });
});

describe('content plan: bringing a file in', () => {
  const file = parsePlanFile(TOPIC + '\n' + CONTENT);
  it('adds topics and pieces as drafts, and the same file twice changes nothing', () => {
    const rows = planImport(setup, [], file, SVC); expect(countRows(rows)).toMatchObject({ new: 6, problem: 0 });
    expect(rows[0].notes.join()).toMatch(/made-up-service/);
    const got = applyImport([], rows); expect(got.length).toBe(2); expect(got[0].services).toEqual(['post-print']); expect(got[0].pieces.every((p: { status: string }) => p.status === 'draft')).toBe(true); expect(got[0].status).toBe('idea');
    expect(countRows(planImport(setup, got, file, SVC))).toMatchObject({ new: 0, changed: 0, same: 6 });
  });
  it('never touches what is approved, and does not tick a draft changed by hand', () => {
    const have = applyImport([], planImport(setup, [], file, SVC)); have[0].status = 'approved'; have[0].pieces[0].status = 'approved'; have[0].pieces[1].edited = true;
    const other = parsePlanFile((TOPIC + '\n' + CONTENT).replace('How to choose the right', 'New').replace('Choosing a finish\nSummary', 'New title\nSummary').replace('A post.', 'Another post.').replace('Hands', 'Feet'));
    const rows = planImport(setup, have, other, SVC), by = (k: string) => rows.find((r) => r.id === 'pp-education-01' && (r.kind || '') === k)!;
    expect([by('').state, by('article').state, by('linkedin').state, by('linkedin').on, by('video').on]).toEqual(['locked', 'locked', 'changed', false, true]);
    rows.forEach((r) => { r.on = true; }); const out = applyImport(have, rows)[0];
    expect(out.title.en).toBe('How to choose the right print finish'); expect(out.pieces[0]).toEqual(have[0].pieces[0]); expect(out.pieces[1].data.text!.en).toContain('Another'); expect(have[0].pieces[1].data.text!.en).toContain('A post');
  });
  it('takes a second version for the other division beside the first', () => {
    const have = applyImport([], planImport(setup, [], file, SVC)), ag = parsePlanFile(CONTENT.replace('Division: print', 'Division: agency').replace('A post.', 'With 25 years of machines.'));
    const rows = planImport(setup, have, ag, SVC); expect(rows.every((r) => r.state === 'new' && r.div === 'agency')).toBe(true); expect(rows[1].notes.join()).toMatch(/25 years/);
    const out = applyImport(have, rows)[0]; expect(out.pieces.length).toBe(8); expect(out.division).toBe('print');
  });
  it('refuses an unknown pillar or division, and makes a topic when only its content came', () => {
    expect(planImport(setup, [], parsePlanFile(TOPIC.replace('Pillar: pp-education', 'Pillar: pp-nothing')), SVC)[0].state).toBe('problem');
    expect(planImport(setup, [], parsePlanFile(CONTENT.replace('Division: print', 'Division: food')), SVC)[0].state).toBe('problem');
    expect(planImport(setup, [], parsePlanFile(CONTENT.replace('pp-education-01', 'something-01')), SVC)[0].state).toBe('problem');
    const rows = planImport(setup, [], parsePlanFile(CONTENT), SVC); expect(applyImport([], rows)[0]).toMatchObject({ id: 'pp-education-01', pillar: 'pp-education', title: { en: 'Choosing a finish' } });
    rows[0].on = false; expect(applyImport([], rows)).toEqual([]);
  });
  it('writes topics out in the shape it reads', () => {
    const have = applyImport([], planImport(setup, [], file, SVC)); expect(countRows(planImport(setup, have, parsePlanFile(exportPlan(have).replace('Second line', 'Second line')), SVC)).new).toBe(0);
    const clean = have.map((t) => ({ ...t, brief: { en: 'One line.', ar: 'سطر.' } })); expect(countRows(planImport(setup, clean, parsePlanFile(exportPlan(clean)), SVC))).toMatchObject({ same: 6 });
  });
});

describe('content plan: before approving', () => {
  it('stops an empty language or a fact still to add, and points at flagged words', () => {
    const p = newPiece('agency', 'linkedin'); expect(pieceIssues(p).stop).toEqual(['Text is empty']);
    p.data.text = { en: 'With 25 years. [Dorma to add: client name]', ar: '' }; const i = pieceIssues(p, flagWords(setup, 'agency', 'unleash'));
    expect(i.stop.length).toBe(2); expect(i.look).toEqual(['Uses "25 years"']); expect(flagWords(setup, 'print', 'unleash')).toEqual(['التشطيب', 'unleash']);
  });
  it('filters by division, words and drafts, and gives the next number', () => {
    const l = [cleanTopic({ division: 'print', also: ['agency'], title: 'Finish' }, 'pp-education-09'), cleanTopic({ division: 'agency', pieces: [newPiece('agency', 'video')] }, 'ag-digital-01')];
    expect(filterTopics(l, { division: 'agency' }).length).toBe(2); expect(filterTopics(l, { q: 'finish' }).length).toBe(1); expect(filterTopics(l, { waiting: true })[0].id).toBe('ag-digital-01');
    expect(nextId(l, 'pp-education')).toBe('pp-education-10'); expect(nextId(l, 'pp-people')).toBe('pp-people-01');
  });
});

describe('content plan: the file for the AI', () => {
  const cfg = { ai: { brand: 'About us', avoid: 'unleash', refs: [{ on: true, url: 'a.com', note: 'Print' }] }, glossary: { terms: [{ kind: 'exact', on: true, en: 'Finishing', ar: 'التقفيل' }] }, posts: [{ id: 'p', title: { en: 'Old article', ar: 'قديم' } }],
    categories: [{ id: 'print-production', kind: 'service', label: { en: 'Print', ar: 'طباعة' } }, { id: 'post-print', parent: 'print-production', label: { en: 'Post-Print', ar: 'التقفيل' }, lines: [{ id: 'l', text: { en: 'Fine finish.', ar: 'تقفيل دقيق.' } }], ref: { brief: 'Compare finishes', links: [{ url: 'https://x.y/z' }] } },
      { id: 'agency', kind: 'service', label: { en: 'Agency', ar: 'وكالة' } }, { id: 'web', parent: 'agency', label: { en: 'Web', ar: 'مواقع' } }, { id: 'gone', parent: 'agency', off: true, label: 'Gone' }, { id: 'folder', label: 'Folder' }] };
  it('holds the services with their division, the pillars, the wording and what is already there', () => {
    expect(planServices(cfg, setup).map((s) => s.id + ':' + s.division)).toEqual(['print-production:print', 'post-print:print', 'agency:agency', 'web:agency']);
    const topics = [cleanTopic({ status: 'approved', pillar: 'pp-education', formats: ['article'], title: 'Ready to write' }, 'pp-education-03')], f = generatorFile(cfg, setup, topics, { today: '2026-12-27' });
    ['Fine finish. / تقفيل دقيق.', '`post-print`', 'https://x.y/z', '| Finishing | التقفيل |', 'Old article / قديم', '# TOPIC pp-education-03', 'About us', '`ag-insights`'].forEach((x) => expect(f).toContain(x));
    expect(f).not.toMatch(/Gone|undefined|\bnull\b|NaN/); expect(generatorFile(cfg, setup, [], { only: 'agency' })).not.toContain('| `pp-education` |'); expect(cfg.categories.length).toBe(6);
  });
  it('shows an answer format that the studio reads', () => {
    const f = generatorFile(cfg, setup, []); expect(parsePlanFile(f).problems[0]).toMatch(/not its answer/); const p = parsePlanFile(f.slice(f.indexOf('# PART G'))); expect(p.topics[0]).toMatchObject({ id: 'pp-education-01', pillar: 'pp-education', formats: ['article', 'linkedin', 'facebook', 'instagram', 'carousel', 'video'] });
    expect(p.contents[0].pieces.map((x: { kind: string }) => x.kind)).toEqual(['article', 'linkedin', 'facebook', 'instagram', 'carousel', 'video']); expect(p.contents[0].extra.opens).toMatch(/quote/); expect(p.contents[0].notes).toEqual([]);
    expect(pillarOf(setup, 'ag-media')!.division.id).toBe('agency');
  });
});
