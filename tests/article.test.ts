import { describe, expect, it } from 'vitest';
import { cleanArticle, articleSystem, articleUser, articleBody, readArticle, LENGTH_PLAN, cleanTopics, topicsBody, readTopics, type ArticleRequest } from '../supabase/functions/ai-write/articlewrite';
import { GAP } from '../supabase/functions/ai-write/prompt';
import {
  ARTICLE_TYPES, kindFor, cleanForm, FORM_BLANK, normalizeLink, mergeRefs, refSummary, articleRequest,
  splitBlocks, joinBlocks, blockInfo, sectionsOf, textBlocks, mediaToken, buttonToken, insertBlock, replaceBlock, removeBlock, moveBlock, changeBoth,
  txGet, txSet, articleFields, translateSource, bodyFromTranslation, wordCount, slugFor, topicsRequest, lengthHint, articleModel,
} from '../src/studio/articlemodel';

const req = (b: Record<string, unknown>): ArticleRequest => {
  const r = cleanArticle({ action: 'articleWrite', topic: 'New laser cutter', ...b });
  if (typeof r === 'string') throw new Error(r);
  return r;
};
const reply = (o: unknown) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(o) }] } }] });

describe('articleWrite request checks', () => {
  it('refuses other actions and an empty topic', () => {
    expect(cleanArticle({ action: 'write' })).toBe('Unknown action.');
    expect(cleanArticle({ action: 'articleWrite', topic: '  ' })).toMatch(/about/);
  });
  it('keeps only known types, lengths and tones', () => {
    const r = req({ type: 'poem', length: 'huge', tone: 'sarcastic' });
    expect([r.type, r.length, r.tone]).toEqual(['news', 'medium', 'auto']);
    const ok = req({ type: 'howto', length: 'long', tone: 'warm' });
    expect([ok.type, ok.length, ok.tone]).toEqual(['howto', 'long', 'warm']);
  });
  it('keeps the main link first and only public pages (3 at most)', () => {
    const r = req({ refs: ['https://main.example.com/a', 'http://localhost/x', 'ftp://x.com', 'https://b.org', 'https://c.org', 'https://d.org'] });
    expect(r.refUrls).toEqual(['https://main.example.com/a', 'https://b.org/', 'https://c.org/']);
  });
  it('needs English to translate, and reads no links for it', () => {
    expect(cleanArticle({ action: 'articleWrite', mode: 'translate', from: {} })).toMatch(/nothing to translate/);
    const r = req({ mode: 'translate', topic: '', refs: ['https://a.org'], from: { title: 'Hi', excerpt: 'Short', paragraphs: ['One', 'Two', ''] } });
    expect(r.lang).toBe('ar'); expect(r.from!.paragraphs).toEqual(['One', 'Two']); expect(r.refUrls).toEqual([]);
  });
});

describe('articleWrite prompt', () => {
  it('asks for the right number of sections and follows the type', () => {
    const s = articleSystem(req({ type: 'howto', length: 'short' }));
    expect(s).toContain(`Exactly ${LENGTH_PLAN.short.paras} paragraphs`);
    expect(s).toMatch(/HOW-TO GUIDE/);
    expect(articleSystem(req({ type: 'case' }))).toMatch(/CASE STUDY/);
  });
  it('never lets the AI invent facts or quotes, and puts the category reference in', () => {
    const s = articleSystem(req({ svcRef: 'Service: Printing\nWriting brief: explain plates', brand: 'We are Dorma' }));
    expect(s).toContain(GAP); expect(s).toMatch(/never invent a quote/i);
    expect(s).toContain('explain plates'); expect(s).toContain('BRAND NOTES');
  });
  it('writes Arabic when asked, and a translation keeps the paragraph count', () => {
    expect(articleSystem(req({ lang: 'ar' }))).toMatch(/Modern Standard Arabic/);
    const t = req({ mode: 'translate', from: { title: 'T', excerpt: 'E', paragraphs: ['a', 'b'] } });
    expect(articleSystem(t)).toMatch(/EXACTLY the same number of paragraphs/);
    expect(articleUser(t)).toContain('[2] b');
  });
  it('asks Gemini for a title, excerpt and paragraphs as JSON', () => {
    const b = articleBody(req({}), 'gemini-2.5-flash') as any;
    expect(b.generationConfig.responseSchema.required).toEqual(['title', 'excerpt', 'paragraphs']);
    expect(b.contents[0].parts[0].text).toContain('TOPIC: New laser cutter');
  });
});

describe('articleWrite answer', () => {
  const r = req({});
  it('reads and tidies a good answer', () => {
    const got = readArticle(r, reply({ title: '"New laser cutter arrives".', excerpt: ' Short. ', paragraphs: ['One.', ' Two. ', 'Three.'] }));
    expect(got).toEqual({ article: { title: 'New laser cutter arrives', excerpt: 'Short.', paragraphs: ['One.', 'Two.', 'Three.'] } });
  });
  it('refuses empty, one-paragraph and blocked answers', () => {
    expect(readArticle(r, reply({ title: '', excerpt: '', paragraphs: [] }))).toEqual({ error: 'empty' });
    expect(readArticle(r, reply({ title: 'T', excerpt: '', paragraphs: ['Only one'] }))).toEqual({ error: 'empty' });
    expect(readArticle(r, { promptFeedback: { blockReason: 'SAFETY' } })).toEqual({ error: 'blocked' });
    expect(readArticle(r, { candidates: [{ content: { parts: [{ text: 'not json' }] } }] })).toEqual({ error: 'empty' });
  });
  it('rejects a translation with a different number of paragraphs', () => {
    const t = req({ mode: 'translate', from: { title: 'T', excerpt: '', paragraphs: ['a', 'b'] } });
    expect(readArticle(t, reply({ title: 'ع', excerpt: '', paragraphs: ['أ'] }))).toEqual({ error: 'empty' });
    expect('article' in readArticle(t, reply({ title: 'ع', excerpt: '', paragraphs: ['أ', 'ب'] }))).toBe(true);
  });
});

describe('article form and references', () => {
  it('knows which types are News and which are Blog articles', () => {
    expect(ARTICLE_TYPES.map((t) => t[0])).toEqual(['news', 'announcement', 'howto', 'case', 'event']);
    expect(kindFor('announcement')).toBe('news'); expect(kindFor('event')).toBe('news');
    expect(kindFor('howto')).toBe('article'); expect(kindFor('case')).toBe('article'); expect(kindFor('x')).toBe('news');
  });
  it('reads saved choices back safely', () => {
    expect(cleanForm(null)).toEqual(FORM_BLANK());
    expect(cleanForm({ type: 'case', tone: 'warm', length: 'long', category: 'c1', topic: 5 }, ['warm'])).toMatchObject({ type: 'case', tone: 'warm', length: 'long', category: 'c1', topic: '' });
    expect(cleanForm({ tone: 'angry' }, ['warm']).tone).toBe('auto');
  });
  it('makes a typed link safe', () => {
    expect(normalizeLink('example.com/news')).toBe('https://example.com/news');
    expect(normalizeLink('javascript:alert(1)')).toBe('');
    expect(normalizeLink('not a link')).toBe('');
    expect(normalizeLink('')).toBe('');
  });
  it('uses the main link first, then the category, then the global links', () => {
    const parts: any = { main: 'main.com/a', category: ['https://cat.org/1', 'https://main.com/a'], global: ['https://g.com', 'https://h.com'] };
    expect(mergeRefs(parts)).toEqual(['https://main.com/a', 'https://cat.org/1', 'https://g.com/']);
    expect(refSummary(parts)).toEqual({ main: 1, category: 1, global: 1, total: 3, over: 1 });
    expect(mergeRefs({})).toEqual([]);
  });
  it('builds the request for the AI service', () => {
    const b = articleRequest({ ...FORM_BLANK(), topic: ' Laser ', type: 'howto', link: '' }, { ai: { brand: 'B', model: 'lite' }, categoryName: { en: 'Cutting', ar: 'قص' }, svcRef: 'REF', refUrls: ['https://a.org'] });
    expect(b).toMatchObject({ action: 'articleWrite', mode: 'write', lang: 'en', type: 'howto', topic: 'Laser', svcRef: 'REF', refs: ['https://a.org'], brand: 'B', model: 'flash', layout: 'headings', words: [280, 380], category: { en: 'Cutting', ar: 'قص' } });
  });
});

describe('article sections', () => {
  const body = 'One.\n\nTwo.\n\nThree.';
  it('splits a body into blocks and tells pictures and buttons from text', () => {
    expect(splitBlocks('A\r\n\r\n\r\nB\n\n  \n\nC')).toEqual(['A\r\n', 'B', 'C'].map((x) => x.trim()));
    expect(blockInfo('[[m_1|A caption]]')).toEqual({ type: 'media', id: 'm_1', caption: 'A caption' });
    expect(blockInfo('[[m_1|]]')).toMatchObject({ type: 'media', caption: '' });
    expect(blockInfo('[[button:Ask us|https://x.com/a]]')).toEqual({ type: 'button', label: 'Ask us', target: 'https://x.com/a' });
    expect(blockInfo('## Heading')).toEqual({ type: 'text', text: '## Heading' });
    expect(sectionsOf('A\n\n[[m_1|]]\n\nB').map((s) => s.type)).toEqual(['text', 'media', 'text']);
    expect(textBlocks('A\n\n[[m_1|]]\n\nB')).toEqual(['A', 'B']);
  });
  it('builds picture and button blocks that survive splitting', () => {
    expect(mediaToken('m_1', 'Line | one\nand ]two')).toBe('[[m_1|Line one and two]]');
    const b = buttonToken('Request | a quote', 'https://x.com');
    expect(blockInfo(b)).toEqual({ type: 'button', label: 'Request a quote', target: 'https://x.com' });
  });
  it('inserts, replaces, removes and moves a section', () => {
    expect(insertBlock(body, 0, '[[m|]]')).toBe('[[m|]]\n\nOne.\n\nTwo.\n\nThree.');
    expect(insertBlock(body, 2, '[[m|]]')).toBe('One.\n\nTwo.\n\n[[m|]]\n\nThree.');
    expect(insertBlock(body, 99, 'End.')).toBe('One.\n\nTwo.\n\nThree.\n\nEnd.');
    expect(replaceBlock(body, 1, 'Second.')).toBe('One.\n\nSecond.\n\nThree.');
    expect(removeBlock(body, 0)).toBe('Two.\n\nThree.');
    expect(moveBlock(body, 0, 1)).toBe('Two.\n\nOne.\n\nThree.');
    expect(moveBlock(body, 0, -1)).toBe(body);
    expect(joinBlocks(['a', '', ' b '])).toBe('a\n\nb');
  });
  it('puts a picture in the same place in both languages when they line up', () => {
    const b = { en: 'a\n\nb', ar: 'ا\n\nب' };
    const r = changeBoth(b, 'en', 'both', (t: string, l: string) => insertBlock(t, 1, buttonToken(l === 'en' ? 'Ask' : 'اطلب', 'home')));
    expect(r.both).toBe(true);
    expect(r.body).toEqual({ en: 'a\n\n[[button:Ask|home]]\n\nb', ar: 'ا\n\n[[button:اطلب|home]]\n\nب' });
    const odd = changeBoth({ en: 'a\n\nb', ar: 'ا' }, 'en', 'both', (t: string) => insertBlock(t, 1, '[[m|]]'));
    expect(odd.both).toBe(false); expect((odd.body as any).ar).toBe('ا');
  });
  it('keeps the post text in the shape the site uses', () => {
    expect(txGet('Hello', 'en')).toBe('Hello'); expect(txGet('Hello', 'ar')).toBe('');
    expect(txGet({ en: 'A', ar: 'ب' }, 'ar')).toBe('ب');
    expect(txSet('Old', 'en', 'New', 'en')).toBe('New');
    expect(txSet('Old', 'ar', 'جديد', 'en')).toBe('Old');
    expect(txSet('Old', 'ar', 'جديد', 'both')).toEqual({ en: 'Old', ar: 'جديد' });
    expect(txSet({ en: 'A', ar: 'ب' }, 'en', 'C', 'both')).toEqual({ en: 'C', ar: 'ب' });
  });
});

describe('written article and translation', () => {
  it('turns the AI answer into post fields', () => {
    expect(articleFields({ title: ' T ', excerpt: 'E', paragraphs: ['a', 'b'] })).toEqual({ title: 'T', excerpt: 'E', body: 'a\n\nb', tags: [] });
    expect(articleFields(null)).toEqual({ title: '', excerpt: '', body: '', tags: [] });
  });
  it('sends only the written sections to translate and puts them back around the pictures', () => {
    const post = { title: 'T', excerpt: 'E', body: { en: 'A\n\n[[m_1|]]\n\nB\n\n[[button:Ask|home]]', ar: '' } };
    expect(translateSource(post)).toEqual({ title: 'T', excerpt: 'E', paragraphs: ['A', 'B'] });
    expect(bodyFromTranslation(post.body.en, ['ا', 'ب'])).toBe('ا\n\n[[m_1|]]\n\nب\n\n[[button:Ask|home]]');
    expect(bodyFromTranslation(post.body.en, ['ا'])).toBe('');
  });
  it('counts words without pictures and buttons', () => {
    expect(wordCount('One two three.\n\n[[m_1|]]\n\nFour five.')).toBe(5);
  });
  it('makes a free post address', () => {
    expect(slugFor('New Laser Cutter!', [])).toBe('new-laser-cutter');
    expect(slugFor('New Laser Cutter!', ['new-laser-cutter', 'new-laser-cutter-2'])).toBe('new-laser-cutter-3');
    expect(slugFor('الليزر', [])).toBe('article');
  });
});

describe('the article template (headings and lists)', () => {
  const parts = { title: 'Choosing a finish.', excerpt: 'Short.', opening: 'A finish changes a piece.',
    sections: [
      { heading: '## Start with the look:', paragraphs: ['Gloss reflects.', 'Matte is calmer.'], bullets: [], after: '' },
      { heading: 'Test it', paragraphs: ['Check:'], bullets: ['- Dark areas.', '• Small text.'], after: 'Then decide.' },
      { heading: 'Empty one', paragraphs: [], bullets: [] }],
    closing: 'Share your artwork with Dorma.', tags: ['Matte', 'matte', '#Gloss', 'Print, Finishing', 'a', 'b', 'c'] };
  it('turns the parts into the same blocks the studio already uses', () => {
    const got = readArticle(req({ layout: 'headings' }), reply(parts)) as any;
    expect(got.article.paragraphs).toEqual(['A finish changes a piece.', '## Start with the look', 'Gloss reflects.', 'Matte is calmer.', '## Test it', 'Check:', '- Dark areas.\n- Small text.', 'Then decide.', 'Share your artwork with Dorma.']);
    expect(got.article.title).toBe('Choosing a finish');
    expect(got.article.tags).toEqual(['Matte', 'Gloss', 'Print Finishing', 'a', 'b']);
    expect(articleFields(got.article).body).toContain('\n\n## Test it\n\nCheck:\n\n- Dark areas.\n- Small text.');
  });
  it('refuses an answer without headings, and older studios still get paragraphs', () => {
    expect(readArticle(req({ layout: 'headings' }), reply({ title: 'T', opening: 'x', sections: [], closing: 'y' }))).toEqual({ error: 'empty' });
    expect(req({}).layout).toBe('plain');
  });
  it('asks for parts, the set words and a closing about Dorma', () => {
    const r = req({ layout: 'headings', words: [250, 300] }), s = articleSystem(r), b = articleBody(r, 'x') as any;
    expect(s).toContain('250 to 300 words'); expect(s).toContain('3 to 4 sections'); expect(s).toMatch(/closing: .*the company/);
    expect(b.generationConfig.responseSchema.required).toContain('sections');
    expect(req({ words: [5, 1] }).words).toBeUndefined();
  });
  it('keeps headings and lists in the Arabic even when the AI drops the marks', () => {
    const r = req({ mode: 'translate', from: { title: 'T', excerpt: '', paragraphs: ['Open.', '## Test it', '- One\n- Two'] } });
    const got = readArticle(r, reply({ title: 'ع', excerpt: '', paragraphs: ['## مقدمة', 'اختبر', '• واحد\n٢. اثنان'] })) as any;
    expect(got.article.paragraphs).toEqual(['مقدمة', '## اختبر', '- واحد\n- اثنان']);
  });
  it('shows the length and uses Flash for articles unless told otherwise', () => {
    expect(lengthHint({}, 'medium', 'headings')).toBe('3 or 4 headings, 280–380 words');
    expect(lengthHint({ lengths: { artLong: { en: [900, 1200] } } }, 'long', 'plain')).toBe('7 paragraphs, 900–1200 words');
    expect(articleModel({ model: 'lite' })).toBe('flash'); expect(articleModel({ model: 'lite', articleModel: 'same' })).toBe('lite');
  });
});

describe('topic ideas', () => {
  const cfg = { posts: [{ title: { en: 'Matte or Gloss?', ar: '' } }, { title: 'Plain title' }] };
  it('sends the titles the site has, and services only when none is chosen', () => {
    const one = topicsRequest(cfg, { ai: { brand: 'B' }, categoryName: { en: 'Printing', ar: '' }, services: ['A', 'B'] });
    expect(one).toMatchObject({ have: ['Matte or Gloss?', 'Plain title'], services: [], category: { en: 'Printing' } });
    expect(topicsRequest(cfg, { services: ['A'] }).services).toEqual(['A']);
    expect(cleanTopics({ action: 'articleTopics' })).toMatch(/Choose a service/);
  });
  it('drops ideas the site already has, repeats and empty ones', () => {
    const r = cleanTopics({ ...topicsRequest(cfg, { categoryName: { en: 'Printing', ar: '' } }) });
    if (typeof r === 'string') throw new Error(r);
    expect(JSON.stringify(topicsBody(r, 'x'))).toContain('Matte or Gloss?');
    const got = readTopics(r, reply({ topics: [{ topic: 'matte or gloss' }, { topic: '"How to brief a box."', why: 'Helps.', type: 'case' }, { topic: 'How to brief a box' }, {}] }));
    expect(got).toEqual({ topics: [{ topic: 'How to brief a box', why: 'Helps.', type: 'howto' }] });
    expect(readTopics(r, reply({ topics: [] }))).toEqual({ error: 'empty' });
  });
});
