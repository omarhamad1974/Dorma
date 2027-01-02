import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { makeHomes } from '../src/studio/sitemaker';
import { PARTS, answered, blankPlan, cleanPlan, joinPlans, makeFromPlan, planBrief, planCheck, planEmpty, planFile, planJson, planLeft, planRows, planSource, readPlan, sameInSystem } from '../src/studio/siteplan';

const T = (en: string, ar = '') => ({ en, ar });
const plan = (o: any = {}): any => cleanPlan({
  company: { name: T('Nile Bakery', 'مخبز النيل'), line: T('Bread that is baked twice a day.', 'خبز يخرج من الفرن مرتين كل يوم.'), what: T('a family bakery that also supplies hotels'), story: T('We started with one oven.\n\nToday we bake for hotels too.', 'بدأنا بفرن واحد.\n\nواليوم نخبز للفنادق أيضاً.'), audience: 'Families and hotels', facts: ['Baked on site'] },
  contact: { phone: '+20 100 000 0000', whatsapp: '+20 100 000 0001', email: 'hello@bakery.test' }, branches: [{ title: T('Shop'), address: T('1 Test Street, Cairo'), map: 'javascript:alert(1)' }],
  look: { style: 'cover', feel: ['calm'], colours: ['#8a4b1f', '#f2c94c'], ground: 'light', level: 'none', goal: 'whatsapp', button: T('Order now', 'اطلب الآن') },
  services: [{ name: T('Daily bread', 'خبز يومي'), group: T('From the oven', 'من الفرن'), text: T('Loaves and rolls.', 'أرغفة وخبز صغير.'), desc: T('Every loaf is shaped by hand.\n\nAsk for it sliced.') }, { name: T('Cakes', 'كيك'), group: T('From the oven') }, { name: T('Cake boxes', 'علب كيك') }],
  projects: [{ title: T('Breakfast for a hotel'), service: 'daily bread', text: T('Two hundred rolls a morning.') }], articles: [{ title: T('How to keep bread fresh'), service: 'Daily bread', summary: T('Short.'), body: T('Cold is not a friend.\n\n## Freeze it\n\nSlice first.'), tags: 'bread, home' }, { title: T('Only an idea') }],
  values: { mission: T('Good bread.'), values: T('Patience.') }, numbers: { founded: '1998', clients: '40+' }, questions: [{ q: T('Do you deliver?'), a: T('Yes, in Cairo.') }], notes: { text: 'No prices.' }, ...o });
const sys: any = { categories: [{ id: 'print', label: T('Print', 'طباعة'), kind: 'service' }, { id: 'packaging', parent: 'print', label: T('Packaging', 'تغليف') }, { id: 'boxes', parent: 'packaging', label: T('Cake Boxes', 'علب الكيك'), text: T('Boxes by {company}.', 'علب من {company}.'), cover: 'm1' }],
  media: [{ id: 'm1', kind: 'image', category: 'boxes', assetId: 'boxes/a.webp' }, { id: 'm2', kind: 'image', category: 'print', assetId: 'print/b.webp' }], glossary: { terms: [] }, ai: {}, icons: [] };
const starter = () => normalize(null) as any;
const site = (p = plan(), s: any = null, o: any = {}) => { const cfg = planSource(p, starter(), s), b = planBrief(cfg, p); let n = 0; return normalize(makeFromPlan(cfg, b, makeHomes(cfg, b, { seed: 3 })[0], p, { uid: () => 'u' + ++n, today: '2027-01-02', ...o })) as any; };

describe('the plan as a file', () => {
  it('comes back the same from both kinds of file', () => { const p = plan(); expect(readPlan(planFile(p))).toEqual({ ok: true, plan: p, unknown: [] }); expect((readPlan(planJson(p)) as any).plan).toEqual(p); });
  it('a blank template says so, and nothing in it counts as an answer', () => { expect(planEmpty(blankPlan())).toBe(true); expect(readPlan(planFile()).ok).toBe(false); expect(readPlan(planJson()).ok).toBe(false); });
  it('names every question once', () => { const f = planFile(); PARTS.forEach((p) => { expect(f).toContain('## ' + p.title); p.fields.forEach((x) => expect(f).toContain('\n' + x[1])); }); });
  it('reads what an AI makes of it: bold labels, a code fence, names in the headings', () => {
    const r: any = readPlan('Here is your plan:\n```markdown\n# Website plan\n## Company\n**Name EN:** Nile\n- **Name (Arabic)**: النيل\n## Services\n### Daily bread | خبز\nShort description EN: Loaves:\nfresh.\n### Service 2: Cakes\n## Look\nColours: brown #8A4B1F and #fc0\nFeeling: Calm, loud\n## Budget\nA lot\n```\nAnything else?');
    expect(r.ok).toBe(true); expect(r.plan.company.name).toEqual(T('Nile', 'النيل')); expect(r.plan.services.map((s: any) => s.name)).toEqual([T('Daily bread', 'خبز'), T('Cakes')]); expect(r.plan.services[0].text.en).toBe('Loaves:\nfresh.');
    expect(r.plan.look.colours).toEqual(['#8a4b1f', '#ffcc00']); expect(r.plan.look.feel).toEqual(['calm']); expect(r.unknown).toEqual(['Budget']);
  });
  it('keeps headings and colons inside a longer text', () => { const body = 'Start.\n\n## Services\n\nText here\n\n### Title: one\n\nService: call us.'; const p = plan({ articles: [{ title: T('A'), service: 'Cakes', body: T(body.replace('## Services', '## Our ovens')) }] }); expect((readPlan(planFile(p)) as any).plan.articles).toEqual(p.articles); });
  it('reads a company fact sheet, and says what is wrong with other files', () => {
    const r: any = readPlan('# Company fact sheet: Nile\n## What the company is\nEN: a bakery\n## Numbers\nClients: 40+'); expect([r.plan.company.name.en, r.plan.company.what.en, r.plan.numbers.clients]).toEqual(['Nile', 'a bakery', '40+']);
    expect((readPlan('{ "plan": ') as any).error).toMatch(/JSON/); expect((readPlan('{"site":{},"pages":[]}') as any).error).toMatch(/finished website/); expect(readPlan('hello').ok).toBe(false); expect(readPlan('').ok).toBe(false);
  });
  it('adds to a plan without emptying it', () => { const j: any = joinPlans(plan(), { company: { name: T('New') }, services: [{ name: T('One') }] }); expect(j.company.name).toEqual(T('New', 'مخبز النيل')); expect(j.contact.phone).toBeTruthy(); expect(j.services).toHaveLength(1); expect(answered(j, 'articles')).toBe(2); });
});

describe('looking it over', () => {
  it('asks only for a name and one service', () => { expect(planCheck(blankPlan()).must).toHaveLength(2); expect(planCheck(plan()).must).toEqual([]); });
  it('says what is missing and what Dorma X has', () => { const c = planCheck(plan({ contact: {}, projects: [{ title: T('X'), service: 'Nope' }] }), sys), all = c.later.join('\n'); expect(c.good.join()).toMatch(/Cake boxes/); expect(all).toMatch(/Contact/); expect(all).toMatch(/not in the plan: X/); expect(all).toMatch(/No text yet for: Cakes\./); expect(all).toMatch(/1 article has no text/); });
});

describe('the site', () => {
  const out = site(), txt = JSON.stringify(out);
  it('has the pages of the plan, with groups above their services', () => {
    expect(out.pages.map((p: any) => p.id)).toEqual(['home', 'services', 'svc-from-the-oven', 'svc-daily-bread', 'svc-cakes', 'svc-cake-boxes', 'projects', 'articles', 'about', 'start']);
    expect(out.categories.find((c: any) => c.id === 'daily-bread').parent).toBe('from-the-oven'); expect(out.pages.every((p: any) => p.sections.length)).toBe(true);
  });
  it('shows what was written, where it belongs', () => {
    const at = (id: string) => JSON.stringify(out.pages.find((p: any) => p.id === id)); expect(at('svc-daily-bread')).toContain('shaped by hand'); expect(at('about')).toContain('one oven'); expect(at('about')).toContain('Patience.'); expect(at('start')).toContain('Do you deliver?'); expect(at('projects')).toContain('Two hundred rolls'); expect(at('home')).toContain('Breakfast for a hotel');
    expect(out.site.brand).toEqual(T('Nile Bakery', 'مخبز النيل')); expect(out.site.contact.email).toBe('hello@bakery.test'); expect(out.site.facts.clients).toBe('40+'); expect(out.site.cta.action.type).toBe('whatsapp'); expect(out.colorMode.default).toBe('light'); expect(txt).not.toContain('Start a project');
  });
  it('articles without a text stay hidden; the others know their service', () => { expect(out.posts.map((p: any) => [p.published, p.category])).toEqual([[true, 'daily-bread'], [false, '']]); });
  it('brings nothing of Dorma along, and no address that is not a web address', () => { expect(txt).not.toMatch(/dorma|javascript:/i); expect(out.products).toEqual([]); });
  it('another company never gets an object with Dorma’s print on it; Dorma’s own plan keeps them', () => {
    const S = (name: string, style: string) => JSON.stringify(site(plan({ company: { name: T(name) }, look: { style, level: 'max' }, services: ['Packaging', 'Paper bags', 'Exhibition booths', 'Signs', 'Websites'].map((n) => ({ name: T(n) })) })).pages.concat(site(plan({ company: { name: T(name) }, look: { style, level: 'max' }, services: [{ name: T('Packaging') }, { name: T('Signs') }] })).media)).match(/3d-models\/[a-z-]+/g) || [];
    ['show', 'wall', 'street', 'press', 'cover', 'screen'].forEach((st) => { expect(S('Nile', st).filter((x) => !/\/(agency|plain)-|ribbons/.test(x))).toEqual([]); }); expect(S('Dorma Print', 'show').some((x) => !/\/(agency|plain)-/.test(x))).toBe(true);
  });
  it('every link leads to a page that is there', () => { const ids = new Set(out.pages.map((p: any) => p.id)), bad: string[] = []; const walk = (v: any) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.type === 'page' && v.target && !ids.has(v.target)) bad.push(v.target); Object.values(v).forEach(walk); } }; walk(out.pages); expect(bad).toEqual([]); });
  it('leaves out what has nothing in it', () => { const s = site(plan({ projects: [], articles: [], questions: [], values: {}, numbers: {}, branches: [] })), t = JSON.stringify(s.pages); expect(s.pages.map((p: any) => p.id)).not.toContain('articles'); expect(t).not.toMatch(/"type":"(faq|stats|blog|branches)"/); });
  it('pages without a tick are not made, and nothing leads there', () => { const p = plan(), cfg = planSource(p, starter()), b = planBrief(cfg, p), rows = planRows(cfg, b, p).map((r: any) => (r.id === 'projects' ? { ...r, on: false } : r)), s: any = makeFromPlan(cfg, b, makeHomes(cfg, b)[0], p, { pages: rows }); expect(JSON.stringify(s.pages)).not.toContain('Breakfast for a hotel'); });
  it('works with one service, Arabic only and every style', () => { ['', 'screen', 'show', 'wall', 'street', 'press'].forEach((style) => { const s = site(plan({ look: { style, languages: 'ar' }, services: [{ name: T('', 'خبز') }] })); expect(s.site.languages).toBe('ar'); expect(s.pages.some((p: any) => p.id === 'svc-service')).toBe(true); }); });
  it('does not change the plan or the settings it starts from', () => { const p = plan(), was = JSON.stringify(p), st = starter(), s0 = JSON.stringify(st); planSource(p, st, sys); expect(JSON.stringify(p)).toBe(was); expect(JSON.stringify(st)).toBe(s0); });
});

describe('services that Dorma X has', () => {
  it('are found by name, by another name, or left alone', () => { expect([...sameInSystem(plan(), sys)]).toEqual([['cake boxes', 'boxes']]); const S = (from: string) => plan({ services: [{ name: T('Gift packs'), from }] }); expect([...sameInSystem(S('Packaging'), sys)]).toEqual([['gift packs', 'packaging']]); expect(sameInSystem(plan({ services: [{ name: T('Packaging'), from: 'none' }] }), sys).size).toBe(0); });
  it('come with texts and pictures, follow Dorma X, and bring nothing else of its tree', () => {
    const s = site(plan(), sys), c = s.categories.find((x: any) => x.id === 'boxes'); expect(c.text.en).toBe('Boxes by Nile Bakery.'); expect(c.label).toEqual(T('Cake boxes', 'علب كيك')); expect(c.sys.id).toBe('boxes'); expect(s.media.some((m: any) => m.sys === 'm1')).toBe(true); expect(s.media.some((m: any) => m.sys === 'm2')).toBe(false); expect(s.categories.some((x: any) => x.id === 'print')).toBe(false);
  });
  it('the words of the plan win', () => { const s = site(plan({ services: [{ name: T('Cake boxes'), text: T('Our own words.') }] }), sys), c = s.categories.find((x: any) => x.id === 'boxes'); expect(c.text).toEqual(T('Our own words.')); expect(c.label).toEqual(T('Cake boxes', 'علب الكيك')); });
  it('left out says what a plan can still add', () => { const p = plan(), cfg = planSource(p, starter(), sys); expect(planLeft(cfg, planBrief(cfg, p), p, sys).join('\n')).toMatch(/No text yet for:.*Cakes/); });
});
