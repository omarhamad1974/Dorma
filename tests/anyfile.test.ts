// @ts-ignore node builtin, present when vitest runs
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { articleBlock, handFile, KINDS, recognise, takeFile } from '../src/studio/anyfile';
import { IMPORTERS, buildPosts } from '../src/studio/mdimport';
import { sheetMarkdown } from '../src/studio/factsheet';
import { planFile, planJson, blankPlan } from '../src/studio/siteplan';
import { sentencesTemplate } from '../src/studio/sentencesfile';
import { exportRefs } from '../src/studio/svcrefs';
import { requestFile } from '../src/studio/reffinder';
import { writeCosts } from '../src/studio/printcost';
import { normalize } from '../src/studio/data';
type Any = any;
let cfg: Any;
beforeAll(() => {
  cfg = normalize(null); cfg.site.brand = { en: 'Northlight', ar: '' }; cfg.company = { what: { en: 'a bakery', ar: '' }, audience: 'Hotels', facts: ['Open since 1998'] };
  cfg.categories = [{ id: 'bread', kind: 'service', label: { en: 'Bread', ar: 'خبز' }, ref: { num: '1', brief: 'Say how it is baked.', links: [{ url: 'https://example.org/a', label: 'A' }] }, lines: [{ id: 'l', text: { en: 'Fresh every day', ar: '' } }] }];
});
const long = 'Good bread needs time, flour, water and salt, and a baker who waits. '.repeat(6);

describe('any .md file', () => {
  it('knows each of the eight templates', () => {
    const file: Any = Object.fromEntries((IMPORTERS as Any[]).map((t) => [t.file, t.key]));
    readdirSync('public/templates').filter((f: string) => f in file).forEach((f: string) => expect([f, recognise(readFileSync('public/templates/' + f, 'utf8'), cfg).kind]).toEqual([f, file[f]]));
    expect((IMPORTERS as Any[]).every((t) => KINDS.some(([id, , tab]) => id === t.key && !tab))).toBe(true);
  });
  it('knows the files the studio itself makes', () => {
    const plan: Any = blankPlan(); plan.company.name = { en: 'Northlight', ar: '' }; plan.contact.phone = '123';
    const got = (t: string) => recognise(t, cfg).kind;
    expect([got(sheetMarkdown(cfg)), got(planFile(plan)), got(planJson(plan)), got(sentencesTemplate({ ...cfg, categories: [{ ...cfg.categories[0], lines: [{ id: 'l', text: { en: 'Fresh', ar: '' } }] }] })), got(exportRefs(cfg)), got(writeCosts({ papers: [{ name: 'Coated', cost: 5 }] }))])
      .toEqual(['sheet', 'plan', 'plan', 'sentences', 'refs', 'costs']);
  });
  it('knows what an AI sends back', () => {
    expect(recognise('# TOPIC p-01\nTitle EN: Bread\n', cfg).kind).toBe('content');
    expect(recognise('## PILLAR\nName EN: Craft\nShare: 20\n', cfg).kind).toBe('content');
    expect(recognise('## Bread {#bread}\n- [Flour](https://example.org/f): types of flour', cfg)).toMatchObject({ kind: 'found', say: 'pages for 1 service or folder' });
  });
  it('says so when it is the request and not the answer, empty or unknown', () => {
    expect(recognise(requestFile(cfg, cfg.categories), cfg).error).toMatch(/request/);
    expect(recognise('# Dorma content generator brief\n\n# TOPIC x-01\nTitle EN: x', cfg).error).toMatch(/not its answer/);
    expect(recognise('  ', cfg).error).toMatch(/empty/); expect(recognise('hello there', cfg)).toMatchObject({ kind: '' });
    expect(recognise(sheetMarkdown({}, { blank: true }), {}).error).toMatch(/still empty/);
  });
  it('takes an article written as plain Markdown, in either language and with a small head', () => {
    const r: Any = recognise('# Good bread\n\n' + long + '\n\n---\n\n## Flour\n\n' + long, cfg, '2027-01-02'); expect(r).toMatchObject({ kind: 'posts', say: 'one article' });
    const D: Any = { posts: [], site: {}, categories: [] }; buildPosts(D, r.text); expect(D.posts).toHaveLength(1);
    expect(D.posts[0]).toMatchObject({ title: 'Good bread', date: '2027-01-02', published: false }); expect(D.posts[0].body).toContain('## Flour'); expect(D.posts[0].body).not.toContain('---');
    const y: Any = { posts: [], site: {}, categories: [] }; buildPosts(y, (recognise('---\ntitle: "Good bread"\ndate: 2026-12-01\ntags: [flour, salt]\ndescription: Short.\n---\n\n' + long, cfg) as Any).text);
    expect(y.posts[0]).toMatchObject({ title: 'Good bread', date: '2026-12-01', tags: ['flour', 'salt'], excerpt: 'Short.' });
    const a: Any = { posts: [], site: { languages: 'both' }, categories: [] }; buildPosts(a, articleBlock('# خبز جيد\n\n' + 'الخبز الجيد يحتاج إلى وقت ودقيق وماء وملح. '.repeat(8))); expect(a.posts[0].title.ar).toBe('خبز جيد');
  });
  it('hands a file over once, to its own reader', () => { handFile('refs', 't', 'n'); expect(takeFile('sheet')).toBe(null); expect(takeFile('refs')).toMatchObject({ text: 't' }); expect(takeFile('refs')).toBe(null); });
});
